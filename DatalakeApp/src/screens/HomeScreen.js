import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Animated,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import DatabaseHelper from '../db/DatabaseHelper';

const HomeScreen = ({ navigation }) => {
  const [isOnline, setIsOnline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    // Monitor network state
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected && state.isInternetReachable);
    });

    // Fetch pending unsynced log count
    const fetchPending = async () => {
      const logs = await DatabaseHelper.getUnsyncedLogs();
      setPendingCount(logs.length);
    };
    fetchPending();

    // Pulse animation for the status dot
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.4, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    return () => unsubscribe();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a1a" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>AUTHFACE</Text>
        <Text style={styles.subtitle}>Datalake 3.0 · Secure Biometric Auth</Text>

        {/* Network Status */}
        <View style={styles.statusRow}>
          <Animated.View
            style={[
              styles.statusDot,
              { backgroundColor: isOnline ? '#00e676' : '#ff5252' },
              { transform: [{ scale: isOnline ? pulseAnim : 1 }] },
            ]}
          />
          <Text style={styles.statusText}>
            {isOnline ? 'Online – Sync available' : 'Offline Mode – Fully Operational'}
          </Text>
        </View>
      </View>

      {/* Hero Icon */}
      <View style={styles.heroContainer}>
        <View style={styles.faceRing}>
          <View style={styles.faceRingInner}>
            <Text style={styles.faceIcon}>👤</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>Field Personnel Auth</Text>
        <Text style={styles.heroDesc}>
          100% offline · TensorFlow Lite · AES-256 encrypted
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={() => navigation.navigate('Liveness')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonIcon}>🔐</Text>
          <View>
            <Text style={styles.buttonLabel}>Authenticate</Text>
            <Text style={styles.buttonHint}>Verify your identity</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={() => navigation.navigate('Enrollment')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonIcon}>➕</Text>
          <View>
            <Text style={[styles.buttonLabel, styles.secondaryLabel]}>Enroll Face</Text>
            <Text style={[styles.buttonHint, styles.secondaryHint]}>Register new user</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.tertiaryButton]}
          onPress={() => navigation.navigate('SyncStatus')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonIcon}>☁️</Text>
          <View>
            <Text style={[styles.buttonLabel, styles.secondaryLabel]}>Sync & Purge</Text>
            <Text style={[styles.buttonHint, styles.secondaryHint]}>
              {pendingCount > 0 ? `${pendingCount} logs pending` : 'No pending logs'}
            </Text>
          </View>
          {pendingCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{pendingCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          All biometric processing happens on-device. No data is sent without explicit sync.
        </Text>
        <Text style={styles.footerVersion}>v1.0.0 · Hackathon 7.0 Submission</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  header: {
    paddingTop: 20,
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
  },
  logo: {
    fontSize: 28,
    fontWeight: '900',
    color: '#00b4d8',
    letterSpacing: 6,
  },
  subtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    letterSpacing: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    color: '#aaa',
  },
  heroContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  faceRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#00b4d8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  faceRingInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceIcon: {
    fontSize: 44,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#e0e0e0',
    marginBottom: 6,
  },
  heroDesc: {
    fontSize: 12,
    color: '#555',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 18,
  },
  buttonContainer: {
    paddingHorizontal: 24,
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    gap: 14,
    position: 'relative',
  },
  primaryButton: {
    backgroundColor: '#00b4d8',
  },
  secondaryButton: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
  },
  tertiaryButton: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
  },
  buttonIcon: {
    fontSize: 24,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0a0a1a',
  },
  buttonHint: {
    fontSize: 11,
    color: '#0a0a1a',
    opacity: 0.7,
    marginTop: 2,
  },
  secondaryLabel: {
    color: '#e0e0e0',
  },
  secondaryHint: {
    color: '#888',
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 16,
    backgroundColor: '#ff5252',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 10,
    color: '#444',
    textAlign: 'center',
    lineHeight: 14,
  },
  footerVersion: {
    fontSize: 10,
    color: '#2a2a3a',
    marginTop: 4,
  },
});

export default HomeScreen;
