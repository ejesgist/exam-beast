import React from 'react';
import { Text, View } from 'react-native';
import { ADS_ENABLED, bannerId, lastAdError, setAdError } from '../ads';

class Guard extends React.Component<{ children: React.ReactNode }, { err: string }> {
  state = { err: '' };
  static getDerivedStateFromError(e: unknown) {
    return { err: String((e as Error)?.message ?? e) };
  }
  componentDidCatch(e: unknown) {
    setAdError('banner render: ' + String((e as Error)?.message ?? e));
  }
  render() {
    // TEST BUILD: show the error so it can be reported. Replace with null for release.
    return this.state.err ? <Text style={{ color: '#DC2626', fontSize: 11, padding: 6 }}>Ad error: {this.state.err.slice(0, 200)}</Text> : this.props.children;
  }
}

export function AdBanner({ position = 'bottom' }: { position?: 'top' | 'bottom' }) {
  if (!ADS_ENABLED) return null;
  let node: React.ReactNode = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { BannerAd, BannerAdSize } = require('react-native-google-mobile-ads');
    node = <BannerAd unitId={bannerId()} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />;
  } catch (e) {
    setAdError('banner load: ' + String((e as Error)?.message ?? e));
    node = <Text style={{ color: '#DC2626', fontSize: 11, padding: 6 }}>Ad error: {String((e as Error)?.message ?? e).slice(0, 200)}</Text>;
  }
  return (
    <View style={{ alignItems: 'center', marginTop: position === 'bottom' ? 12 : 0, marginBottom: position === 'top' ? 12 : 8 }}>
      <Guard>{node}</Guard>
      {lastAdError() ? <Text style={{ color: '#DC2626', fontSize: 10 }}>{lastAdError().slice(0, 160)}</Text> : null}
    </View>
  );
}
