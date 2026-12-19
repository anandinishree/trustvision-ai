"""EfficientNet-B2 deepfake image classifier and shared preprocessing."""

ARCHITECTURE = "EfficientNetB2"
IMAGE_SIZE = 260


def make_model():
    from torch import nn
    from torchvision.models import efficientnet_b2

    model = efficientnet_b2(weights=None)
    model.classifier = nn.Sequential(nn.Dropout(0.3), nn.Linear(1408, 2))
    return model


def make_transform():
    from torchvision import transforms

    return transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE), interpolation=transforms.InterpolationMode.BICUBIC),
        transforms.ToTensor(),
        transforms.Normalize((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    ])
