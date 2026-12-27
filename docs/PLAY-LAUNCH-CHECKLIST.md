# Exam Beast – Play launch checklist (AdMob ready)

## 1. Before the production build
- [ ] AdMob: create the app (Android, `com.ejesgist.exambeast`), create 1 Banner + 1 Interstitial unit.
- [ ] `app.json` → plugin `react-native-google-mobile-ads` → replace test `androidAppId` with the real `ca-app-pub-…~…`.
- [ ] `src/ads.ts` → fill `REAL.banner` and `REAL.interstitial`, set `ADS_ENABLED = true`.
- [ ] Never click your own live ads. Use test device IDs while testing.
- [ ] Bump version/versionCode, build the AAB (`production` profile).

## 2. Play Console – App content
- **Privacy policy URL:** the GitHub Pages link to `docs/privacy-policy.html` (confirm it opens).
- **Ads:** declare "Yes, my app contains ads".
- **Target audience:** 13+ / 16+ (not children). Do NOT select under-13 – that triggers the Families policy and restricts ad networks.
- **Content rating:** answer the questionnaire (education; no violence, no user-generated content, ads shown).
- **Data safety form:**
  - Data collected: **Device or other IDs** (advertising ID) – purpose: Advertising or marketing; shared with Google AdMob; not optional-for-user processing by Google.
  - Also declared via ads SDK: **App activity / Diagnostics / Approximate location (IP)** – purpose Advertising, Analytics/Fraud prevention. Match what Google's AdMob SDK data-disclosure page lists.
  - Data NOT collected by us: name, email, scores, PIN (all stay on device).
  - Data encrypted in transit: yes. Users can request deletion: not applicable (nothing stored on our servers).
- **Advertising ID declaration:** "Yes", used for advertising.
- **App access:** all functionality available without login.
- **Government/news/health/financial apps:** none.

## 3. Store listing
- Title: Exam Beast – JAMB & WAEC CBT
- Short: JAMB, WAEC, NECO Past Questions, CBT & Exam Practice
- Icon: `assets/play-store-icon-512.png`
- Needed: feature graphic 1024×500, 2–8 phone screenshots, developer contact (ejesgist@gmail.com).
- Disclaimer in the description: "Independent study app, not affiliated with JAMB, WAEC or NECO."

## 4. Risks to review yourself
- Official JAMB/WAEC/NECO logos on Home can trigger a Play impersonation review. Safer: remove them or keep the non-affiliation disclaimer visible.
- You are responsible for rights to the questions and the accuracy of answer keys.
- CBT rules (question counts, timing, scoring) are assumptions – verify.
- Create the Play developer account early (identity verification and, for new personal accounts, a 12-tester/14-day closed test).
