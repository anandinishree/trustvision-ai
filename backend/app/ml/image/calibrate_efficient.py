"""Calibrate the face-cropped inference threshold on validation data only."""

import argparse
import json
from pathlib import Path

import torch
from PIL import Image

from app.ml.image.efficient import make_model, make_transform
from app.ml.image.face import crop_face
from app.ml.image.train import LABELS, load_manifest
from app.ml.image.train_mobile import metrics


def collect(model, rows, root, batch_size):
    transform = make_transform()
    logits, targets, batch, batch_targets = [], [], [], []
    skipped = 0

    def flush():
        if batch:
            with torch.inference_mode():
                logits.append(model(torch.stack(batch)))
            targets.extend(batch_targets)
            batch.clear()
            batch_targets.clear()

    for row in rows:
        with Image.open(root / row["path"]) as image:
            face = crop_face(image)
            if face is None:
                skipped += 1
                continue
            batch.append(transform(face))
            batch_targets.append(LABELS[row["label"]])
        if len(batch) >= batch_size:
            flush()
    flush()
    if not logits:
        raise ValueError("No faces detected in this split.")
    return torch.cat(logits), torch.tensor(targets), skipped


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("checkpoint", type=Path)
    parser.add_argument("--batch-size", type=int, default=16)
    args = parser.parse_args()
    torch.set_num_threads(6)
    _, splits = load_manifest(args.dataset)
    checkpoint = torch.load(args.checkpoint, map_location="cpu", weights_only=True)
    model = make_model()
    model.load_state_dict(checkpoint["state_dict"])
    model.eval()
    val, y, skipped = collect(model, splits["validation"], args.dataset, args.batch_size)
    probabilities = val.softmax(1)[:, 1]
    candidates = [i / 100 for i in range(5, 96)]
    def score(threshold):
        predicted = probabilities >= threshold
        return float(((predicted[y == 1]).float().mean() + (~predicted[y == 0]).float().mean()) / 2)
    threshold = max(candidates, key=lambda t: (score(t), -abs(t - 0.5)))
    checkpoint["decision_threshold"] = threshold
    torch.save(checkpoint, args.checkpoint)

    def threshold_metrics(values, labels):
        # Shift the logit so argmax implements the selected probability threshold.
        adjusted = values.clone()
        adjusted[:, 1] -= torch.logit(torch.tensor(threshold))
        return metrics(adjusted, labels)

    test, test_y, test_skipped = collect(model, splits["test"], args.dataset, args.batch_size)
    report = {"decision_threshold": threshold, "selection": "Validation balanced accuracy on detected faces",
              "validation": {**threshold_metrics(val, y), "no_face": skipped},
              "test": {**threshold_metrics(test, test_y), "no_face": test_skipped}}
    path = args.checkpoint.parent / "face_evaluation.json"
    path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    main()
