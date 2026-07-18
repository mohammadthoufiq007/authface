module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '^react-native-camera$': '<rootDir>/__mocks__/react-native-camera.js',
<<<<<<< HEAD
    '^react-native-sqlcipher-storage$': '<rootDir>/__mocks__/react-native-sqlcipher-storage.js',
  },
  setupFiles: ['./jest.setup.js'],
  // Allow Jest to transform ESM packages under node_modules
  transformIgnorePatterns: [
    'node_modules/(?!(' +
      '@react-native|' +
      '@react-navigation|' +
      'react-native|' +
      'react-native-screens|' +
      'react-native-safe-area-context|' +
      'react-native-gesture-handler' +
    ')/)',
  ],
=======
  },
>>>>>>> origin/main
};
