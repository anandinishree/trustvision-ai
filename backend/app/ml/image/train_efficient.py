"""Fine-tune an EfficientNet-B2 deepfake checkpoint on a video-grouped manifest."""

import argparse
import json
import random
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader

from app.ml.image.efficient import ARCHITECTURE, IMAGE_SIZE, make_model, make_transform
from app.ml.image.train import ManifestDataset, load_manifest
from app.ml.image.train_mobile import metrics


def evaluate(model, loader, criterion):
    model.eval()
    logits, targets, total_loss, count = [], [], 0.0, 0
    with torch.inference_mode():
        for images, labels in loader:
            output = model(images)
            total_loss += float(criterion(output, labels)) * len(labels)
            count += len(labels)
            logits.append(output)
            targets.append(labels)
    return total_loss / count, metrics(torch.cat(logits), torch.cat(targets))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--pretrained", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--epochs", type=int, default=2)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--threads", type=int, default=6)
    args = parser.parse_args()
    if min(args.epochs, args.batch_size, args.threads) < 1:
        parser.error("epochs, batch-size and threads must be positive")
    random.seed(42)
    np.random.seed(42)
    torch.manual_seed(42)
    torch.set_num_threads(args.threads)
    config, splits = load_manifest(args.dataset)
    loaders = {key: DataLoader(ManifestDataset(rows, make_transform()), batch_size=args.batch_size,
                               shuffle=key == "train") for key, rows in splits.items()}
    model = make_model()
    state = torch.load(args.pretrained, map_location="cpu", weights_only=True)["model_state_dict"]
    # The published checkpoint uses fake=0, real=1. Normalize to our real=0, fake=1.
    state["classifier.1.weight"] = state["classifier.1.weight"][[1, 0]]
    state["classifier.1.bias"] = state["classifier.1.bias"][[1, 0]]
    model.load_state_dict(state, strict=True)
    del state
    criterion = nn.CrossEntropyLoss()
    best_loss, baseline = evaluate(model, loaders["validation"], criterion)
    print(f"Baseline validation loss={best_loss:.4f} metrics={baseline}", flush=True)
    best_state = {key: value.clone() for key, value in model.state_dict().items()}
    selected_epoch, history = 0, []
    for parameter in model.parameters():
        parameter.requires_grad = False
    for parameter in model.features[-2:].parameters():
        parameter.requires_grad = True
    for parameter in model.classifier.parameters():
        parameter.requires_grad = True
    optimizer = torch.optim.AdamW([
        {"params": model.features[-2:].parameters(), "lr": 0.00001},
        {"params": model.classifier.parameters(), "lr": 0.0001},
    ], weight_decay=0.01)
    for epoch in range(1, args.epochs + 1):
        model.eval()
        model.features[-2:].train()
        model.classifier.train()
        for images, labels in loaders["train"]:
            if torch.rand(()) < 0.5:
                images = images.flip(-1)
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()
        val_loss, val_metrics = evaluate(model, loaders["validation"], criterion)
        history.append({"epoch": epoch, "validation_loss": val_loss, "validation": val_metrics})
        print(f"Epoch {epoch} validation loss={val_loss:.4f} metrics={val_metrics}", flush=True)
        if val_loss < best_loss:
            best_loss, selected_epoch = val_loss, epoch
            best_state = {key: value.clone() for key, value in model.state_dict().items()}
    model.load_state_dict(best_state)
    val_loss, validation = evaluate(model, loaders["validation"], criterion)
    _, test = evaluate(model, loaders["test"], criterion)
    args.output.mkdir(parents=True, exist_ok=True)
    torch.save({"architecture": ARCHITECTURE, "class_to_idx": {"real": 0, "fake": 1},
                "image_size": IMAGE_SIZE, "state_dict": model.state_dict()}, args.output / "efficientnetb2_image.pt")
    report = {"architecture": ARCHITECTURE, "initialization": "ThinothW/DFDS-EfficientNet-B2-Deepfake-Detection-Engine",
              "pretraining_overlap_risk": "Upstream training includes FF++ identities; splits here are video-grouped but cannot establish independence from upstream pretraining.",
              "dataset": config, "seed": 42, "selected_epoch": selected_epoch, "baseline_validation": baseline,
              "validation": validation, "test": test, "history": history, "threshold": 0.5}
    (args.output / "evaluation.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"selected_epoch": selected_epoch, "validation": validation, "test": test}, indent=2), flush=True)


if __name__ == "__main__":
    main()
