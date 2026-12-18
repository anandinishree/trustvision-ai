# Labeled image dataset manifest

Copy this folder and add images under it. Do not put personal Downloads media into training unless it is intentionally labeled and licensed for this research.

Create `dataset.json` with `name`, `version`, and `license`. Create `manifest.csv` with columns `path,label,source_id,split`. Labels are `real` or `fake`; splits are `train`, `validation`, or `test`. Use a stable `source_id` for the original source image/video. Every frame or crop from one source must have the same source ID and therefore remain in one split. The training script rejects a source ID appearing in multiple splits and requires both labels in all three splits.

Example CSV:

```csv
path,label,source_id,split
images/real/a1.jpg,real,source-a,train
images/fake/b1.jpg,fake,source-b,train
images/real/c1.jpg,real,source-c,validation
images/fake/d1.jpg,fake,source-d,validation
images/real/e1.jpg,real,source-e,test
images/fake/f1.jpg,fake,source-f,test
```

Do not report the example records above as real data; replace them with licensed dataset files and provenance.
