import { NativeModules } from 'react-native';
import DatabaseHelper from '../db/DatabaseHelper';

const { FaceAuthEngine } = NativeModules;

/** Cosine similarity threshold for a positive face match. */
const SIMILARITY_THRESHOLD = 0.60;

/**
 * FaceAuthModule – JS interface to the native TFLite Face Authentication Engine.
 *
 * Native side (Android/iOS) exposes:
 *   - initializeModels(): Promise<boolean>
 *   - processFrame(imagePath: string): Promise<{ embedding: number[] } | null>
 */
class FaceAuthModule {

  /**
   * Initializes the on-device TFLite models (detection, liveness, recognition).
   * @returns {Promise<boolean>} true if all three models loaded successfully.
   */
  static async initializeModels() {
    try {
      if (!FaceAuthEngine) {
        // In development / Jest, the native module may not be linked.
        console.warn('[FaceAuthModule] FaceAuthEngine native module not linked – running in stub mode.');
        return false;
      }
      const result = await FaceAuthEngine.initializeModels();
      console.log('[FaceAuthModule] Models initialized:', result);
      return result;
    } catch (error) {
      console.error('[FaceAuthModule] initializeModels error:', error);
      return false;
    }
  }

  /**
   * Captures a frame, checks liveness via MiniFASNetV2, and extracts a 128-dim
   * face embedding via MobileFaceNet – all on-device with TFLite.
   *
   * @param {string} imagePath – Local file URI from react-native-camera
   * @returns {Promise<{isLive: boolean, embedding: number[]|null}>}
   */
  static async processFrame(imagePath) {
    try {
      if (!FaceAuthEngine) {
        console.warn('[FaceAuthModule] Native module not available. Returning stub.');
        return { isLive: false, embedding: null };
      }
      const result = await FaceAuthEngine.processFrame(imagePath);
      if (result && result.embedding) {
        return { isLive: true, embedding: result.embedding };
      }
      return { isLive: false, embedding: null };
    } catch (error) {
      console.error('[FaceAuthModule] processFrame error:', error);
      return { isLive: false, embedding: null };
    }
  }

  /**
   * Computes cosine similarity between two L2-normalised face embeddings.
   *
   * @param {number[]} a – Query embedding
   * @param {number[]} b – Reference embedding from DB
   * @returns {number} Similarity score in [−1, 1]; values ≥ SIMILARITY_THRESHOLD indicate a match.
   */
  static compareEmbeddings(a, b) {
    if (!a || !b || a.length !== b.length) return 0;

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dot   += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Enroll a user by storing their average face embedding in the local DB.
   *
   * @param {string}   userId    – Unique identifier for the user.
   * @param {number[]} embedding – 128-dim averaged embedding from multiple captures.
   * @returns {Promise<boolean>}
   */
  static async enrollFace(userId, embedding) {
    try {
      await DatabaseHelper.enrollUser(userId, embedding);
      console.log(`[FaceAuthModule] Enrolled user: ${userId}`);
      return true;
    } catch (error) {
      console.error('[FaceAuthModule] enrollFace error:', error);
      return false;
    }
  }

  /**
   * Match a live embedding against all enrolled users in the local DB.
   *
   * @param {number[]} queryEmbedding – Live embedding from processFrame.
   * @returns {Promise<{userId: string, score: number}|null>} Best match or null if below threshold.
   */
  static async lookupFace(queryEmbedding) {
    try {
      const enrolledUsers = await DatabaseHelper.getAllEnrolledUsers();
      let bestMatch = null;
      let bestScore = SIMILARITY_THRESHOLD; // must exceed threshold to count

      for (const user of enrolledUsers) {
        const storedEmbedding = JSON.parse(user.embedding);
        const score = FaceAuthModule.compareEmbeddings(queryEmbedding, storedEmbedding);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = user;
        }
      }

      if (bestMatch) {
        return { userId: bestMatch.userId, score: bestScore };
      }
      return null;
    } catch (error) {
      console.error('[FaceAuthModule] lookupFace error:', error);
      return null;
    }
  }
}

export default FaceAuthModule;
export { SIMILARITY_THRESHOLD };

