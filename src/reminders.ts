import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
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
export type ReminderMode = 'push' | 'alarm';
const MODE_KEY = 'reminder_mode';

export async function getReminderMode(): Promise<ReminderMode> {
  return (await getMeta(MODE_KEY)) === 'push' ? 'push' : 'alarm';
}

const MINUTE_KEY = 'reminder_minute';

export async function getReminderMinute(): Promise<number> {
  const v = await getMeta(MINUTE_KEY);
  return v ? Number(v) : 0;
}

export async function setReminder(hour: number | null, mode: ReminderMode = 'alarm', minute = 0): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (hour === null) {
    await setMeta(KEY, '');
    return true;
  }
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  const alarm = mode === 'alarm';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('study-push', {
      name: 'Study reminders',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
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
      sticky: alarm, // alarm mode stays on the screen until you open it or clear it
      priority: alarm ? Notifications.AndroidNotificationPriority.MAX : Notifications.AndroidNotificationPriority.HIGH,
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: alarm ? 'study-alarm' : 'study-push',
    },
  });
  await setMeta(KEY, String(hour));
  await setMeta(MINUTE_KEY, String(minute));
  await setMeta(MODE_KEY, mode);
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

/**
 * Opens the phone's own Clock app with a new alarm filled in (time and label).
 * The student taps Save there; Clock then rings with its alarm tone and can repeat every day.
 */
export async function openPhoneAlarm(hour: number, minute: number): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    await Linking.sendIntent('android.intent.action.SET_ALARM', [
      { key: 'android.intent.extra.alarm.HOUR', value: hour },
      { key: 'android.intent.extra.alarm.MINUTES', value: minute },
      { key: 'android.intent.extra.alarm.MESSAGE', value: 'Exam Beast study time' },
      { key: 'android.intent.extra.alarm.SKIP_UI', value: false },
    ]);
    return true;
  } catch {
    return false;
  }
}
