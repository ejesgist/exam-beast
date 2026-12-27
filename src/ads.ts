// AdMob setup. Ads stay OFF until ADS_ENABLED is true (only after Play approval,
// a real AdMob app + unit IDs, and an updated privacy policy / Data Safety form).
import { Platform } from 'react-native';
import mobileAds, { AdsConsent, MaxAdContentRating, TestIds, InterstitialAd, AdEventType } from 'react-native-google-mobile-ads';

export const ADS_ENABLED = false;

// Replace with real unit IDs from AdMob before release. TestIds are Google's sample ads.
const REAL = { banner: '', interstitial: '' };
export const BANNER_ID = __DEV__ || !REAL.banner ? TestIds.BANNER : REAL.banner;
export const INTERSTITIAL_ID = __DEV__ || !REAL.interstitial ? TestIds.INTERSTITIAL : REAL.interstitial;

let started = false;
export async function initAds() {
  if (!ADS_ENABLED || started || Platform.OS !== 'android') return;
  started = true;
  try {
    await mobileAds().setRequestConfiguration({
      maxAdContentRating: MaxAdContentRating.PG,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    await AdsConsent.gatherConsent(); // Google consent form where required (EEA/UK)
    await mobileAds().initialize();
  } catch {
    started = false;
  }
}

// One interstitial, shown only after a finished CBT result (never during an exam).
let lastShown = 0;
export function showResultInterstitial() {
  if (!ADS_ENABLED || Date.now() - lastShown < 5 * 60 * 1000) return;
  try {
    const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_ID);
    const off = ad.addAdEventListener(AdEventType.LOADED, () => {
      lastShown = Date.now();
      ad.show().catch(() => {});
      off();
    });
    ad.load();
  } catch {}
}
