from pathlib import Path

from PIL import Image


class InferenceUnavailable(RuntimeError):
    pass


class ImageInference:
    """Image inference using a validated, trained checkpoint."""

    class_names = ("real", "fake")

    def __init__(self, checkpoint: Path | None, device: str = "cpu") -> None:
        self.checkpoint = checkpoint
        self.device_name = device
        self.model = None
        self.transform = None
        self.name = "Image detector"
        self.decision_threshold = 0.5
        self.error: str | None = None
        if checkpoint is None or not checkpoint.is_file():
            self.error = "No trained image checkpoint is configured."
            return
        try:
            import torch
            from torch import nn
            from torchvision import models, transforms

            state = torch.load(checkpoint, map_location="cpu", weights_only=True)
            architecture = state.get("architecture", "InceptionV3") if isinstance(state, dict) else "InceptionV3"
            threshold = float(state.get("decision_threshold", 0.5)) if isinstance(state, dict) else 0.5
            if not 0 < threshold < 1:
                raise ValueError("Invalid decision threshold")
            if isinstance(state, dict) and state.get("class_to_idx", {"real": 0, "fake": 1}) != {"real": 0, "fake": 1}:
                raise ValueError("Unsupported class mapping")
            if architecture == "MobileNetV3Small":
                from app.ml.image.mobile import make_model, make_transform
                model = make_model()
                transform = make_transform()
            elif architecture == "EfficientNetB2":
                from app.ml.image.efficient import make_model, make_transform
                model = make_model()
                transform = make_transform()
            elif architecture == "InceptionV3":
                model = models.inception_v3(weights=None, aux_logits=False, init_weights=False)
                model.fc = nn.Linear(model.fc.in_features, 2)
                transform = transforms.Compose([
                    transforms.Resize((299, 299)),
                    transforms.ToTensor(),
                    transforms.Normalize(mean=(0.485, 0.456, 0.406), std=(0.229, 0.224, 0.225)),
                ])
            else:
                raise ValueError("Unsupported architecture")
            if isinstance(state, dict) and "state_dict" in state:
                state = state["state_dict"]
            model.load_state_dict(state, strict=True)
            model.to(device)
            model.eval()
            if device == "cpu":
                torch.set_num_threads(min(4, torch.get_num_threads()))
            self.model = model
            self.transform = transform
            self.name = architecture
            self.decision_threshold = threshold
        except Exception as exc:
            self.error = f"Could not load configured image checkpoint: {type(exc).__name__}."

    @property
    def ready(self) -> bool:
        return self.model is not None

    def predict(self, image: Image.Image) -> tuple[float, float]:
        if not self.ready:
            raise InferenceUnavailable(self.error or "Image inference is unavailable.")
        import torch

        if self.name == "EfficientNetB2":
            from app.ml.image.face import crop_face
            image = crop_face(image)
            if image is None:
                raise InferenceUnavailable("No clear frontal face was detected. This model analyzes faces.")
        tensor = self.transform(image.convert("RGB")).unsqueeze(0).to(self.device_name)
        with torch.inference_mode():
            probabilities = torch.softmax(self.model(tensor), dim=1)[0].cpu().tolist()
        return float(probabilities[0]), float(probabilities[1])
