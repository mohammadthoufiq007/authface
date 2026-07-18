import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { RNCamera } from 'react-native-camera';
import FaceAuthModule from '../modules/FaceAuthModule';
import DatabaseHelper from '../db/DatabaseHelper';

const ACTIONS = [
  'Blink your eyes slowly',
  'Give a natural smile',
  'Turn head slightly left',
  'Turn head slightly right',
  'Raise your eyebrows briefly',
];

const SIMILARITY_THRESHOLD = 0.60;

const LivenessScreen = ({ navigation }) => {
  const cameraRef = useRef(null);
  const [currentAction, setCurrentAction] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState('Position your face in the oval');
  const [modelsReady, setModelsReady] = useState(false);

  useEffect(() => {
    const randomAction = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
    setCurrentAction(randomAction);

    FaceAuthModule.initializeModels().then(success => {
      if (success) {
        setModelsReady(true);
      } else {
        setFeedback('Failed to load AI models. Contact admin.');
      }
    });
  }, []);

  const captureAndVerify = async () => {
    if (!cameraRef.current || isProcessing || !modelsReady) return;

    setIsProcessing(true);
    setFeedback('Verifying liveness...');

    try {
      const options = { quality: 0.6, base64: false, width: 500 };
      const data = await cameraRef.current.takePictureAsync(options);

      const result = await FaceAuthModule.processFrame(data.uri);

      if (!result.isLive || !result.embedding) {
        setFeedback('Liveness check failed. Please try again.');
        setTimeout(() => {
          setIsProcessing(false);
          setFeedback('Position your face in the oval');
        }, 2500);
        return;
      }

      setFeedback('Liveness verified! Matching identity...');

      // Match against enrolled users
      const enrolledUsers = await DatabaseHelper.getAllEnrolledUsers();
      let bestMatch = null;
      let bestScore = 0;

      for (const user of enrolledUsers) {
        const storedEmbedding = JSON.parse(user.embedding);
        const score = FaceAuthModule.compareEmbeddings(result.embedding, storedEmbedding);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = user;
        }
      }

      if (bestMatch && bestScore >= SIMILARITY_THRESHOLD) {
        // Log authentication event
        await DatabaseHelper.logAuthentication(bestMatch.userId, result.embedding);

        navigation.replace('AuthResult', {
          success: true,
          userId: bestMatch.userId,
          confidence: bestScore,
          timestamp: new Date().toISOString(),
        });
      } else {
        navigation.replace('AuthResult', {
          success: false,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      setFeedback('Error during capture. Try again.');
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <RNCamera
        ref={cameraRef}
        style={styles.camera}
        type={RNCamera.Constants.Type.front}
        captureAudio={false}
      />

      {/* Face guide overlay */}
      <View style={styles.guideContainer}>
        <View style={styles.faceOval} />
        <View style={styles.cornerTL} />
        <View style={styles.cornerTR} />
        <View style={styles.cornerBL} />
        <View style={styles.cornerBR} />
      </View>

      {/* Top prompt */}
      <View style={styles.topBanner}>
        <Text style={styles.livenessLabel}>🧠 Liveness Check</Text>
        <Text style={styles.actionPrompt}>{currentAction}</Text>
      </View>

      {/* Bottom panel */}
      <View style={styles.bottomPanel}>
        <View style={styles.feedbackRow}>
          {isProcessing ? (
            <ActivityIndicator size="small" color="#00b4d8" />
          ) : (
            <Text style={styles.statusDot}>●</Text>
          )}
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>

        <TouchableOpacity
          style={[styles.captureButton, (isProcessing || !modelsReady) && styles.captureDisabled]}
          onPress={captureAndVerify}
          disabled={isProcessing || !modelsReady}
          id="capture-button"
        >
          <View style={styles.captureOuter}>
            <View style={styles.captureInner} />
          </View>
        </TouchableOpacity>

        <Text style={styles.tapHint}>
          {modelsReady ? 'Tap the button after completing the action above' : 'Loading models...'}
        </Text>

        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  guideContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceOval: {
    width: 220,
    height: 290,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: '#00b4d8',
    borderStyle: 'dashed',
  },
  cornerTL: {
    position: 'absolute',
    top: '20%',
    left: '15%',
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#00b4d8',
  },
  cornerTR: {
    position: 'absolute',
    top: '20%',
    right: '15%',
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: '#00b4d8',
  },
  cornerBL: {
    position: 'absolute',
    bottom: '32%',
    left: '15%',
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#00b4d8',
  },
  cornerBR: {
    position: 'absolute',
    bottom: '32%',
    right: '15%',
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: '#00b4d8',
  },
  topBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(10,10,26,0.85)',
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 4,
  },
  livenessLabel: { color: '#aaa', fontSize: 12, letterSpacing: 1 },
  actionPrompt: { color: '#00e676', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  bottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(10,10,26,0.92)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 36,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 12,
  },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { color: '#00b4d8', fontSize: 10 },
  feedbackText: { color: '#ccc', fontSize: 13 },
  captureButton: { marginVertical: 4 },
  captureDisabled: { opacity: 0.4 },
  captureOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: '#00b4d8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#00b4d8' },
  tapHint: { color: '#555', fontSize: 11, textAlign: 'center', paddingHorizontal: 20 },
  cancelBtn: { paddingVertical: 6, paddingHorizontal: 24 },
  cancelText: { color: '#555', fontSize: 13 },
});

export default LivenessScreen;
