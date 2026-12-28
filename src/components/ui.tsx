import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, sheet } from '../theme';
import { AdBanner } from './AdBanner';

export const TabContext = React.createContext(false);

interface ScreenProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  titleSize?: number;
  banner?: 'top' | 'bottom';
  children: React.ReactNode;
}

export function Screen({ title, subtitle, onBack, right, titleSize, banner, children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const inTab = React.useContext(TabContext);
  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: inTab ? 0 : insets.bottom }]}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 12, marginTop: -insets.top }]}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={12} style={styles.back}>
            <Text style={styles.backText}>{'<'}</Text>
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, titleSize ? { fontSize: titleSize, letterSpacing: 0.5 } : null]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {banner === 'top' ? <AdBanner position="top" /> : null}
      <View style={styles.body}>{children}</View>
      {banner === 'bottom' ? <AdBanner position="bottom" /> : null}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
  textColor?: string;
}

export function Button({ label, onPress, variant = 'primary', disabled, style, textColor }: ButtonProps) {
  const bg =
    variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger : 'transparent';
  const fg = variant === 'outline' ? colors.primary : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor: variant === 'outline' ? colors.primary : bg,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor ?? fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = sheet({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  back: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  body: { flex: 1 },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: radius,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
