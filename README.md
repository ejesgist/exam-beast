# Exam Beast (JAMB/UTME, WAEC, NECO)

Offline Android app: browse past questions, study with instant answers and
explanations, then take a timed CBT paper and see your result. No login, no
backend, no internet needed after install.

Built with Expo (React Native, SDK 58) and `expo-sqlite`.

## Run it

```bash
npm install
npx expo install --check     # confirms package versions match the SDK
npx expo start               # then press "a" with an Android phone or emulator
```

`expo-sqlite` and the safe-area package need a development build or Expo Go
that supports them; Expo Go works for quick testing.

## What is inside

- **Student profiles** (name plus optional 4-digit PIN) or **Guest** mode, so scores on a shared
  phone stay private. Everything is stored on the phone only.
- **JAMB/UTME:** choose a course (63 courses in `src/data/courses.ts`), the app suggests the
  subject combination, and the student taps to choose where a course has options. English is
  always included. Learn and CBT use that combination.
- **WAEC / NECO:** subjects grouped as Core, Sciences, Commercial and Arts
  (`src/data/subjects.json`). Subjects with no questions show "Coming soon".
- **About us, Contact us, Privacy policy** screens. The text lives in `src/data/legal.json`.

## Privacy policy web page (needed by Google Play)

```bash
node scripts/build-privacy-page.js   # writes docs/privacy-policy.html
```

Then in the GitHub repository open Settings > Pages, choose branch `main` and folder `/docs`.
The page will be at https://ejesgist.github.io/exam-beast/privacy-policy.html

## Add your questions

The app ships with 40 **sample** questions in `src/data/questions.json` so
you can test every screen. Replace them with your own content:

1. Fill a spreadsheet with these columns and export it as CSV:

   `exam, subject, year, topic, question, optionA, optionB, optionC, optionD, answer, explanation`

   - `exam`: JAMB, WAEC or NECO
   - `answer`: A, B, C or D
   - `year`: optional
   - `subject` must match a name in `src/data/subjects.json` exactly (the import script warns
     about names it does not recognise). JAMB English is called `English`; WAEC/NECO English is
     called `English Language`.

2. Convert it:

   ```bash
   node scripts/import-csv.js path/to/questions.csv
   ```

3. Rebuild the app. On first launch the new questions are loaded into SQLite
   automatically (each import changes the data `version`).

Past-paper content is copyrighted by the exam bodies. Make sure you have the
right to use whatever questions you ship.

## CBT format (edit in `src/exams.ts`)

| | JAMB / UTME | WAEC / NECO |
|---|---|---|
| Subjects | 4, English compulsory | 1 |
| Questions | English 60, others 40 | 50 |
| Time | 40 s per question (2 hours for a full paper) | 108 s per question (90 min for 50) |
| Score | 100 per subject, out of 400 | Percentage with A1 to F9 grade |

Time is calculated per question, so a smaller question bank still gets a
fair timer. Check these numbers against the current official guidelines.

## Build an APK

Before the first build, change `com.yourname.examprep` in `app.json`
(`android.package`) to your own package name, and replace the icons in `assets/`.

### Option A: EAS cloud build (no Android Studio needed)

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview      # produces an installable .apk
eas build -p android --profile production   # produces an .aab for Google Play
```

### Option B: Local build with Gradle

Requires JDK 17 and the Android SDK (Android Studio).

```bash
npx expo prebuild -p android
cd android
./gradlew assembleDebug      # android/app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease    # needs a signing keystore, see the Expo docs
```

Google Play requires an `.aab` (the `production` profile above), not an `.apk`.

## Project layout

```
App.tsx                 simple stack navigation + Android back button
src/db.ts               SQLite schema, seeding, queries, saved attempts
src/scoring.ts          paper builder and score/grade calculation
src/exams.ts            exam rules, time per question, grade bands
src/screens/            Home, Exam (Learn / CBT setup), Learn, Cbt, Result, History
src/components/         shared UI and the question card
src/data/questions.json question bank (sample data)
scripts/import-csv.js   CSV to questions.json converter
```


## Importing the JSON question bank

`node scripts/import-json.js path/to/folder-of-json` builds `src/data/questions.json` from per-subject JSON files (drops duplicates, rebalances answer letters). Questions are shared by JAMB, WAEC and NECO; subject-name mapping lives in `src/data/subjectAliases.ts`.
