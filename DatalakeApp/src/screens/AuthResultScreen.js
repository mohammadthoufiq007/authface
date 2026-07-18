import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import DatabaseHelper from '../db/DatabaseHelper';

const AuthResultScreen = ({ navigation, route }) => {
  const { success, userId, confidence, timestamp } = route.params || {};
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 8 }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    // Log the auth event to local DB
    if (success && userId) {
      DatabaseHelper.logAuthentication(userId, []);
    }
  }, []);

  const confidencePct = confidence ? Math.round(confidence * 100) : 0;
  const ts = timestamp ? new Date(timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.card,
          success ? styles.successCard : styles.failCard,
          { transform: [{ scale: scaleAnim }], opacity: opacityAnim },
        ]}
      >
        {/* Result Icon */}
        <Text style={styles.resultIcon}>{success ? '✅' : '❌'}</Text>

        <Text style={styles.resultTitle}>
          {success ? 'Authentication Successful' : 'Authentication Failed'}
        </Text>

        {success && userId && (
          <View style={styles.userChip}>
            <Text style={styles.userChipText}>👤 {userId}</Text>
          </View>
        )}

        {/* Details */}
        <View style={styles.detailsContainer}>
          {success && confidence !== undefined && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Confidence Score</Text>
              <View style={styles.confidenceBarBg}>
                <View style={[styles.confidenceBarFill, { width: `${confidencePct}%` }]} />
              </View>
              <Text style={styles.detailValue}>{confidencePct}%</Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Liveness</Text>
            <Text style={[styles.detailValue, { color: '#00e676' }]}>
              {success ? '✓ Verified' : '✗ Failed'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Processing</Text>
            <Text style={[styles.detailValue, { color: '#00b4d8' }]}>On-Device (Offline)</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Timestamp</Text>
            <Text style={styles.detailValue}>{ts}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Log Status</Text>
            <Text style={[styles.detailValue, { color: '#ffa726' }]}>
              Saved · Pending Sync
            </Text>
          </View>
        </View>

        {!success && (
          <View style={styles.failReasonBox}>
            <Text style={styles.failReasonText}>
              Possible reasons: face not detected, liveness check failed, or no matching enrollment found.
              Ensure good lighting and look directly at the camera.
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.primaryBtn]}
          onPress={() => navigation.navigate('Liveness')}
        >
          <Text style={styles.primaryBtnText}>Try Again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.ghostBtn]}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.ghostBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
    padding: 24,
    justifyContent: 'center',
  },
  card: {
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
  },
  successCard: {
    backgroundColor: '#0d1117',
    borderColor: '#00e676',
  },
  failCard: {
    backgroundColor: '#0d1117',
    borderColor: '#ff5252',
  },
  resultIcon: { fontSize: 56 },
  resultTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#e0e0e0',
    textAlign: 'center',
  },
  userChip: {
    backgroundColor: '#0a2a3a',
    borderWidth: 1,
    borderColor: '#00b4d8',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  userChipText: { color: '#00b4d8', fontSize: 14, fontWeight: '600' },
  detailsContainer: { width: '100%', gap: 12, marginTop: 8 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
    paddingBottom: 10,
  },
  detailLabel: { color: '#666', fontSize: 13 },
  detailValue: { color: '#aaa', fontSize: 13, fontWeight: '600' },
  confidenceBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: '#1a2744',
    borderRadius: 3,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  confidenceBarFill: {
    height: '100%',
    backgroundColor: '#00e676',
    borderRadius: 3,
  },
  failReasonBox: {
    backgroundColor: '#1a0a0a',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#3a1a1a',
  },
  failReasonText: { color: '#666', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  actions: { gap: 12, marginTop: 24 },
  actionBtn: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtn: { backgroundColor: '#00b4d8' },
  primaryBtnText: { color: '#0a0a1a', fontSize: 16, fontWeight: '700' },
  ghostBtn: { borderWidth: 1, borderColor: '#1a2744' },
  ghostBtnText: { color: '#aaa', fontSize: 16 },
});

export default AuthResultScreen;
