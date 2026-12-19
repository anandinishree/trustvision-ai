"""CPU-friendly image detector architecture and preprocessing."""

IMAGE_SIZE = 160
CLASS_TO_IDX = {"real": 0, "fake": 1}
ARCHITECTURE = "MobileNetV3Small"


def make_transform():
    from torchvision import transforms

    return transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    ])


def make_model():
    from torch import nn
    from torchvision.models import mobilenet_v3_small

    model = mobilenet_v3_small(weights=None)
    features = model.classifier[0].in_features
    model.classifier = nn.Sequential(
        nn.Dropout(0.2), nn.Linear(features, 128), nn.Hardswish(),
        nn.Dropout(0.2), nn.Linear(128, 2),
    )
    return model
