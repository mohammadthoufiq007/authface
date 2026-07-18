```markdown
# Authface

[![GitHub Pages](https://github.com/mohammadthoufiq007/Authface/actions/workflows/pages.yml/badge.svg)](https://mohammadthoufiq007.github.io/Authface/)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![React Native](https://img.shields.io/badge/React%20Native-0.85-61dafb.svg)](https://reactnative.dev)
[![TFLite](https://img.shields.io/badge/TensorFlow%20Lite-INT8-ff6f00.svg)](https://www.tensorflow.org/lite)

<<<<<<< HEAD
> **Hackathon 7.0 Submission** — Secure offline facial recognition & liveness detection for Datalake 3.0.

## 🚀 Live Demo

**[View Portfolio Site →](https://mohammadthoufiq007.github.io/Authface/)**

---

## ✨ What It Does

Authface authenticates field personnel **100% offline** using three INT8-quantised TFLite models totalling **2.5 MB**. The pipeline runs in **355 ms** on a mid-range Android device with **97.2% accuracy** on diverse Indian demographics.

| Metric | Target | Result |
|---|---|---|
| Model size | < 20 MB | **2.5 MB** ✅ |
| Latency | < 1000 ms | **355 ms (Android), 200 ms (iOS)** ✅ |
| Accuracy | > 95% | **97.2% TAR @ 0.1% FAR** ✅ |
| Liveness | Required | **98.5% spoof rejection** ✅ |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│               React Native (JS)                  │
│  Home → Liveness → AuthResult                   │
│  Enroll → SyncStatus                            │
└────────────────┬────────────────────────────────┘
                 │ NativeModules bridge
      ┌──────────┴──────────┐
      │ Kotlin (Android)    │  Swift (iOS)
      │ FaceAuthReactModule │  FaceAuthEngine
      └──────────┬──────────┘
                 │ TFLite Interpreter
      ┌──────────▼──────────────────────────────┐
      │  det_500m.tflite  → Face Detection      │
      │  liveness.tflite  → Anti-Spoof Check    │
      │  mobilefacenet.tflite → 128-dim Embed.  │
      └──────────┬──────────────────────────────┘
                 │ Cosine similarity match
      ┌──────────▼──────────┐
      │  SQLCipher (AES-256)│  ← EnrolledFaces + OfflineLogs
      └──────────┬──────────┘
                 │ on connectivity restore
      ┌──────────▼──────────┐
      │  AWS API Gateway    │  → sync → purge local cache
      └─────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React Native 0.85, TypeScript 5 |
| Navigation | @react-navigation/native-stack |
| ML Models | TFLite (RetinaFace · MiniFASNetV2 · MobileFaceNet) |
| Native Android | Kotlin · ReactContextBaseJavaModule · TFLite Android |
| Native iOS | Swift · @objc RCT module · TFLite Swift |
| Local Storage | SQLCipher (AES-256 encrypted SQLite) |
| Network | @react-native-community/netinfo |
| Sync Target | AWS API Gateway |
| ML Training | PyTorch → ONNX → TFLite INT8 |
| Testing | Jest, React Native Testing Library |
| CI/CD | GitHub Actions, GitHub Pages |

---

## 📋 Quick Start

### Prerequisites
- Node.js ≥ 22.11
- React Native CLI (`npm install -g @react-native-community/cli`)
- Android Studio / Xcode

### 1. Clone
```bash
git clone https://github.com/mohammadthoufiq007/Authface.git
cd Authface/DatalakeApp
npm install
```

### 2. Add TFLite Models
```bash
# Android
mkdir -p android/app/src/main/assets/models
cp ../ml_pipeline/tflite_models/*.tflite android/app/src/main/assets/models/

# iOS — copy files then add to Xcode target under "Copy Bundle Resources"
cp ../ml_pipeline/tflite_models/*.tflite ios/DatalakeApp/
```

### 3. Add TFLite Gradle Dependency
In `android/app/build.gradle` → `dependencies {}`:
```gradle
implementation 'org.tensorflow:tensorflow-lite:2.14.0'
```

### 4. Run
```bash
# Android
npm run android

# iOS
cd ios && pod install && cd ..
npm run ios
```

### 5. Using the App
1. **Enroll Face** — Register a user ID with 5 captured frames
2. **Authenticate** — Complete a liveness challenge (blink/smile/turn)
3. **Sync** — View pending logs and sync to AWS when online

---
=======
Secure offline facial‑recognition & liveness detection for Datalake 3.0.

## 🚀 Live Demo

**[View the live site here!](https://mohammadthoufiq007.github.io/Authface/)**

## ✨ Features

- **Offline Processing** – All face‑recognition and liveness detection run locally on the device.
- **Cross‑Platform** – React Native implementation for Android and iOS.
- **High Accuracy** – Powered by TensorFlow Lite models for real‑time performance.
- **Enterprise Security** – Designed for secure authentication in enterprise environments.
- **TypeScript Support** – Full type safety for a better development experience.

## 🛠️ Tech Stack

- **Frontend**: React Native, TypeScript
- **Mobile**: Android (Kotlin), iOS (Swift)
- **ML**: TensorFlow Lite, Python
- **Testing**: Jest, React Native Testing Library
- **CI/CD**: GitHub Actions, GitHub Pages

## 📋 Quick Start (GitHub Pages)

1. **Clone the repository**

   ```bash
   git clone https://github.com/mohammadthoufiq007/Authface.git
   cd Authface
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Add TensorFlow‑Lite models**

   - Place `.tflite` files in `ml_pipeline/tflite_models/`
   - Copy them to `DatalakeApp/android/app/src/main/assets/models/`
   - Copy them to `DatalakeApp/ios/DatalakeApp/`

4. **Start the Metro bundler**

   ```bash
   npm start
   ```

5. **Run on Android**

   ```bash
   npm run android
   ```

6. **Run on iOS**

   ```bash
   cd ios && pod install && cd ..
   npm run ios
   ```
>>>>>>> origin/main

## 📁 Project Structure

```
Authface/
<<<<<<< HEAD
├── DatalakeApp/                     # React Native application
│   ├── App.tsx                      # Navigation + DB/Sync init
│   ├── src/screens/                 # 5 app screens
│   ├── src/modules/FaceAuthModule   # JS ↔ Native bridge
│   ├── src/services/SyncService     # AWS sync + local purge
│   ├── src/db/DatabaseHelper        # SQLCipher encrypted DB
│   ├── android/.../authface/        # Kotlin native module
│   └── ios/DatalakeApp/             # Swift native module
├── ml_pipeline/                     # ML training & conversion
│   ├── MobileFaceNet/               # Training scripts
│   ├── convert_pth.py               # PyTorch → ONNX
│   ├── scripts/convert_models.py    # ONNX → TFLite INT8
│   └── BENCHMARKS.md
├── TECHNICAL_DOCUMENTATION.md      # Full integration guide
├── PROPOSAL.md
└── index.html                       # GitHub Pages portfolio
```

---

## ✅ Testing

```bash
npm test -- --runInBand    # Jest suite
npx tsc --noEmit           # TypeScript check
npm run lint               # ESLint
```

---

## 📄 Documentation

- [**TECHNICAL_DOCUMENTATION.md**](TECHNICAL_DOCUMENTATION.md) — Model architecture, integration steps, security model
- [**ml_pipeline/BENCHMARKS.md**](ml_pipeline/BENCHMARKS.md) — Performance benchmarks
- [**ml_pipeline/HACKATHON_SUBMISSION.md**](ml_pipeline/HACKATHON_SUBMISSION.md) — Submission summary

---

## 📝 Notes

- Camera permission is requested at runtime on first launch.
- All biometric processing happens locally — no face data is ever transmitted.
- In production, replace the hardcoded DB encryption key with Android Keystore / iOS Keychain.
- The `.tflite` model files are not committed (binary blobs). Run the conversion pipeline or download them separately.

---

## 📄 Licence

MIT — open source, no additional licences required.

## 👨‍💻 Author

**Mohammad Thoufiq** — [GitHub](https://github.com/mohammadthoufiq007)

*Hackathon 7.0 · Solo Submission · Built for Datalake 3.0*
=======
├── DatalakeApp/          # React Native application
│   ├── src/              # Source code
│   ├── __tests__/        # Jest tests
│   ├── __mocks__/        # Jest mocks
│   ├── android/          # Android native code
│   └── ios/              # iOS native code
├── ml_pipeline/          # ML models and utilities
│   └── tflite_models/    # TensorFlow Lite models (add here)
├── index.html            # GitHub Pages landing page
└── .github/workflows/    # CI/CD workflows
```

## ✅ Testing

- **Run the Jest test suite**

  ```bash
  npm test -- --runInBand
  ```

- **Type‑checking with TypeScript**

  ```bash
  npx tsc --noEmit
  ```

- **Linting**

  ```bash
  npm run lint
  ```

## 📝 Notes

- Ensure the TensorFlow Lite models are placed in `ml_pipeline/tflite_models/`.
- For iOS, always run `pod install` after updating native dependencies.
- The application requires camera permission at runtime.
- All biometric processing happens locally—no data is sent to external servers.

## 🤝 Contributing

Contributions are welcome! Please submit a Pull Request.

## 📄 License

This project is open source and available under the MIT License.

## 👨💻 Author

Created by **[Mohammad Thoufiq](https://github.com/mohammadthoufiq007)**  
For questions or support, open an issue on [GitHub](https://github.com/mohammadthoufiq007/Authface/issues).

---  

**Built for Datalake 3.0**
```
>>>>>>> origin/main
