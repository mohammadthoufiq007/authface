import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { RNCamera } from 'react-native-camera';
import FaceAuthModule from '../modules/FaceAuthModule';
import DatabaseHelper from '../db/DatabaseHelper';

const TOTAL_CAPTURES = 5;

const EnrollmentScreen = ({ navigation }) => {
  const cameraRef = useRef(null);
  const [userId, setUserId] = useState('');
  const [phase, setPhase] = useState('input'); // 'input' | 'capture' | 'processing' | 'done'
  const [captureCount, setCaptureCount] = useState(0);
  const [embeddings, setEmbeddings] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    FaceAuthModule.initializeModels();
  }, []);

  const startCapture = () => {
    if (!userId.trim()) {
      Alert.alert('Required', 'Please enter a User ID before enrolling.');
      return;
    }
    setPhase('capture');
    setFeedback('Position your face clearly in the frame');
    setCaptureCount(0);
    setEmbeddings([]);
  };

  const captureFrame = async () => {
    if (!cameraRef.current || isProcessing) return;
    setIsProcessing(true);
    setFeedback('Capturing frame...');

    try {
      const options = { quality: 0.5, base64: true, width: 500 };
      const data = await cameraRef.current.takePictureAsync(options);
      const result = await FaceAuthModule.processFrame(data.uri);

      if (result.isLive && result.embedding) {
        const newEmbeddings = [...embeddings, result.embedding];
        const newCount = captureCount + 1;
        setEmbeddings(newEmbeddings);
        setCaptureCount(newCount);
        setFeedback(`Captured ${newCount}/${TOTAL_CAPTURES} – stay still...`);

        if (newCount >= TOTAL_CAPTURES) {
          await finalizeEnrollment(newEmbeddings);
        }
      } else {
        setFeedback('No live face detected. Try again.');
      }
    } catch (error) {
      setFeedback('Error during capture. Try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const finalizeEnrollment = async (capturedEmbeddings) => {
    setPhase('processing');
    setFeedback('Averaging embeddings and enrolling...');

    // Compute average embedding
    const dim = capturedEmbeddings[0].length;
    const avgEmbedding = Array(dim).fill(0);
    capturedEmbeddings.forEach(emb => {
      emb.forEach((v, i) => { avgEmbedding[i] += v; });
    });
    avgEmbedding.forEach((_, i) => { avgEmbedding[i] /= capturedEmbeddings.length; });

    // Store in encrypted DB
    await DatabaseHelper.enrollUser(userId.trim(), avgEmbedding);
    setPhase('done');
    setFeedback('');
  };

  const renderProgress = () => (
    <View style={styles.progressContainer}>
      {Array.from({ length: TOTAL_CAPTURES }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.progressDot,
            i < captureCount ? styles.progressDotFilled : styles.progressDotEmpty,
          ]}
        />
      ))}
    </View>
  );

  if (phase === 'input') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Enroll New User</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Employee / User ID</Text>
          <TextInput
            style={styles.textInput}
            value={userId}
            onChangeText={setUserId}
            placeholder="e.g. EMP-001 or john.doe"
            placeholderTextColor="#555"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={styles.inputHint}>
            This ID will be associated with the enrolled face embedding stored locally.
          </Text>

          <TouchableOpacity
            style={[styles.ctaButton, !userId.trim() && styles.ctaDisabled]}
            onPress={startCapture}
            disabled={!userId.trim()}
          >
            <Text style={styles.ctaText}>Start Face Capture</Text>
          </TouchableOpacity>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>How enrollment works</Text>
            <Text style={styles.infoItem}>• {TOTAL_CAPTURES} frames captured for robustness</Text>
            <Text style={styles.infoItem}>• Embeddings are averaged for accuracy</Text>
            <Text style={styles.infoItem}>• Stored locally in AES-256 encrypted DB</Text>
            <Text style={styles.infoItem}>• No face image is ever stored, only math vectors</Text>
          </View>
        </View>
      </View>
    );
  }

  if (phase === 'done') {
    return (
      <View style={styles.container}>
        <View style={styles.successContainer}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>Enrollment Complete</Text>
          <Text style={styles.successSubtitle}>
            <Text style={{ color: '#00b4d8' }}>{userId}</Text> has been enrolled.
          </Text>
          <Text style={styles.successDetail}>
            {TOTAL_CAPTURES} frames captured and averaged into a 128-dim embedding.{'\n'}
            Stored securely in the on-device encrypted database.
          </Text>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.ctaText}>Back to Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.ctaButton, styles.outlineButton]}
            onPress={() => {
              setPhase('input');
              setUserId('');
              setCaptureCount(0);
              setEmbeddings([]);
            }}
          >
            <Text style={styles.outlineText}>Enroll Another User</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Capture / processing phase
  return (
    <View style={styles.container}>
      <RNCamera
        ref={cameraRef}
        style={styles.camera}
        type={RNCamera.Constants.Type.front}
        captureAudio={false}
      />

      <View style={styles.overlay}>
        {/* Face guide oval */}
        <View style={styles.faceGuide} />

        <View style={styles.captureOverlay}>
          <Text style={styles.captureTitle}>
            {phase === 'processing' ? 'Processing...' : `Enrolling: ${userId}`}
          </Text>

          {renderProgress()}

          <Text style={styles.captureFeedback}>{feedback}</Text>

          {phase === 'capture' && !isProcessing && (
            <TouchableOpacity style={styles.captureButton} onPress={captureFrame}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
          )}

          {(isProcessing || phase === 'processing') && (
            <ActivityIndicator size="large" color="#00b4d8" style={{ marginTop: 16 }} />
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
  },
  backBtn: { padding: 8, marginRight: 8 },
  backText: { color: '#00b4d8', fontSize: 14 },
  headerTitle: { color: '#e0e0e0', fontSize: 18, fontWeight: '700' },
  inputContainer: { padding: 24, gap: 16 },
  inputLabel: { color: '#aaa', fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },
  textInput: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
    borderRadius: 12,
    padding: 16,
    color: '#e0e0e0',
    fontSize: 16,
  },
  inputHint: { color: '#555', fontSize: 12, lineHeight: 16 },
  ctaButton: {
    backgroundColor: '#00b4d8',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: '#0a0a1a', fontSize: 16, fontWeight: '700' },
  outlineButton: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#00b4d8' },
  outlineText: { color: '#00b4d8', fontSize: 16, fontWeight: '700' },
  infoBox: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1a2744',
    borderRadius: 12,
    padding: 16,
    gap: 6,
    marginTop: 8,
  },
  infoTitle: { color: '#666', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  infoItem: { color: '#555', fontSize: 12, lineHeight: 18 },
  camera: { flex: 1 },
  overlay: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'space-between' },
  faceGuide: {
    width: 220,
    height: 280,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: '#00b4d8',
    borderStyle: 'dashed',
    marginTop: 80,
    opacity: 0.7,
  },
  captureOverlay: {
    width: '100%',
    backgroundColor: 'rgba(10,10,26,0.9)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  captureTitle: { color: '#e0e0e0', fontSize: 16, fontWeight: '700' },
  progressContainer: { flexDirection: 'row', gap: 8 },
  progressDot: { width: 14, height: 14, borderRadius: 7 },
  progressDotFilled: { backgroundColor: '#00b4d8' },
  progressDotEmpty: { backgroundColor: '#1a2744' },
  captureFeedback: { color: '#aaa', fontSize: 13, textAlign: 'center' },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: '#00b4d8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  captureButtonInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#00b4d8' },
  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  successIcon: { fontSize: 72 },
  successTitle: { color: '#e0e0e0', fontSize: 24, fontWeight: '800' },
  successSubtitle: { color: '#aaa', fontSize: 16, textAlign: 'center' },
  successDetail: { color: '#555', fontSize: 13, textAlign: 'center', lineHeight: 20 },
});

export default EnrollmentScreen;
