import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getMeta, setMeta } from './db';

const KEY = 'reminder_hour'; // "" or hour number (device-wide setting)

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function getReminderHour(): Promise<number | null> {
  const v = await getMeta(KEY);
  return v ? Number(v) : null;
}

/** Schedules (or with null, cancels) one daily study reminder. Returns false if permission was refused. */
export async function setReminder(hour: number | null): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (hour === null) {
    await setMeta(KEY, '');
    return true;
  }
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  if (Platform.OS === 'android') {
    // an alarm-style channel: loud, vibrating, shown on the lock screen, and it uses the alarm volume
    await Notifications.setNotificationChannelAsync('study-alarm', {
      name: 'Daily study alarm',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 600, 300, 600, 300, 600],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.ALARM,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
    });
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Exam Beast: time to study',
      body: 'Your daily study is waiting. Open the app and keep your streak going!',
      sticky: true, // stays on the screen until you open it or clear it
      priority: Notifications.AndroidNotificationPriority.MAX,
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute: 0,
      channelId: 'study-alarm',
    },
  });
  await setMeta(KEY, String(hour));
  return true;
}

/** Clears any study alarm still showing in the notification shade (called when the app opens). */
export async function clearDelivered() {
  try {
    await Notifications.dismissAllNotificationsAsync();
  } catch {
    // not important
  }
}
