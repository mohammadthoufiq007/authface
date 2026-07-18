/**
 * Jest setup file.
 * Mocks React Native modules that cannot be linked in the test environment.
 */

// Mock @react-native-community/netinfo
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true })),
}));

// Mock react-native-screens (needed by @react-navigation/native-stack)
jest.mock('react-native-screens', () => ({
  enableScreens: jest.fn(),
  NativeScreenNavigationContainer: 'View',
  ScreenContainer: 'View',
  Screen: 'View',
  ScreenStack: 'View',
  ScreenStackHeaderConfig: 'View',
}));

// Mock react-native-safe-area-context with proper React context
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };

  // Create a real React context so useContext works
  const SafeAreaInsetsContext = React.createContext(inset);
  const SafeAreaFrameContext = React.createContext(frame);

  return {
    SafeAreaProvider: ({ children }) =>
      React.createElement(
        SafeAreaInsetsContext.Provider,
        { value: inset },
        React.createElement(SafeAreaFrameContext.Provider, { value: frame }, children),
      ),
    SafeAreaConsumer: ({ children }) => children(inset),
    SafeAreaView: 'View',
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets: inset, frame },
  };
});

// Mock react-native-gesture-handler (required by @react-navigation/stack)
jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native/Libraries/Components/View/View');
  return {
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    ScrollView: View,
    TextInput: View,
    NativeViewGestureHandler: View,
    TapGestureHandler: View,
    FlingGestureHandler: View,
    ForceTouchGestureHandler: View,
    LongPressGestureHandler: View,
    PanGestureHandler: View,
    PinchGestureHandler: View,
    RotationGestureHandler: View,
    RawButton: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    FlatList: View,
    gestureHandlerRootHOC: jest.fn(c => c),
    GestureHandlerRootView: View,
    Directions: {},
  };
});
