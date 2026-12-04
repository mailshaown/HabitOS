import * as Notifications from 'expo-notifications';
import { NotificationPreferences } from '@/types/domain';

export function isWithinQuietHours(
  hour: number,
  minute: number,
  quietStart: string,
  quietEnd: string,
): boolean {
  const [sh, sm] = quietStart.split(':').map(Number);
  const [eh, em] = quietEnd.split(':').map(Number);
  const current = hour * 60 + minute;
  const start = sh * 60 + sm;
  const end = eh * 60 + em;

  if (start <= end) {
    return current >= start && current < end;
  }
  // Wraps midnight (e.g. 22:00 to 07:00)
  return current >= start || current < end;
}

export async function scheduleDailyBloomReminders(
  prefs: NotificationPreferences,
): Promise<void> {
  if (!prefs.enabled) {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    return;
  }

  const perms = await Notifications.getPermissionsAsync().catch(() => null);
  if (!perms || perms.status !== 'granted') {
    return;
  }

  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});

  const [mh, mm] = prefs.morningGreetingTime.split(':').map(Number);
  if (!isWithinQuietHours(mh, mm, prefs.quietHoursStart, prefs.quietHoursEnd)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'bloomie.',
        body: 'Good morning! Milo is ready to grow a little together today.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: mh,
        minute: mm,
      },
    }).catch(() => {});
  }

  const [eh, em] = prefs.eveningReflectionTime.split(':').map(Number);
  if (!isWithinQuietHours(eh, em, prefs.quietHoursStart, prefs.quietHoursEnd)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'bloomie.',
        body: prefs.showSensitiveDetailsOnLockScreen
          ? 'Evening check-in: take a calm moment to reflect on today.'
          : 'A gentle moment for your evening Bloom check-in.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: eh,
        minute: em,
      },
    }).catch(() => {});
  }
}
