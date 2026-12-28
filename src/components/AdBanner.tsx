import React, { useState } from 'react';
import { View } from 'react-native';
import { ADS_ENABLED, bannerId } from '../ads';

/** Banner that takes no space unless an ad has actually loaded (offline, no fill, or any error = nothing shown). */
export function AdBanner({ position = 'bottom' }: { position?: 'top' | 'bottom' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!ADS_ENABLED || failed) return null;
  let BannerAd: any;
  let BannerAdSize: any;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    ({ BannerAd, BannerAdSize } = require('react-native-google-mobile-ads'));
  } catch {
    return null;
  }
  return (
    <View
      style={{
        alignItems: 'center',
        marginTop: loaded && position === 'bottom' ? 12 : 0,
        marginBottom: loaded && position === 'top' ? 12 : 0,
      }}
    >
      <BannerAd
        unitId={bannerId()}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}
