import SQLite from 'react-native-sqlcipher-storage';

SQLite.DEBUG(false);
SQLite.enablePromise(true);

const DB_NAME = 'authface_secure.db';
/**
 * In production, retrieve this key from Android Keystore / iOS Keychain.
 * Never hard-code in a shipping app.
 */
const ENCRYPTION_KEY = 'authface_aes256_key_replace_in_prod';

let db;

class DatabaseHelper {
  /**
   * Opens the encrypted SQLite database and creates tables if they don't exist.
   * Called once at app startup (App.tsx).
   */
  static async initDB() {
    try {
      db = await SQLite.openDatabase({
        name: DB_NAME,
        key: ENCRYPTION_KEY,
        location: 'default',
      });

      // Auth event log table
      await db.executeSql(`
        CREATE TABLE IF NOT EXISTS OfflineLogs (
          id        INTEGER PRIMARY KEY AUTOINCREMENT,
          userId    TEXT    NOT NULL,
          embedding TEXT    NOT NULL,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          synced    INTEGER  DEFAULT 0
        );
      `);

      // Enrolled face embeddings table
      await db.executeSql(`
        CREATE TABLE IF NOT EXISTS EnrolledFaces (
          id        INTEGER PRIMARY KEY AUTOINCREMENT,
          userId    TEXT    NOT NULL UNIQUE,
          embedding TEXT    NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      console.log('[DB] Encrypted database initialized (OfflineLogs + EnrolledFaces).');
      return true;
    } catch (error) {
      console.error('[DB] initDB error:', error);
      return false;
    }
  }

  // ─── Enrollment ──────────────────────────────────────────────────────────────

  /**
   * Store (or update) a user's averaged face embedding.
   * @param {string}   userId
   * @param {number[]} embeddingArray – 128-dim float array
   */
  static async enrollUser(userId, embeddingArray) {
    if (!db) return false;
    try {
      const embStr = JSON.stringify(embeddingArray);
      // UPSERT: update if the userId already exists
      await db.executeSql(
        `INSERT INTO EnrolledFaces (userId, embedding) VALUES (?, ?)
         ON CONFLICT(userId) DO UPDATE SET embedding = excluded.embedding, createdAt = CURRENT_TIMESTAMP`,
        [userId, embStr]
      );
      return true;
    } catch (error) {
      console.error('[DB] enrollUser error:', error);
      return false;
    }
  }

  /**
   * Retrieve all enrolled users for 1:N face matching.
   * @returns {Promise<Array<{userId: string, embedding: string}>>}
   */
  static async getAllEnrolledUsers() {
    if (!db) return [];
    try {
      const [results] = await db.executeSql('SELECT userId, embedding FROM EnrolledFaces');
      const users = [];
      for (let i = 0; i < results.rows.length; i++) {
        users.push(results.rows.item(i));
      }
      return users;
    } catch (error) {
      console.error('[DB] getAllEnrolledUsers error:', error);
      return [];
    }
  }

  // ─── Auth Logging ─────────────────────────────────────────────────────────────

  /**
   * Log a successful authentication event.
   * Note: only metadata is stored; raw face images are never persisted.
   * @param {string}   userId
   * @param {number[]} embeddingArray – stored for optional audit trail
   */
  static async logAuthentication(userId, embeddingArray) {
    if (!db) return false;
    try {
      const embStr = JSON.stringify(embeddingArray);
      await db.executeSql(
        'INSERT INTO OfflineLogs (userId, embedding) VALUES (?, ?)',
        [userId, embStr]
      );
      return true;
    } catch (error) {
      console.error('[DB] logAuthentication error:', error);
      return false;
    }
  }

  /**
   * Fetch all records that have not yet been synced to AWS.
   * @returns {Promise<Array>}
   */
  static async getUnsyncedLogs() {
    if (!db) return [];
    try {
      const [results] = await db.executeSql(
        'SELECT * FROM OfflineLogs WHERE synced = 0 ORDER BY timestamp ASC'
      );
      const logs = [];
      for (let i = 0; i < results.rows.length; i++) {
        logs.push(results.rows.item(i));
      }
      return logs;
    } catch (error) {
      console.error('[DB] getUnsyncedLogs error:', error);
      return [];
    }
  }

  /**
   * Mark specific log IDs as synced after a successful AWS push.
   * @param {number[]} logIds
   */
  static async markLogsAsSynced(logIds) {
    if (!db || logIds.length === 0) return;
    try {
      const placeholders = logIds.map(() => '?').join(',');
      await db.executeSql(
        `UPDATE OfflineLogs SET synced = 1 WHERE id IN (${placeholders})`,
        logIds
      );
    } catch (error) {
      console.error('[DB] markLogsAsSynced error:', error);
    }
  }

  /**
   * Permanently delete all synced log records from local storage.
   * Called after a successful sync to AWS.
   */
  static async purgeSyncedLogs() {
    if (!db) return;
    try {
      await db.executeSql('DELETE FROM OfflineLogs WHERE synced = 1');
      console.log('[DB] Purged synced logs from local storage.');
    } catch (error) {
      console.error('[DB] purgeSyncedLogs error:', error);
    }
  }
}

export default DatabaseHelper;

