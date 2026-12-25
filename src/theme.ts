import { Appearance, ImageStyle, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import * as SQLite from 'expo-sqlite';

/**
 * Theme and text size are read once, synchronously, when the app starts, so every
 * StyleSheet is built with the right values. Changing them in Settings asks the
 * user to close and reopen the app.
 */
function readMeta(key: string): string {
  try {
    const db = SQLite.openDatabaseSync('examprep.db');
    const row = db.getFirstSync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
    return row?.value ?? '';
  } catch {
    return '';
  }
}

export type ThemeMode = 'auto' | 'light' | 'dark';
export const themeMode = ((readMeta('theme') as ThemeMode) || 'auto') as ThemeMode;
export const textScaleKey = readMeta('text_scale') || 'normal';
export const textScale = textScaleKey === 'large' ? 1.15 : textScaleKey === 'small' ? 0.92 : 1;

const light = {
  bg: '#F3F7F5',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E1E8E4',
  primary: '#065F46',
  primaryDark: '#064E3B',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  success: '#16A34A',
  successBg: '#DCFCE7',
  warn: '#D97706',
  warnBg: '#FEF3C7',
  selectedBg: '#D1FAE5',
  track: '#E5E7EB',
  soft: '#EEF2F7',
  onCard: '#FFFFFF',
  onSelected: '#064E3B',
};

const dark: typeof light = {
  bg: '#0B1210',
  card: '#16211D',
  text: '#E8F0EC',
  muted: '#9CAFA6',
  border: '#27362F',
  primary: '#0F9F6E',
  primaryDark: '#0A3D2E',
  danger: '#F87171',
  dangerBg: '#3B1717',
  success: '#4ADE80',
  successBg: '#12301F',
  warn: '#FBBF24',
  warnBg: '#3A2F10',
  selectedBg: '#12352A',
  track: '#2A3A33',
  soft: '#1F2D27',
  onCard: '#16211D',
  onSelected: '#FFFFFF',
};

export const isDark = themeMode === 'dark' || (themeMode === 'auto' && Appearance.getColorScheme() === 'dark');
export const colors = isDark ? dark : light;

export const radius = 14;

/** StyleSheet.create that also applies the text-size setting to every font size. */
export function sheet<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(styles: T): T {
  if (textScale !== 1) {
    for (const k of Object.keys(styles)) {
      const s = styles[k] as any;
      if (s && typeof s.fontSize === 'number') s.fontSize = Math.round(s.fontSize * textScale);
      if (s && typeof s.lineHeight === 'number') s.lineHeight = Math.round(s.lineHeight * textScale);
    }
  }
  return StyleSheet.create(styles as any) as unknown as T;
}
