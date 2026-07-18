import Foundation
import TensorFlowLite
import UIKit

/**
 * FaceAuthEngine (Swift)
 *
 * On-device TFLite face authentication pipeline exposed to React Native via
 * FaceAuthBridge.m (Obj-C extern module registration).
 *
 * Pipeline:
 *   1. Load image from local URI
 *   2. Detect face bounding box  → det_500m.tflite  (RetinaFace 500m)
 *   3. Check liveness            → liveness.tflite   (MiniFASNetV2)
 *   4. Extract face embedding    → mobilefacenet.tflite (128-dim L2 norm)
 *
 * Model files must be bundled in the Xcode target (Copy Bundle Resources).
 */
@objc(FaceAuthEngine)
class FaceAuthEngine: NSObject {

    private var detectionModel:   Interpreter?
    private var livenessModel:    Interpreter?
    private var recognitionModel: Interpreter?

    private let detInputSize     = 500
    private let livenessInputSize = 80
    private let recogInputSize   = 112
    private let embeddingSize    = 128

    // ─── React Native Methods ───────────────────────────────────────────────────

    /**
     * Load all three TFLite models from the app's main bundle.
     * Must be called once before processFrame().
     */
    @objc
    func initializeModels(_ resolve: @escaping RCTPromiseResolveBlock,
                          reject:   @escaping RCTPromiseRejectBlock) {
        do {
            if let detPath = Bundle.main.path(forResource: "det_500m", ofType: "tflite") {
                detectionModel = try Interpreter(modelPath: detPath)
                try detectionModel?.allocateTensors()
            } else {
                reject("MODEL_MISSING", "det_500m.tflite not found in bundle.", nil)
                return
            }

            if let livePath = Bundle.main.path(forResource: "liveness", ofType: "tflite") {
                livenessModel = try Interpreter(modelPath: livePath)
                try livenessModel?.allocateTensors()
            } else {
                reject("MODEL_MISSING", "liveness.tflite not found in bundle.", nil)
                return
            }

            if let recogPath = Bundle.main.path(forResource: "mobilefacenet", ofType: "tflite") {
                recognitionModel = try Interpreter(modelPath: recogPath)
                try recognitionModel?.allocateTensors()
            } else {
                reject("MODEL_MISSING", "mobilefacenet.tflite not found in bundle.", nil)
                return
            }

            resolve(true)
        } catch {
            reject("MODEL_INIT_FAILED", "TFLite init error: \(error.localizedDescription)", error as NSError)
        }
    }

    /**
     * Process a local image URI through the full pipeline:
     * detection → liveness → embedding.
     *
     * @param imagePath  Local file URI from react-native-camera.
     * resolve: { "embedding": [Double] } or nil if liveness/detection fails.
     */
    @objc
    func processFrame(_ imagePath: String,
                      resolve: @escaping RCTPromiseResolveBlock,
                      reject:  @escaping RCTPromiseRejectBlock) {
        let cleanPath = imagePath.replacingOccurrences(of: "file://", with: "")
        guard let image = UIImage(contentsOfFile: cleanPath) else {
            reject("DECODE_FAILED", "Could not load image at: \(cleanPath)", nil)
            return
        }

        // Run pipeline
        guard let faceBox   = detectFace(image: image) else { resolve(nil); return }
        guard let faceImage = cropImage(image: image, rect: faceBox) else { resolve(nil); return }
        guard checkLiveness(faceImage: faceImage) else { resolve(nil); return }

        if let embedding = extractEmbedding(faceImage: faceImage) {
            let result: [String: Any] = ["embedding": embedding.map { Double($0) }]
            resolve(result)
        } else {
            resolve(nil)
        }
    }

    // ─── Internal Pipeline Methods ──────────────────────────────────────────────

    private func detectFace(image: UIImage) -> CGRect? {
        guard let model = detectionModel else { return nil }
        let inputData = preprocessImage(image: image, size: detInputSize)
        do {
            try model.copy(inputData, toInputAt: 0)
            try model.invoke()
            // Simplified: return full image rect. In production, parse output tensor
            // for bounding-box coordinates [y1, x1, y2, x2] from RetinaFace output.
            return CGRect(x: 0, y: 0, width: image.size.width, height: image.size.height)
        } catch {
            print("[FaceAuthEngine] detectFace error: \(error)")
            return nil
        }
    }

    private func checkLiveness(faceImage: UIImage) -> Bool {
        guard let model = livenessModel else { return false }
        let inputData = preprocessImage(image: faceImage, size: livenessInputSize)
        do {
            try model.copy(inputData, toInputAt: 0)
            try model.invoke()
            let outputTensor = try model.output(at: 0)
            let scores = outputTensor.data.toArray(type: Float32.self)
            // scores[0] = spoof probability, scores[1] = live probability
            guard scores.count >= 2 else { return false }
            return scores[1] > scores[0]
        } catch {
            print("[FaceAuthEngine] checkLiveness error: \(error)")
            return false
        }
    }

    private func extractEmbedding(faceImage: UIImage) -> [Float]? {
        guard let model = recognitionModel else { return nil }
        let inputData = preprocessImage(image: faceImage, size: recogInputSize)
        do {
            try model.copy(inputData, toInputAt: 0)
            try model.invoke()
            let outputTensor = try model.output(at: 0)
            return outputTensor.data.toArray(type: Float32.self)
        } catch {
            print("[FaceAuthEngine] extractEmbedding error: \(error)")
            return nil
        }
    }

    /**
     * Resize the input image to `size × size` and convert to a flat Float32 RGB buffer
     * normalised to [-1, 1] (mean=127.5, std=128.0), matching MobileFaceNet preprocessing.
     */
    private func preprocessImage(image: UIImage, size: Int) -> Data {
        let count = size * size * 3
        var floatArray = [Float32](repeating: 0.0, count: count)

        guard let cgImage = image.cgImage,
              let context = CGContext(
                data: nil,
                width: size, height: size,
                bitsPerComponent: 8, bytesPerRow: size * 4,
                space: CGColorSpaceCreateDeviceRGB(),
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
              ) else {
            return Data(buffer: UnsafeBufferPointer(start: &floatArray, count: count))
        }

        context.draw(cgImage, in: CGRect(x: 0, y: 0, width: size, height: size))
        guard let pixelData = context.data else {
            return Data(buffer: UnsafeBufferPointer(start: &floatArray, count: count))
        }

        let pixels = pixelData.bindMemory(to: UInt8.self, capacity: size * size * 4)
        for i in 0..<(size * size) {
            let r = Float32(pixels[i * 4])     // R
            let g = Float32(pixels[i * 4 + 1]) // G
            let b = Float32(pixels[i * 4 + 2]) // B
            floatArray[i * 3]     = (r - 127.5) / 128.0
            floatArray[i * 3 + 1] = (g - 127.5) / 128.0
            floatArray[i * 3 + 2] = (b - 127.5) / 128.0
        }

        return Data(buffer: UnsafeBufferPointer(start: &floatArray, count: count))
    }

    private func cropImage(image: UIImage, rect: CGRect) -> UIImage? {
        guard let cgImage = image.cgImage?.cropping(to: rect) else { return image }
        return UIImage(cgImage: cgImage)
    }

    // ─── Required for RCT_EXPORT_MODULE ────────────────────────────────────────

    @objc static func requiresMainQueueSetup() -> Bool { return false }
}

// MARK: - Data Extension

extension Data {
    /**
     * Reinterpret the raw bytes as an array of the given numeric type.
     */
    func toArray<T>(type: T.Type) -> [T] where T: AdditiveArithmetic {
        var array = [T](repeating: T.zero, count: self.count / MemoryLayout<T>.stride)
        _ = array.withUnsafeMutableBytes { self.copyBytes(to: $0) }
        return array
    }
}

