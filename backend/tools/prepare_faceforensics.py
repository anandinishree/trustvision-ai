"""Recreate the recorded sample from locally downloaded FaceForensics++ Parquet files.

Download the data/*.parquet files from terrich1/ff-images-dataset first.
Requires pyarrow, which is only needed for dataset preparation.
"""

import argparse
import csv
import json
import re
from collections import defaultdict
from pathlib import Path

import pyarrow.parquet as pq


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("parquet_dir", type=Path)
    parser.add_argument("output_dir", type=Path)
    args = parser.parse_args()
    manifest = Path(__file__).resolve().parents[1] / "models" / "faceforensics_sample.csv"
    with manifest.open(newline="", encoding="utf-8") as stream:
        reader = csv.DictReader(stream)
        fields, rows = reader.fieldnames, list(reader)
    groups = defaultdict(list)
    for row in rows:
        name = row["path"]
        extra = re.fullmatch(r"train_extra_(\d+)_(\d+)_(\d+)\.jpg", name)
        regular = re.fullmatch(r"(train|validation|test)_(\d+)_(\d+)\.jpg", name)
        if extra:
            shard, group, index = map(int, extra.groups())
            filename = f"train-{shard:05d}-of-00005.parquet"
        elif regular:
            split, group, index = regular.groups()
            group, index = int(group), int(index)
            filename = f"{split}-00000-of-{5 if split == 'train' else 1:05d}.parquet"
        else:
            raise ValueError(f"Unexpected sample filename {name}")
        groups[(filename, group)].append((index, row))
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for (filename, group), entries in groups.items():
        table = pq.ParquetFile(args.parquet_dir / filename).read_row_group(group, columns=["image", "label", "video_id"])
        for index, row in entries:
            expected_label = "real" if table["label"][index].as_py() == 1 else "fake"
            if expected_label != row["label"] or str(table["video_id"][index].as_py()) != row["source_id"]:
                raise ValueError(f"Dataset changed at {filename}, group {group}, row {index}")
            (args.output_dir / row["path"]).write_bytes(table["image"][index].as_py()["bytes"])
    with (args.output_dir / "manifest.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    (args.output_dir / "dataset.json").write_text(json.dumps({
        "name": "FaceForensics++ sample via terrich1/ff-images-dataset",
        "version": "HF main, sampled seed 42/43, grouped by video",
        "license": "CC BY-NC 4.0 as stated by dataset publisher",
        "source": "https://huggingface.co/datasets/terrich1/ff-images-dataset",
    }, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
