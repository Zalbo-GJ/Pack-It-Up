import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// No vibration motor in the browser preview.
const enabled = Platform.OS !== 'web';

export const haptics = {
  /** Light tick for selections and toggles. */
  select() {
    if (enabled) Haptics.selectionAsync().catch(() => {});
  },
  /** A firmer tap for primary buttons. */
  tap() {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  /** Celebration buzz when everything is packed. */
  success() {
    if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  warn() {
    if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
};
