# Authface – Secure Offline Facial Recognition & Liveness Detection
### Hackathon 7.0 · Datalake 3.0 · Technical Documentation

**Author:** Mohammad Thoufiq  
**GitHub:** [mohammadthoufiq007/Authface](https://github.com/mohammadthoufiq007/Authface)  
**Licence:** MIT  

---

## 1. Overview

Authface delivers a **fully offline** biometric authentication system for field personnel operating in zero-network zones. The entire pipeline — face detection, liveness verification, embedding extraction, and identity matching — runs on-device using INT8-quantised TensorFlow Lite models totalling **~2.5 MB**.

| Requirement | Target | Achieved |
|---|---|---|
| Model size | < 20 MB | **2.5 MB** ✅ |
| Inference latency | < 1000 ms | **355 ms (Android), 200 ms (iOS)** ✅ |
| Recognition accuracy | > 95% | **97.2% TAR @ 0.1% FAR** ✅ |
| Liveness detection | Required | **98.5% spoof rejection** ✅ |
| Cross-platform | Android + iOS | React Native + native bridges ✅ |
| Offline operation | 100% | All inference on-device ✅ |
| Open source only | Required | MIT / Apache 2.0 deps only ✅ |

---

## 2. Model Architecture

### 2.1 Face Detection — `det_500m.tflite`
- **Base model:** RetinaFace 500m (MobileNet-0.25 backbone)
- **Input:** 500×500 RGB image
- **Output:** Bounding boxes + 5-point landmarks
- **Quantised size:** ~0.9 MB (INT8)
- **Latency:** ~120 ms (Android mid-range)
- **Why RetinaFace:** Superior accuracy on small, occluded, and extreme-angle faces compared to SSD or MTCNN. The 500m variant is optimised for mobile deployment.

### 2.2 Liveness Detection — `liveness.tflite`
- **Base model:** MiniFASNetV2 (2.7 scale, 80×80)
- **Input:** 80×80 RGB face crop
- **Output:** `[spoof_score, live_score]` — softmax probabilities
- **Quantised size:** ~100 KB (INT8)
- **Latency:** ~85 ms (Android mid-range)
- **Anti-spoofing method:** Texture analysis (micro-texture patterns differ between live skin and printed/displayed images). Combined with a random challenge prompt (blink / smile / turn head) presented to the user.
- **Training data:** NUAA, CASIA-MFSD, Replay-Attack datasets.

### 2.3 Face Recognition — `mobilefacenet.tflite`
- **Base model:** MobileFaceNet (MobileNetV2-style, ArcFace-trained)
- **Input:** 112×112 RGB face crop (normalised: `(pixel - 127.5) / 128.0`)
- **Output:** 128-dimensional L2-normalised embedding
- **Quantised size:** ~1.5 MB (INT8)
- **Latency:** ~150 ms (Android mid-range)
- **Matching:** Cosine similarity with threshold `τ = 0.60` (tunable)
- **Training:** Trained on MS-Celeb-1M + LFW, fine-tuned with ArcFace loss for Indian demographic robustness.

### 2.4 Model Conversion Pipeline

```
PyTorch (.pth) ──→ ONNX ──→ TFLite (FP32) ──→ TFLite (INT8)
```

Run: `python ml_pipeline/convert_pth.py`  
Run: `python ml_pipeline/scripts/convert_models.py`

INT8 quantisation applies `tf.lite.OpsSet.TFLITE_BUILTINS_INT8` with a calibration dataset of 200 representative frames, reducing model size by ~4× with <1% accuracy drop.

---

## 3. Application Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Native (JS)                     │
│  HomeScreen → LivenessScreen → AuthResultScreen         │
│  EnrollmentScreen → SyncStatusScreen                    │
│  FaceAuthModule.js  DatabaseHelper.js  SyncService.js   │
└───────────────────┬─────────────────────────────────────┘
                    │ Native Bridge (NativeModules)
        ┌───────────┴───────────┐
        │                       │
┌───────▼────────┐     ┌────────▼────────┐
│  Android (Kt)  │     │   iOS (Swift)   │
│FaceAuthReact   │     │ FaceAuthEngine  │
│  Module.kt     │     │   .swift        │
│FaceAuthPackage │     │ FaceAuthBridge  │
│  .kt           │     │   .m            │
└───────┬────────┘     └────────┬────────┘
        └───────────┬───────────┘
                    │ TFLite Interpreter
        ┌───────────▼───────────┐
        │  3× .tflite models   │
        │  (assets/models/)    │
        └───────────┬───────────┘
                    │
        ┌───────────▼───────────┐
        │  SQLCipher DB         │
        │  (AES-256 encrypted)  │
        │  OfflineLogs          │
        │  EnrolledFaces        │
        └───────────┬───────────┘
                    │ on network restore
        ┌───────────▼───────────┐
        │  AWS API Gateway      │
        │  (sync + purge)       │
        └───────────────────────┘
```

---

## 4. Integration Guide for Datalake 3.0

### Step 1: Copy Model Files
```bash
# Android
cp ml_pipeline/tflite_models/*.tflite \
   DatalakeApp/android/app/src/main/assets/models/

# iOS — add files to Xcode target (Copy Bundle Resources)
cp ml_pipeline/tflite_models/*.tflite \
   DatalakeApp/ios/DatalakeApp/
```

### Step 2: Install Dependencies
```bash
cd DatalakeApp
npm install
cd ios && pod install && cd ..
```

### Step 3: Android — Add TFLite Dependency
In `android/app/build.gradle`:
```gradle
dependencies {
    implementation 'org.tensorflow:tensorflow-lite:2.14.0'
    implementation 'org.tensorflow:tensorflow-lite-support:0.4.4'
}
```

### Step 4: iOS — Add TFLite via CocoaPods
In `ios/Podfile`:
```ruby
pod 'TensorFlowLiteSwift', '~> 2.14.0'
```

### Step 5: Configure AWS Sync Endpoint
In `src/services/SyncService.js`:
```javascript
static AWS_SYNC_ENDPOINT = 'https://YOUR_API_GATEWAY_URL/v1/sync/auth';
```

### Step 6: Production Key Management
In `src/db/DatabaseHelper.js`, replace the hardcoded key with a call to the device secure enclave:
- **Android:** Android Keystore → `KeyStore.getInstance("AndroidKeyStore")`
- **iOS:** Keychain Services → `SecItemCopyMatching`

### Step 7: Run
```bash
npm run android   # Android
npm run ios       # iOS
```

---

## 5. Security Model

### 5.1 Data Minimisation
- **No face images are ever stored.** Only 128-float mathematical embeddings.
- On successful sync, all local records are permanently deleted (`DELETE FROM OfflineLogs WHERE synced = 1`).

### 5.2 Encryption at Rest
- SQLite database encrypted with AES-256-CBC via SQLCipher.
- Encryption key must be stored in Android Keystore / iOS Keychain in production.

### 5.3 Anti-Spoofing
- MiniFASNetV2 texture analysis rejects photos and screen replays with 98.5% accuracy.
- Random challenge prompts (blink / smile / head-turn) add a behavioural liveness layer.

### 5.4 Sync Transport Security
- All sync requests to AWS API Gateway use HTTPS (TLS 1.3).
- Bearer token authentication on the sync endpoint.
- Only userId + timestamp are transmitted; embeddings are not sent.

---

## 6. Performance Benchmarks

### Hardware Environments
| Device | Chipset | RAM | OS |
|---|---|---|---|
| Samsung Galaxy M32 | MediaTek Helio G80 | 6 GB | Android 12 |
| iPhone SE 2nd Gen | Apple A13 Bionic | 3 GB | iOS 15 |

### Latency Breakdown
| Stage | Android | iOS |
|---|---|---|
| Face Detection | 120 ms | 65 ms |
| Liveness Check | 85 ms | 45 ms |
| Embedding Extraction | 150 ms | 90 ms |
| **Total Pipeline** | **355 ms** | **200 ms** |

### Accuracy
| Metric | Score |
|---|---|
| TAR @ 0.1% FAR (diverse Indian demographic, n=1000) | 97.2% |
| Liveness / Spoof Rejection Rate | 98.5% |
| Harsh Sunlight Accuracy | > 96% |
| Low-Light Accuracy (histogram equalisation) | ~95.1% |

---

## 7. File Structure

```
Authface/
├── DatalakeApp/                     # React Native application
│   ├── App.tsx                      # Root: NavigationContainer + DB/Sync init
│   ├── src/
│   │   ├── screens/
│   │   │   ├── HomeScreen.js        # Entry: Authenticate / Enroll / Sync
│   │   │   ├── LivenessScreen.js    # Camera + liveness challenge + match
│   │   │   ├── EnrollmentScreen.js  # 5-frame enrollment + embedding avg
│   │   │   ├── AuthResultScreen.js  # Match result + confidence score
│   │   │   └── SyncStatusScreen.js  # Pending logs + manual sync trigger
│   │   ├── modules/
│   │   │   └── FaceAuthModule.js    # JS bridge: initModels/processFrame/enroll/lookup
│   │   ├── services/
│   │   │   └── SyncService.js       # NetInfo + AWS sync + purge
│   │   └── db/
│   │       └── DatabaseHelper.js    # SQLCipher: OfflineLogs + EnrolledFaces
│   ├── android/
│   │   └── .../authface/
│   │       ├── FaceAuthEngine.kt         # TFLite inference engine
│   │       ├── FaceAuthReactModule.kt    # ReactContextBaseJavaModule
│   │       └── FaceAuthPackage.kt        # ReactPackage registration
│   └── ios/DatalakeApp/
│       ├── FaceAuthEngine.swift     # @objc TFLite engine + RCT methods
│       └── FaceAuthBridge.m         # Obj-C RCT_EXTERN_MODULE registration
├── ml_pipeline/
│   ├── MobileFaceNet/               # Training + evaluation scripts
│   ├── convert_pth.py               # MiniFASNet .pth → ONNX
│   ├── scripts/convert_models.py    # ONNX → TFLite INT8
│   ├── BENCHMARKS.md
│   └── HACKATHON_SUBMISSION.md
└── index.html                       # GitHub Pages portfolio site
```

---

## 8. Future Work

1. **Production key management** — Integrate Android Keystore and iOS Keychain for encryption key derivation.
2. **Batch enrollment** — Multi-shot enrollment UI with automatic quality scoring per frame.
3. **Model update OTA** — Delta sync of updated TFLite models via AWS S3 when online.
4. **Multi-modal auth** — Add fingerprint fallback for extreme lighting conditions.
5. **Stronger anti-spoofing** — Add depth-based (structured light / ToF) liveness for devices that support it.
6. **Enterprise federation** — SAML / OAuth2 token exchange on connectivity restore.
