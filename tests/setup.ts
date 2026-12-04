jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success' },
}));

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('mock-id')),
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
    },
    useSharedValue: (val: number) => ({
      value: val,
      set: jest.fn(),
    }),
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    withRepeat: (val: unknown) => val,
    withSequence: (...vals: unknown[]) => vals[0],
    withTiming: (val: unknown) => val,
    cancelAnimation: jest.fn(),
    Easing: {
      inOut: () => jest.fn(),
      ease: jest.fn(),
    },
  };
});
