import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import DatabaseHelper from '../db/DatabaseHelper';
import SyncService from '../services/SyncService';

const SyncStatusScreen = ({ navigation }) => {
  const [isOnline, setIsOnline] = useState(false);
  const [logs, setLogs] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState(null);

  const loadLogs = async () => {
    const unsyncedLogs = await DatabaseHelper.getUnsyncedLogs();
    setLogs(unsyncedLogs);
  };

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected && state.isInternetReachable);
    });
    loadLogs();
    return () => unsubscribe();
  }, []);

  const handleSync = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    setLastSyncResult(null);
    try {
      await SyncService.syncData();
      await loadLogs();
      setLastSyncResult({ success: true, message: 'Sync complete. Local cache purged.' });
    } catch (error) {
      setLastSyncResult({ success: false, message: 'Sync failed. Will retry automatically.' });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sync & Purge</Text>
      </View>

      {/* Network Status Card */}
      <View style={[styles.card, isOnline ? styles.cardOnline : styles.cardOffline]}>
        <View style={styles.cardRow}>
          <View style={[styles.statusDot, { backgroundColor: isOnline ? '#00e676' : '#ff5252' }]} />
          <Text style={styles.cardTitle}>{isOnline ? 'Connected' : 'Offline'}</Text>
        </View>
        <Text style={styles.cardSubtitle}>
          {isOnline
            ? 'Network available – you can sync now'
            : 'No network – logs stored locally until connectivity returns'}
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{logs.length}</Text>
          <Text style={styles.statLabel}>Pending Logs</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>AES-256</Text>
          <Text style={styles.statLabel}>Encryption</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>AWS</Text>
          <Text style={styles.statLabel}>Sync Target</Text>
        </View>
      </View>

      {/* Sync Result */}
      {lastSyncResult && (
        <View style={[
          styles.resultBanner,
          lastSyncResult.success ? styles.resultSuccess : styles.resultError,
        ]}>
          <Text style={styles.resultText}>
            {lastSyncResult.success ? '✓ ' : '✗ '}{lastSyncResult.message}
          </Text>
        </View>
      )}

      {/* Sync Button */}
      <TouchableOpacity
        style={[
          styles.syncButton,
          (!isOnline || isSyncing || logs.length === 0) && styles.syncButtonDisabled,
        ]}
        onPress={handleSync}
        disabled={!isOnline || isSyncing || logs.length === 0}
      >
        {isSyncing ? (
          <ActivityIndicator color="#0a0a1a" />
        ) : (
          <Text style={styles.syncButtonText}>
            {logs.length === 0 ? 'No Pending Logs' : `Sync ${logs.length} Log${logs.length !== 1 ? 's' : ''} → AWS`}
          </Text>
        )}
      </TouchableOpacity>

      {/* Log List */}
      {logs.length > 0 && (
        <View style={styles.logsContainer}>
          <Text style={styles.logsTitle}>Pending Log Entries</Text>
          {logs.slice(0, 10).map((log, index) => (
            <View key={log.id || index} style={styles.logItem}>
              <View>
                <Text style={styles.logUserId}>{log.userId || 'Unknown'}</Text>
                <Text style={styles.logTimestamp}>{log.timestamp || 'No timestamp'}</Text>
              </View>
              <View style={styles.logBadge}>
                <Text style={styles.logBadgeText}>Pending</Text>
              </View>
            </View>
          ))}
          {logs.length > 10 && (
            <Text style={styles.moreText}>...and {logs.length - 10} more entries</Text>
          )}
        </View>
      )}

      {/* Info Section */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>🔒 Security Model</Text>
        <Text style={styles.infoText}>
          All authentication logs are stored locally in an AES-256 encrypted SQLite database (SQLCipher). 
          Only metadata (userId, timestamp) is synced — face embeddings are never transmitted. 
          After a successful sync, all local records are permanently purged.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  content: { padding: 24, gap: 16, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  backBtn: { padding: 8, marginRight: 8 },
  backText: { color: '#00b4d8', fontSize: 14 },
  headerTitle: { color: '#e0e0e0', fontSize: 18, fontWeight: '700' },
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1,
  },
  cardOnline: { backgroundColor: '#0a1a0a', borderColor: '#00e676' },
  cardOffline: { backgroundColor: '#1a0a0a', borderColor: '#ff5252' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  cardTitle: { color: '#e0e0e0', fontSize: 16, fontWeight: '700' },
  cardSubtitle: { color: '#666', fontSize: 12, lineHeight: 17 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statBox: {
    flex: 1,
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { color: '#00b4d8', fontSize: 18, fontWeight: '800' },
  statLabel: { color: '#555', fontSize: 10, textAlign: 'center' },
  resultBanner: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
  },
  resultSuccess: { backgroundColor: '#0a1a0a', borderColor: '#00e676' },
  resultError: { backgroundColor: '#1a0a0a', borderColor: '#ff5252' },
  resultText: { color: '#e0e0e0', fontSize: 13, textAlign: 'center' },
  syncButton: {
    backgroundColor: '#00b4d8',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  syncButtonDisabled: { opacity: 0.35 },
  syncButtonText: { color: '#0a0a1a', fontSize: 16, fontWeight: '700' },
  logsContainer: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  logsTitle: { color: '#666', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  logItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#111',
    paddingBottom: 10,
  },
  logUserId: { color: '#e0e0e0', fontSize: 13, fontWeight: '600' },
  logTimestamp: { color: '#555', fontSize: 11, marginTop: 2 },
  logBadge: {
    backgroundColor: '#1a2a0a',
    borderWidth: 1,
    borderColor: '#ffa726',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  logBadgeText: { color: '#ffa726', fontSize: 10, fontWeight: '600' },
  moreText: { color: '#555', fontSize: 12, textAlign: 'center', fontStyle: 'italic' },
  infoBox: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  infoTitle: { color: '#aaa', fontSize: 13, fontWeight: '700' },
  infoText: { color: '#555', fontSize: 12, lineHeight: 18 },
});

export default SyncStatusScreen;
