"""Leakage-aware CPU training and held-out evaluation for InceptionV3."""

from __future__ import annotations

import argparse
import csv
import json
import random
from collections import Counter
from pathlib import Path

from PIL import Image

LABELS = {"real": 0, "fake": 1}
SPLITS = {"train", "validation", "test"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def load_manifest(dataset_dir: Path) -> tuple[dict[str, object], dict[str, list[dict[str, str]]]]:
    config_path = dataset_dir / "dataset.json"
    manifest_path = dataset_dir / "manifest.csv"
    if not config_path.is_file() or not manifest_path.is_file():
        raise ValueError("Dataset requires dataset.json and manifest.csv; see dataset-template/README.md.")
    config = json.loads(config_path.read_text(encoding="utf-8"))
    for field in ("name", "version", "license"):
        if not config.get(field):
            raise ValueError(f"dataset.json must specify {field!r}; use 'unknown' when genuinely unknown.")
    rows = {split: [] for split in SPLITS}
    sources: dict[str, str] = {}
    with manifest_path.open(newline="", encoding="utf-8-sig") as stream:
        reader = csv.DictReader(stream)
        expected = {"path", "label", "source_id", "split"}
        if not reader.fieldnames or not expected.issubset(reader.fieldnames):
            raise ValueError("manifest.csv columns must include path,label,source_id,split.")
        for line, raw in enumerate(reader, start=2):
            row = {key: (raw.get(key) or "").strip() for key in expected}
            row["label"] = row["label"].lower()
            row["split"] = row["split"].lower()
            if row["label"] not in LABELS or row["split"] not in SPLITS or not row["source_id"]:
                raise ValueError(f"Invalid label, split or missing source_id on manifest line {line}.")
            path = (dataset_dir / row["path"]).resolve()
            if not path.is_relative_to(dataset_dir.resolve()):
                raise ValueError(f"Manifest path escapes dataset directory on line {line}.")
            if path.suffix.lower() not in IMAGE_EXTENSIONS or not path.is_file():
                raise ValueError(f"Missing or unsupported image path on manifest line {line}: {row['path']}")
            previous_split = sources.setdefault(row["source_id"], row["split"])
            if previous_split != row["split"]:
                raise ValueError(f"Source {row['source_id']!r} appears in multiple splits; fix leakage before training.")
            row["absolute_path"] = str(path)
            rows[row["split"]].append(row)
    for split, split_rows in rows.items():
        counts = Counter(row["label"] for row in split_rows)
        if not split_rows or any(counts[label] == 0 for label in LABELS):
            raise ValueError(f"{split} split must contain at least one real and one fake image.")
    config["sample_counts"] = {split: len(split_rows) for split, split_rows in rows.items()}
    return config, rows


class ManifestDataset:
    def __init__(self, rows: list[dict[str, str]], transform) -> None:
        self.rows, self.transform = rows, transform

    def __len__(self) -> int:
        return len(self.rows)

    def __getitem__(self, index: int):
        import torch

        row = self.rows[index]
        with Image.open(row["absolute_path"]) as image:
            tensor = self.transform(image.convert("RGB"))
        return tensor, LABELS[row["label"]]


def evaluate(model, loader, device: str) -> dict[str, object]:
    import numpy as np
    import torch

    model.eval()
    labels: list[int] = []
    probabilities: list[float] = []
    with torch.inference_mode():
        for images, targets in loader:
            logits = model(images.to(device))
            probabilities.extend(torch.softmax(logits, dim=1)[:, 1].cpu().tolist())
            labels.extend(targets.tolist())
    y = np.asarray(labels, dtype=np.int64)
    p = np.asarray(probabilities, dtype=np.float64)
    predicted = (p >= 0.5).astype(np.int64)
    tp = int(((predicted == 1) & (y == 1)).sum())
    tn = int(((predicted == 0) & (y == 0)).sum())
    fp = int(((predicted == 1) & (y == 0)).sum())
    fn = int(((predicted == 0) & (y == 1)).sum())
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {"samples": len(y), "threshold": 0.5, "accuracy": float((predicted == y).mean()), "precision_fake": precision, "recall_fake": recall, "f1_fake": f1, "confusion_matrix_real_fake": [[tn, fp], [fn, tp]]}


def train(args: argparse.Namespace) -> None:
    import numpy as np
    import torch
    from torch import nn
    from torch.utils.data import DataLoader
    from torchvision import models, transforms

    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)
    device = "cpu"
    config, splits = load_manifest(args.dataset_dir)
    transform = transforms.Compose([
        transforms.Resize((299, 299)),
        transforms.ToTensor(),
        transforms.Normalize((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    ])
    loaders = {
        name: DataLoader(ManifestDataset(rows, transform), batch_size=args.batch_size, shuffle=(name == "train"), num_workers=0)
        for name, rows in splits.items()
    }
    if args.imagenet_weights:
        model = models.inception_v3(weights=models.Inception_V3_Weights.DEFAULT)
        model.AuxLogits = None
        model.aux_logits = False
    else:
        model = models.inception_v3(weights=None, aux_logits=False, init_weights=False)
    model.fc = nn.Linear(model.fc.in_features, 2)
    for parameter in model.parameters():
        parameter.requires_grad = False
    for parameter in model.fc.parameters():
        parameter.requires_grad = True
    if args.fine_tune:
        for parameter in model.Mixed_7c.parameters():
            parameter.requires_grad = True
    model.to(device)
    train_counts = Counter(row["label"] for row in splits["train"])
    class_weights = torch.tensor([len(splits["train"]) / (2 * train_counts[name]) for name in ("real", "fake")], device=device)
    criterion = nn.CrossEntropyLoss(weight=class_weights)
    optimizer = torch.optim.AdamW((p for p in model.parameters() if p.requires_grad), lr=args.learning_rate)
    best_loss = float("inf")
    history: list[dict[str, float]] = []
    args.output_dir.mkdir(parents=True, exist_ok=True)
    checkpoint_path = args.output_dir / "inceptionv3_image.pt"

    for epoch in range(1, args.epochs + 1):
        model.eval()  # Frozen feature extractor remains in inference mode (including BatchNorm).
        model.fc.train()
        if args.fine_tune:
            model.Mixed_7c.train()
        loss_sum, seen = 0.0, 0
        for images, targets in loaders["train"]:
            images, targets = images.to(device), targets.to(device)
            optimizer.zero_grad(set_to_none=True)
            logits = model(images)
            loss = criterion(logits, targets)
            loss.backward()
            optimizer.step()
            loss_sum += loss.item() * len(targets)
            seen += len(targets)
        model.eval()
        val_loss_sum, val_seen = 0.0, 0
        with torch.inference_mode():
            for images, targets in loaders["validation"]:
                targets = targets.to(device)
                val_loss_sum += criterion(model(images.to(device)), targets).item() * len(targets)
                val_seen += len(targets)
        train_loss, validation_loss = loss_sum / seen, val_loss_sum / val_seen
        history.append({"epoch": float(epoch), "train_loss": train_loss, "validation_loss": validation_loss})
        print(f"epoch={epoch}/{args.epochs} train_loss={train_loss:.5f} validation_loss={validation_loss:.5f}")
        if validation_loss < best_loss:
            best_loss = validation_loss
            torch.save({"state_dict": model.state_dict(), "class_to_idx": LABELS, "architecture": "InceptionV3", "image_size": 299, "dataset": config}, checkpoint_path)

    best_state = torch.load(checkpoint_path, map_location=device, weights_only=True)
    model.load_state_dict(best_state["state_dict"], strict=True)
    metrics = {"dataset": config, "validation": evaluate(model, loaders["validation"], device), "test": evaluate(model, loaders["test"], device), "training_history": history, "checkpoint": checkpoint_path.name, "pretrained_imagenet_initialization": bool(args.imagenet_weights), "fine_tuned_mixed_7c": bool(args.fine_tune)}
    (args.output_dir / "evaluation.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Saved checkpoint: {checkpoint_path}")
    print("Held-out test metrics saved to evaluation.json; review dataset license and split provenance before reporting.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset_dir", type=Path, help="Folder containing dataset.json, manifest.csv and images")
    parser.add_argument("--output-dir", type=Path, default=Path("artifacts/image"))
    parser.add_argument("--epochs", type=int, default=5)
    parser.add_argument("--batch-size", type=int, default=2)
    parser.add_argument("--learning-rate", type=float, default=1e-4)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--imagenet-weights", action="store_true", help="Initialize from official ImageNet weights; may download weights")
    parser.add_argument("--fine-tune", action="store_true", help="Also fine-tune final Inception block; higher CPU/RAM cost")
    args = parser.parse_args()
    if args.epochs < 1 or args.batch_size < 1:
        parser.error("epochs and batch-size must be positive.")
    train(args)


if __name__ == "__main__":
    main()
