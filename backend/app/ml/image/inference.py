from pathlib import Path

from PIL import Image


class InferenceUnavailable(RuntimeError):
    pass


class ImageInference:
    """CPU InceptionV3 inference. A trained checkpoint is required for predictions."""

    class_names = ("real", "fake")

    def __init__(self, checkpoint: Path | None, device: str = "cpu") -> None:
        self.checkpoint = checkpoint
        self.device_name = device
        self.model = None
        self.transform = None
        self.error: str | None = None
        if checkpoint is None or not checkpoint.is_file():
            self.error = "No trained InceptionV3 checkpoint is configured."
            return
        try:
            import torch
            from torch import nn
            from torchvision import models, transforms

            model = models.inception_v3(weights=None, aux_logits=False, init_weights=False)
            model.fc = nn.Linear(model.fc.in_features, 2)
            state = torch.load(checkpoint, map_location="cpu", weights_only=True)
            if isinstance(state, dict) and "state_dict" in state:
                state = state["state_dict"]
            model.load_state_dict(state, strict=True)
            model.to(device)
            model.eval()
            self.model = model
            self.transform = transforms.Compose([
                transforms.Resize((299, 299)),
                transforms.ToTensor(),
                transforms.Normalize(mean=(0.485, 0.456, 0.406), std=(0.229, 0.224, 0.225)),
            ])
        except Exception as exc:
            self.error = f"Could not load configured image checkpoint: {type(exc).__name__}."

    @property
    def ready(self) -> bool:
        return self.model is not None

    def predict(self, image: Image.Image) -> tuple[float, float]:
        if not self.ready:
            raise InferenceUnavailable(self.error or "Image inference is unavailable.")
        import torch

        tensor = self.transform(image.convert("RGB")).unsqueeze(0).to(self.device_name)
        with torch.inference_mode():
            probabilities = torch.softmax(self.model(tensor), dim=1)[0].cpu().tolist()
        return float(probabilities[0]), float(probabilities[1])
