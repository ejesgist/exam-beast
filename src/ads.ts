// AdMob. Ads stay OFF until ADS_ENABLED is true (only after Play approval and an
// updated privacy policy / Data Safety form). The ads library is loaded lazily, so
// with ads off it is never touched at startup.
import { Platform } from 'react-native';

export const ADS_ENABLED = true;
// TEST BUILD: Google sample ads only. Set to false (and ADS_ENABLED per release plan) before Play.
const USE_TEST_ADS = true;

export const ADMOB_APP_ID = 'ca-app-pub-9225399609149224~4479907572';
const REAL_BANNER = 'ca-app-pub-9225399609149224/8746455646';
const REAL_INTERSTITIAL = 'ca-app-pub-9225399609149224/3873045092';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let lib: any = null;
function ads() {
  if (!lib) lib = require('react-native-google-mobile-ads');
  return lib;
}

export function bannerId(): string {
  return __DEV__ || USE_TEST_ADS ? ads().TestIds.BANNER : REAL_BANNER;
}
function interstitialId(): string {
  return __DEV__ || USE_TEST_ADS ? ads().TestIds.INTERSTITIAL : REAL_INTERSTITIAL;
}

let adError = '';
export const lastAdError = () => adError;
export const setAdError = (m: string) => { adError = m; };

let started = false;
export async function initAds() {
  if (!ADS_ENABLED || started || Platform.OS !== 'android') return;
  started = true;
  try {
    const a = ads();
    await a.default().setRequestConfiguration({
      maxAdContentRating: a.MaxAdContentRating.PG,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    try {
      await a.AdsConsent.gatherConsent(); // Google consent form where required (EEA/UK)
    } catch (e) {
      // No consent message configured in AdMob yet: not fatal outside the EEA/UK.
      adError = 'consent: ' + String((e as Error)?.message ?? e);
    }
    await a.default().initialize();
  } catch (e) {
    adError = 'init: ' + String((e as Error)?.message ?? e);
    started = false;
  }
}

// One interstitial after a CBT is submitted (result already calculated and saved).
// Never blocks the student: gives up after a few seconds, and never throws.
let lastShown = 0;
const CAP_MS = 3 * 60 * 1000;
export function showCbtInterstitial(totalQuestions: number): Promise<void> {
  if (!ADS_ENABLED || !started || totalQuestions < 10 || Date.now() - lastShown < CAP_MS) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    let done = false;
    const end = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    try {
      const a = ads();
      const ad = a.InterstitialAd.createForAdRequest(interstitialId());
      const timer = setTimeout(end, 4000);
      ad.addAdEventListener(a.AdEventType.LOADED, () => {
        clearTimeout(timer);
        lastShown = Date.now();
        ad.show().catch(end);
      });
      ad.addAdEventListener(a.AdEventType.CLOSED, end);
      ad.addAdEventListener(a.AdEventType.ERROR, () => {
        clearTimeout(timer);
        end();
      });
      ad.load();
    } catch {
      end();
    }
  });
}
