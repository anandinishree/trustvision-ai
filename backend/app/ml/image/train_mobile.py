"""Train a MobileNetV3 image classifier on a source-grouped manifest."""

import argparse
import json
import random
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader

from app.ml.image.mobile import ARCHITECTURE, CLASS_TO_IDX, IMAGE_SIZE, make_model, make_transform
from app.ml.image.train import ManifestDataset, load_manifest


def metrics(logits, labels):
    predicted = logits.argmax(1)
    tn = int(((predicted == 0) & (labels == 0)).sum())
    fp = int(((predicted == 1) & (labels == 0)).sum())
    fn = int(((predicted == 0) & (labels == 1)).sum())
    tp = int(((predicted == 1) & (labels == 1)).sum())
    precision = tp / max(1, tp + fp)
    recall = tp / max(1, tp + fn)
    return {"samples": len(labels), "accuracy": (tp + tn) / len(labels),
            "balanced_accuracy": (recall + tn / max(1, tn + fp)) / 2,
            "precision_fake": precision, "recall_fake": recall,
            "f1_fake": 2 * precision * recall / max(1e-12, precision + recall),
            "confusion_matrix_real_fake": [[tn, fp], [fn, tp]]}


def extract(model, rows, batch_size, mirror=False):
    loader = DataLoader(ManifestDataset(rows, make_transform()), batch_size=batch_size, shuffle=False)
    features, labels = [], []
    model.eval()
    with torch.inference_mode():
        for batch, targets in loader:
            views = [batch, batch.flip(-1)] if mirror else [batch]
            for view in views:
                features.append(model.avgpool(model.features(view)).flatten(1).clone())
                labels.append(targets.clone())
    # Clone outside inference mode so the head can backpropagate through its inputs.
    return torch.cat(features).clone(), torch.cat(labels).clone()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--pretrained", type=Path, required=True, help="Official torchvision MobileNetV3 Small ImageNet weights")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--epochs", type=int, default=40)
    parser.add_argument("--fine-tune-epochs", type=int, default=0, help="Fine-tune the final three feature blocks after head training")
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--threads", type=int, default=4)
    args = parser.parse_args()
    if min(args.epochs, args.batch_size, args.threads) < 1 or args.fine_tune_epochs < 0:
        parser.error("epochs, batch-size and threads must be positive")
    random.seed(42)
    np.random.seed(42)
    torch.manual_seed(42)
    torch.set_num_threads(args.threads)
    config, splits = load_manifest(args.dataset)
    model = make_model()
    pretrained = torch.load(args.pretrained, map_location="cpu", weights_only=True)
    model.features.load_state_dict({k.removeprefix("features."): v for k, v in pretrained.items() if k.startswith("features.")})
    for parameter in model.features.parameters():
        parameter.requires_grad = False
    print("Extracting training features", flush=True)
    train_x, train_y = extract(model, splits["train"], args.batch_size, mirror=True)
    print("Extracting validation features", flush=True)
    val_x, val_y = extract(model, splits["validation"], args.batch_size)
    weights = len(train_y) / (2 * torch.bincount(train_y, minlength=2).float())
    criterion = nn.CrossEntropyLoss(weight=weights)
    optimizer = torch.optim.AdamW(model.classifier.parameters(), lr=0.001, weight_decay=0.01)
    best_loss, best_head, best_epoch, stale = float("inf"), None, 0, 0
    history = []
    for epoch in range(1, args.epochs + 1):
        model.classifier.train()
        for idx in torch.randperm(len(train_y)).split(64):
            optimizer.zero_grad()
            loss = criterion(model.classifier(train_x[idx]), train_y[idx])
            loss.backward()
            optimizer.step()
        model.classifier.eval()
        with torch.no_grad():
            logits = model.classifier(val_x)
            val_loss = float(criterion(logits, val_y))
            acc = metrics(logits, val_y)["balanced_accuracy"]
        history.append({"epoch": epoch, "validation_loss": val_loss, "validation_balanced_accuracy": acc})
        print(f"epoch {epoch}: validation_loss={val_loss:.4f} balanced_accuracy={acc:.4f}", flush=True)
        if val_loss < best_loss:
            best_loss, best_epoch, stale = val_loss, epoch, 0
            best_head = {k: v.clone() for k, v in model.classifier.state_dict().items()}
        else:
            stale += 1
        if stale >= 8:
            break
    model.classifier.load_state_dict(best_head)
    model.eval()
    with torch.no_grad():
        validation = metrics(model.classifier(val_x), val_y)
    fine_tune_history = []
    selected_stage = f"head epoch {best_epoch}"
    if args.fine_tune_epochs:
        for parameter in model.features[-3:].parameters():
            parameter.requires_grad = True
        optimizer = torch.optim.AdamW([
            {"params": model.features[-3:].parameters(), "lr": 0.0001},
            {"params": model.classifier.parameters(), "lr": 0.0003},
        ], weight_decay=0.01)
        loader = DataLoader(ManifestDataset(splits["train"], make_transform()), batch_size=args.batch_size, shuffle=True)
        best_state = {k: v.clone() for k, v in model.state_dict().items()}
        for epoch in range(1, args.fine_tune_epochs + 1):
            model.eval()
            model.features[-3:].train()
            model.classifier.train()
            for images, targets in loader:
                if torch.rand(()) < 0.5:
                    images = images.flip(-1)
                optimizer.zero_grad()
                loss = criterion(model(images), targets)
                loss.backward()
                optimizer.step()
            val_features, _ = extract(model, splits["validation"], args.batch_size)
            with torch.no_grad():
                logits = model.classifier(val_features)
                val_loss = float(criterion(logits, val_y))
                acc = metrics(logits, val_y)["balanced_accuracy"]
            fine_tune_history.append({"epoch": epoch, "validation_loss": val_loss, "validation_balanced_accuracy": acc})
            print(f"fine-tune {epoch}: validation_loss={val_loss:.4f} balanced_accuracy={acc:.4f}", flush=True)
            if val_loss < best_loss:
                best_loss = val_loss
                best_state = {k: v.clone() for k, v in model.state_dict().items()}
                selected_stage = f"fine-tune epoch {epoch}"
        model.load_state_dict(best_state)
        model.eval()
        val_features, _ = extract(model, splits["validation"], args.batch_size)
        with torch.no_grad():
            validation = metrics(model.classifier(val_features), val_y)
    print("Extracting held-out test features", flush=True)
    test_x, test_y = extract(model, splits["test"], args.batch_size)
    with torch.no_grad():
        test = metrics(model.classifier(test_x), test_y)
    args.output.mkdir(parents=True, exist_ok=True)
    torch.save({"architecture": ARCHITECTURE, "class_to_idx": CLASS_TO_IDX, "image_size": IMAGE_SIZE,
                "state_dict": model.state_dict(), "dataset": config}, args.output / "mobilenetv3_image.pt")
    report = {"architecture": ARCHITECTURE, "initialization": "ImageNet pretrained features",
              "dataset": config, "seed": 42, "best_epoch": best_epoch, "selected_stage": selected_stage, "threshold": 0.5,
              "validation": validation, "test": test, "history": history, "fine_tune_history": fine_tune_history}
    (args.output / "evaluation.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"validation": validation, "test": test}, indent=2), flush=True)


if __name__ == "__main__":
    main()
