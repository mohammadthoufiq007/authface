/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

<<<<<<< HEAD
// Mock all native modules and dependencies used by App
jest.mock('../src/modules/FaceAuthModule', () => ({
  initializeModels: jest.fn(async () => true),
  processFrame: jest.fn(async () => ({ isLive: true, embedding: [0.1, 0.2] })),
  compareEmbeddings: jest.fn(() => 0.95),
  enrollFace: jest.fn(async () => true),
  lookupFace: jest.fn(async () => null),
}));

jest.mock('../src/db/DatabaseHelper', () => ({
  initDB: jest.fn(async () => true),
  getUnsyncedLogs: jest.fn(async () => []),
  getAllEnrolledUsers: jest.fn(async () => []),
  enrollUser: jest.fn(async () => true),
  logAuthentication: jest.fn(async () => true),
  markLogsAsSynced: jest.fn(async () => {}),
  purgeSyncedLogs: jest.fn(async () => {}),
}));

jest.mock('../src/services/SyncService', () => ({
  startMonitoring: jest.fn(),
  syncData: jest.fn(async () => {}),
}));

// Mock the entire navigation stack to avoid native module issues in tests
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    NavigationContainer: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), replace: jest.fn() }),
    useRoute: () => ({ params: {} }),
  };
});

jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }: { children: React.ReactNode }) => {
      const React = require('react');
      return React.createElement(React.Fragment, null, children);
    },
    Screen: ({ component: Component }: { component: React.ComponentType }) => {
      const React = require('react');
      return React.createElement(Component, {
        navigation: { navigate: jest.fn(), goBack: jest.fn(), replace: jest.fn() },
        route: { params: {} },
      });
    },
  }),
}));

test('renders App without crashing', async () => {
  await ReactTestRenderer.act(async () => {
=======
jest.mock('../src/modules/FaceAuthModule', () => ({
  initializeModels: jest.fn(async () => true),
  processFrame: jest.fn(async () => ({ isLive: true, embedding: [0.1, 0.2] })),
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
>>>>>>> origin/main
    ReactTestRenderer.create(<App />);
  });
});
