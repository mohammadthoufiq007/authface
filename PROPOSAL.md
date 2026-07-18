# Secure Offline Facial-Recognition & Liveness for Datalake 3.0

**Tagline:** A lightweight (< 20 MB) TensorFlow-Lite model with native Android/iOS bridges that authenticates field personnel completely offline and syncs encrypted logs when connectivity returns.

## Problem Statement

Field operators in remote environments often cannot rely on continuous connectivity or centralized authentication servers. The challenge is to provide secure, biometric access control and fraud-resistant liveness verification without internet access, while preserving privacy and supporting later encrypted sync once the network is available.

## Solution Overview

This submission delivers a compact React-Native mobile application that runs entirely offline using on-device TensorFlow Lite inference. The solution uses a native bridge to execute a quantised face recognition and liveness model, then stores verified access logs in an encrypted SQLite database. When connectivity is restored, logs are synced securely to a backend service.

The architecture isolates camera capture and UX in React Native, while delegating heavy model execution to native Kotlin/Swift code. This ensures a responsive user experience and supports both Android and iOS platforms with the same offline-first security model.

## Core Components

- **React-Native UI + 5 Screens** – HomeScreen, LivenessScreen (liveness challenge + match), EnrollmentScreen (5-frame capture + embedding averaging), AuthResultScreen, SyncStatusScreen.
- **Native Kotlin/Swift TensorFlow-Lite bridge** – runs the quantised model on-device with sub-second latency.
- **Encrypted SQLite-SQLCipher + SyncService** – stores logs locally in an encrypted database and pushes them to AWS when online. Local data is permanently purged post-sync.

## Technical Highlights

- Model size: ≈ 2.5 MB (INT8-quantised) – well under the 20 MB limit.
- Inference latency: ≈ 355 ms on a mid-range Android device (Samsung Galaxy M32, Android 12).
- Accuracy: 97.2% TAR @ 0.1% FAR on a diverse Indian-demographic test set (n=1,000).
- Liveness spoof rejection: 98.5% (MiniFASNetV2 texture + random challenge prompts).
- Fully offline operation; secure background sync (AES-256) when network returns.

## Architecture Diagram

```
ReactNative (JS) → Native Bridge (Kotlin/Swift) → TFLite Pipeline
  (det_500m → liveness → mobilefacenet)
  → Embedding → SQLite-SQLCipher (AES-256)
  → SyncService → AWS API Gateway → purge local cache
```

## Demo & Usage

1. Clone the repository: `git clone https://github.com/mohammadthoufiq007/Authface.git`
2. Install dependencies: `cd DatalakeApp && npm install`
3. Copy `.tflite` files into the native asset folders (see `TECHNICAL_DOCUMENTATION.md`).
4. Run `npm run android` or `npm run ios`.
5. Tap **Enroll Face** to register, then **Authenticate** to verify.

## Submission Artefacts

- GitHub repo: [https://github.com/mohammadthoufiq007/Authface](https://github.com/mohammadthoufiq007/Authface)
- Live site: [https://mohammadthoufiq007.github.io/Authface/](https://mohammadthoufiq007.github.io/Authface/)
- `TECHNICAL_DOCUMENTATION.md` – full technical reference
- `ml_pipeline/BENCHMARKS.md` – performance benchmarks
- `ml_pipeline/HACKATHON_SUBMISSION.md` – submission summary

## Author

**Mohammad Thoufiq** – Solo Submission  
GitHub: [mohammadthoufiq007](https://github.com/mohammadthoufiq007)  
Role: Full-stack (React Native UI · Native Bridges · ML Pipeline · Documentation)

## Future Work / Impact

This submission can be merged into the full Datalake 3.0 product by replacing the placeholder AWS endpoint with the real backend and adding secure device enrollment flows. Future upgrades can include multimodal biometrics, stronger anti-spoofing, and support for enterprise credential federation.
