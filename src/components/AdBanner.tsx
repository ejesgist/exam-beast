import React from 'react';
import { View } from 'react-native';
import { ADS_ENABLED, bannerId } from '../ads';

export function AdBanner({ position = 'bottom' }: { position?: 'top' | 'bottom' }) {
  if (!ADS_ENABLED) return null;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { BannerAd, BannerAdSize } = require('react-native-google-mobile-ads');
  return (
    <View style={{ alignItems: 'center', marginTop: position === 'bottom' ? 12 : 0, marginBottom: position === 'top' ? 12 : 8 }}>
      <BannerAd unitId={bannerId()} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}
