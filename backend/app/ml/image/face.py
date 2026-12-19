"""Locate a single frontal face before running the face-trained detector."""

from PIL import Image
from threading import Lock

_cascade = None
_lock = Lock()


def crop_face(image: Image.Image) -> Image.Image | None:
    import cv2
    import numpy as np

    global _cascade
    image = image.convert("RGB")
    width, height = image.size
    scale = min(1.0, 1024 / max(width, height))
    preview = image.resize((max(1, round(width * scale)), max(1, round(height * scale))))
    gray = cv2.cvtColor(np.asarray(preview), cv2.COLOR_RGB2GRAY)
    with _lock:
        if _cascade is None:
            cv2.setNumThreads(1)
            _cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
            if _cascade.empty():
                raise RuntimeError("Face detector could not be loaded")
        faces = _cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
    if len(faces) == 0:
        return None
    x, y, w, h = max(faces, key=lambda box: int(box[2]) * int(box[3]))
    x, y, w, h = (float(v) / scale for v in (x, y, w, h))
    if (w * h) / (width * height) >= 0.45:
        return image
    side = 1.5 * max(w, h)
    cx, cy = x + w / 2, y + h / 2
    box = (max(0, int(cx - side / 2)), max(0, int(cy - side / 2)),
           min(width, int(cx + side / 2)), min(height, int(cy + side / 2)))
    return image.crop(box)
