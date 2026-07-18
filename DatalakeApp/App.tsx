import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from './src/screens/HomeScreen';
import LivenessScreen from './src/screens/LivenessScreen';
import EnrollmentScreen from './src/screens/EnrollmentScreen';
import AuthResultScreen from './src/screens/AuthResultScreen';
import SyncStatusScreen from './src/screens/SyncStatusScreen';
import DatabaseHelper from './src/db/DatabaseHelper';
import SyncService from './src/services/SyncService';

const Stack = createNativeStackNavigator();

function App(): React.JSX.Element {
<<<<<<< HEAD
  useEffect(() => {
    // Initialize encrypted database on startup
    DatabaseHelper.initDB().then(success => {
      if (success) {
        console.log('[Authface] Encrypted DB initialized.');
        // Start monitoring network for auto-sync
        SyncService.startMonitoring();
      }
    });
  }, []);
=======
  const onVerificationSuccess = (embedding: number[]) => {
    console.log('User verified with embedding length: ', embedding.length);
    // Proceed to sync or login
  };

  const onVerificationFailed = () => {
    console.log('Liveness check failed.');
  };
>>>>>>> origin/main

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a1a" />
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: '#0a0a1a' },
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Liveness" component={LivenessScreen} />
        <Stack.Screen name="Enrollment" component={EnrollmentScreen} />
        <Stack.Screen name="AuthResult" component={AuthResultScreen} />
        <Stack.Screen name="SyncStatus" component={SyncStatusScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;

