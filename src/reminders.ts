import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getMeta, setMeta } from './db';

const KEY = 'reminder_hour'; // "" or hour number (device-wide setting)

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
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
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Study reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Exam Beast', body: 'Time for a quick practice. Keep your streak going!' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute: 0,
      channelId: 'reminders',
    },
  });
  await setMeta(KEY, String(hour));
  return true;
}
