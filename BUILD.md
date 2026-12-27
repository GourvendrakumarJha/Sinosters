# Building Sinosters — APK (Android) & EXE (Windows)

One codebase, three targets: **Android APK** (Capacitor), **Windows EXE** (Electron), and **web/PWA**.

## Easiest way: download the prebuilt artifacts

Every push runs [`.github/workflows/build-apps.yml`](.github/workflows/build-apps.yml) on GitHub:

1. Repo → **Actions** tab → latest **Build Sinosters apps** run
2. **Artifacts** section:
   - `Sinosters-Android-APK` → unzip → `app-debug.apk` (ready to install on Android)
   - `Sinosters-Windows-EXE` → unzip → `Sinosters Setup <version>.exe` (installer) and
     `Sinosters <version>.exe` (portable, runs without installing)

## Build locally

Prereqs for both: [Node.js 22+](https://nodejs.org). Then from the repo root:

```bash
npm ci
```

### Windows (.exe) — installer + portable

```bash
npm run dist:win
```

Output in `release/`. (`npm run dist:win:portable` builds only the portable exe;
`npm run dist:mac` / `dist:linux` also exist.) To just run the desktop app in dev:

```bash
npm run electron:dev
```

### Android (.apk)

Prereqs: **JDK 17** and the **Android SDK** (easiest: [Android Studio](https://developer.android.com/studio),
then open the `android/` folder — or let it install the SDK for you).

```bash
npm run build
npx cap sync android
npm run apk:debug        # → android/app/build/outputs/apk/debug/app-debug.apk
```

`assembleDebug` produces an APK signed with the debug key — fully installable for playing/testing.
For a store-style signed release, create a keystore, fill `storePassword`/`keyAlias`/`keyPassword`
under `signingConfigs` in `android/app/build.gradle` (or use env vars in CI), then:

```bash
cd android && ./gradlew assembleRelease   # → app/build/outputs/apk/release/
```

### Web / PWA (also works great on Windows)

```bash
npm run dev     # play in browser at http://localhost:5173
npm run build   # static build in dist/
```

Serve `dist/` anywhere, or open it in Chrome/Edge and choose **Install** to get Sinosters as a
Windows desktop-style app.

## Saves & autosave

The game autosaves to `localStorage` constantly (and shows a ✓ Autosaved tag). Saves are
per-device/app: the phone APK, the Windows EXE and the browser each keep their own. To carry a
journey between them: **Menu → Save → Export save file**, then **Import save file** in the other app.
