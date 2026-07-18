# TFLite Model Files

Place the following three `.tflite` files in this directory before building the app.

## Required Files

| File | Model | Size | Purpose |
|------|-------|------|---------|
| `det_500m.tflite` | RetinaFace 500m (MobileNet-0.25) | ~0.9 MB | Face detection + bounding box |
| `liveness.tflite` | MiniFASNetV2 (2.7 scale, 80×80) | ~100 KB | Anti-spoofing liveness check |
| `mobilefacenet.tflite` | MobileFaceNet (ArcFace, 112×112) | ~1.5 MB | 128-dim face embedding |

**Total: ~2.5 MB** (well under the 20 MB hackathon limit)

## Generating the Models

Run the conversion pipeline from the `ml_pipeline/` directory:

```bash
cd ../../ml_pipeline

# 1. Convert MiniFASNet .pth weights → ONNX
python convert_pth.py

# 2. Convert all ONNX models → TFLite INT8
python scripts/convert_models.py

# 3. Copy output files here
cp tflite_models/*.tflite ../DatalakeApp/android/app/src/main/assets/models/
```

## iOS

Copy the same three `.tflite` files to `DatalakeApp/ios/DatalakeApp/` and add them
to the Xcode target under **Build Phases → Copy Bundle Resources**.
