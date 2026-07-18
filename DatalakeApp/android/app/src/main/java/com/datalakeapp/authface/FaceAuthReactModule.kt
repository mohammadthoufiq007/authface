package com.datalakeapp.authface

import android.content.res.AssetFileDescriptor
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.facebook.react.bridge.*
import org.tensorflow.lite.Interpreter
import java.io.FileInputStream
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.MappedByteBuffer
import java.nio.channels.FileChannel

/**
 * FaceAuthReactModule
 *
 * React Native bridge module that exposes TFLite-powered face authentication
 * to JavaScript. Wraps FaceAuthEngine and provides two @ReactMethod endpoints:
 *
 *   - initializeModels()  → Promise<Boolean>
 *   - processFrame(path)  → Promise<Map> with { embedding: ReadableArray }
 *
 * TFLite model files expected in android/app/src/main/assets/models/:
 *   • det_500m.tflite        (RetinaFace face detector, ~0.9 MB)
 *   • liveness.tflite        (MiniFASNetV2 anti-spoof, ~100 KB)
 *   • mobilefacenet.tflite   (MobileFaceNet recognition, ~1.5 MB)
 */
@com.facebook.react.bridge.ReactModule(name = FaceAuthReactModule.NAME)
class FaceAuthReactModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val NAME = "FaceAuthEngine"

        private const val MODEL_DETECTION    = "models/det_500m.tflite"
        private const val MODEL_LIVENESS     = "models/liveness.tflite"
        private const val MODEL_RECOGNITION  = "models/mobilefacenet.tflite"

        private const val FACE_DET_SIZE = 500
        private const val LIVENESS_SIZE = 80
        private const val RECOG_SIZE    = 112
        private const val EMBED_SIZE    = 128
    }

    override fun getName(): String = NAME

    private var engine: FaceAuthEngine? = null

    // ─── React Methods ─────────────────────────────────────────────────────────

    /**
     * Load all three TFLite models from the assets bundle.
     * Must be called once before any processFrame() call.
     */
    @ReactMethod
    fun initializeModels(promise: Promise) {
        try {
            val detModel  = loadModelFile(MODEL_DETECTION)
            val livModel  = loadModelFile(MODEL_LIVENESS)
            val recModel  = loadModelFile(MODEL_RECOGNITION)

            engine = FaceAuthEngine(
                detectionModel  = Interpreter(detModel),
                livenessModel   = Interpreter(livModel),
                recognitionModel = Interpreter(recModel)
            )
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("MODEL_INIT_FAILED", "Failed to load TFLite models: ${e.message}", e)
        }
    }

    /**
     * Process a camera frame URI, run liveness check and extract a face embedding.
     *
     * @param imagePath  Local file URI (e.g. file:///data/user/0/.../Camera/img.jpg)
     * @param promise    Resolves with WritableMap { embedding: [Float] } or rejects.
     */
    @ReactMethod
    fun processFrame(imagePath: String, promise: Promise) {
        val eng = engine
        if (eng == null) {
            promise.reject("ENGINE_NOT_INIT", "Call initializeModels() first.")
            return
        }

        try {
            val cleanPath = imagePath.removePrefix("file://")
            val bitmap    = BitmapFactory.decodeFile(cleanPath)
                ?: return promise.reject("DECODE_FAILED", "Could not decode image at: $cleanPath")

            val embedding = eng.processFrame(bitmap)

            if (embedding != null) {
                val result     = Arguments.createMap()
                val embArray   = Arguments.createArray()
                embedding.forEach { embArray.pushDouble(it.toDouble()) }
                result.putArray("embedding", embArray)
                promise.resolve(result)
            } else {
                // Liveness failed or no face detected
                promise.resolve(null)
            }
        } catch (e: Exception) {
            promise.reject("PROCESS_FAILED", "Frame processing error: ${e.message}", e)
        }
    }

    // ─── Private Helpers ───────────────────────────────────────────────────────

    /**
     * Memory-map a TFLite model from the assets directory for zero-copy loading.
     */
    private fun loadModelFile(assetPath: String): MappedByteBuffer {
        val afd: AssetFileDescriptor = reactApplicationContext.assets.openFd(assetPath)
        val inputStream = FileInputStream(afd.fileDescriptor)
        val fileChannel = inputStream.channel
        return fileChannel.map(FileChannel.MapMode.READ_ONLY, afd.startOffset, afd.declaredLength)
    }
}
