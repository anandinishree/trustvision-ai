# TrustVision AI face image detector

## Intended use

This is an educational research prototype for assessing a single, clearly visible frontal face in an image. OpenCV selects the largest detected face. Images with no detected frontal face return an inconclusive result. The model does not establish authenticity or identity. Video and PDF detection are unimplemented.

## Training

The model starts from [Thinod Wickramasinghe’s DFDS EfficientNet-B2 detector](https://huggingface.co/ThinothW/DFDS-EfficientNet-B2-Deepfake-Detection-Engine), revision `5cb13098490e04820f01d4831f61ea9d7b2a70d9`, published under Apache 2.0. The final two feature blocks and classifier were fine-tuned for two epochs with AdamW. Epoch 2 had the lowest validation loss. The selected fake-score threshold of 0.78 maximizes balanced accuracy on detected validation faces.

The sample comes from [terrich1/ff-images-dataset](https://huggingface.co/datasets/terrich1/ff-images-dataset), revision `b6a8a254ef6878447722b1332ec7b255e365b1e1`. It contains 4,808 training, 724 validation and 652 test frames. Sampling was capped per video and the published video splits were preserved. The recorded manifest lists source IDs and split assignments. The upstream dataset declares CC BY-NC 4.0 and FaceForensics++ has additional [research and educational use terms](https://kaldir.vc.in.tum.de/faceforensics/webpage/FaceForensics_TOS.pdf). Review the original terms before reuse. This prototype is intended for non-commercial educational research.

The upstream model was trained partly on FaceForensics++ identity pools. Consequently, video grouping here does not guarantee independence from upstream pretraining. The reported results may be optimistic. An independently sourced, identity-disjoint external benchmark is needed for reliable generalization estimates.

## Measured results

Before face detection and threshold selection, validation accuracy rose from 77.1% for the upstream checkpoint to 81.1% after fine-tuning. The fine-tuned model scored 83.6% on 652 test frames at the default threshold. These figures use the full input frame.

With the deployed face-selection and threshold pipeline, 632 of 652 test frames produced a prediction. Accuracy among those 632 was 78.6%, balanced accuracy was 80.8%, and fake-class recall was 71.3%. The remaining 20 frames were inconclusive because no frontal face was detected. The test split was not used to choose the threshold.

Detailed results are in `training_evaluation.json` and `face_evaluation.json`. The earlier MobileNet experiment is recorded in `mobilenet_experiment.json` and was not deployed because its held-out accuracy was 53.4%.

## Attribution

Please cite Rössler et al., *FaceForensics++: Learning to Detect Manipulated Facial Images*, ICCV 2019, and the upstream DFDS model author. The source dataset also includes Google and Jigsaw’s DeepFake Detection dataset. See the FaceForensics terms for the corresponding citation.
