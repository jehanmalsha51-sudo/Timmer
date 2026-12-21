import type { AndroidBuildConfig } from '../types';

export const DEFAULT_ANDROID_CONFIG: AndroidBuildConfig = {
  appName: 'A/L FocusTrack',
  shortName: 'FocusTrack',
  packageId: 'com.alfocustrack.app',
  versionName: '1.0.0',
  versionCode: 1,
  themeColor: '#4f46e5',
  orientation: 'portrait',
  keepScreenAwake: true,
  allowBackup: true,
  immersiveFocus: true,
  minSdk: 24,
  targetSdk: 35,
};

export interface AnalyzedFeature {
  module: string;
  sourceApi: string;
  androidMapping: string;
  status: 'ready' | 'enhanced' | 'note';
}

export const WEB_APP_ANALYSIS: AnalyzedFeature[] = [
  {
    module: 'Study Timer & Focus Countdown',
    sourceApi: 'Date.now() epoch delta + setInterval',
    androidMapping: 'Capacitor WebView + Screen Wake Lock',
    status: 'enhanced',
  },
  {
    module: 'Offline Data Storage',
    sourceApi: 'localStorage (4 al_focustrack_* keys)',
    androidMapping: 'Android WebView DOM storage + JSON backup',
    status: 'ready',
  },
  {
    module: 'Focus Complete Sound Chime',
    sourceApi: 'Web Audio API Oscillator (587Hz -> 880Hz)',
    androidMapping: 'Supported natively (works offline)',
    status: 'ready',
  },
  {
    module: 'Monthly Charts & Icons',
    sourceApi: 'Originally CDN Chart.js / Lucide / Tailwind',
    androidMapping: 'Bundled locally via Recharts + Lucide React',
    status: 'enhanced',
  },
  {
    module: 'CSV Study Report Export',
    sourceApi: 'Blob URL anchor download',
    androidMapping: 'Browser download / Capacitor Share sheet',
    status: 'note',
  },
  {
    module: 'Weekend Class Schedule',
    sourceApi: 'In-app CRUD + one-tap log entry',
    androidMapping: 'Full touch targets (>= 44px) + bottom nav',
    status: 'ready',
  },
];

export function isValidPackageId(pkg: string): boolean {
  return /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,5}$/.test(pkg.trim());
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

export function generateCapacitorConfig(cfg: AndroidBuildConfig): string {
  return `import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '${cfg.packageId}',
  appName: '${cfg.appName.replace(/'/g, "\\'")}',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    backgroundColor: '#f8fafc',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '${cfg.themeColor}',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '${cfg.themeColor}',
    },
  },
};

export default config;
`;
}

export function generateAndroidManifest(cfg: AndroidBuildConfig): string {
  const screenOrientation =
    cfg.orientation === 'portrait'
      ? 'portrait'
      : cfg.orientation === 'landscape'
        ? 'landscape'
        : 'unspecified';

  const wakePermission = cfg.keepScreenAwake
    ? '\n    <uses-permission android:name="android.permission.WAKE_LOCK" />'
    : '';

  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />${wakePermission}

    <application
        android:allowBackup="${cfg.allowBackup}"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
            android:exported="true"
            android:launchMode="singleTask"
            android:screenOrientation="${screenOrientation}"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

    </application>
</manifest>
`;
}

export function generateMainActivityJava(cfg: AndroidBuildConfig): string {
  const wakeImport = cfg.keepScreenAwake ? '\nimport android.view.WindowManager;' : '';
  const wakeFlag = cfg.keepScreenAwake
    ? '\n        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);'
    : '';
  const immersiveBlock = cfg.immersiveFocus
    ? `
        // Edge-to-edge friendly window styling for focus mode
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().getSettings().setDomStorageEnabled(true);
        }`
    : '';

  return `package ${cfg.packageId};

import android.os.Bundle;${wakeImport}
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);${wakeFlag}${immersiveBlock}
    }
}
`;
}

export function generateStringsXml(cfg: AndroidBuildConfig): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, "\\'");
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${esc(cfg.appName)}</string>
    <string name="title_activity_main">${esc(cfg.shortName)}</string>
    <string name="package_name">${cfg.packageId}</string>
    <string name="custom_url_scheme">${cfg.packageId}</string>
</resources>
`;
}

export function generateGitHubWorkflow(cfg: AndroidBuildConfig): string {
  return `name: Build Android APK

on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Set up Java 21
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21

      - name: Install dependencies & build web app
        run: |
          npm install --legacy-peer-deps
          npm run build

      - name: Add Capacitor Android platform
        run: |
          npm install --legacy-peer-deps @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
          npx cap add android
          cp android-templates/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
          cp android-templates/strings.xml android/app/src/main/res/values/strings.xml
          mkdir -p android/app/src/main/java/${cfg.packageId.replace(/\./g, '/')}
          cp android-templates/MainActivity.java android/app/src/main/java/${cfg.packageId.replace(/\./g, '/')}/MainActivity.java
          npx cap sync android

      - name: Build Debug APK
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${cfg.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;
}

export function generateBuildScript(cfg: AndroidBuildConfig): string {
  const pkgPath = cfg.packageId.replace(/\./g, '/');
  return `#!/usr/bin/env bash
set -euo pipefail

echo "==> Building ${cfg.appName} (v${cfg.versionName}) for Android"
npm install
npm run build

if [ ! -d "android" ]; then
  npm install @capacitor/core @capacitor/cli @capacitor/android
  npx cap add android
fi

cp android-templates/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
cp android-templates/strings.xml android/app/src/main/res/values/strings.xml
mkdir -p "android/app/src/main/java/${pkgPath}"
cp android-templates/MainActivity.java "android/app/src/main/java/${pkgPath}/MainActivity.java"

npx cap sync android

cd android
chmod +x gradlew
./gradlew assembleDebug

echo ""
echo "APK ready at: android/app/build/outputs/apk/debug/app-debug.apk"
`;
}

export function generateReadme(cfg: AndroidBuildConfig): string {
  return `# ${cfg.appName} — Android APK Build Kit

Package ID: \`${cfg.packageId}\`
Version: \`${cfg.versionName}\` (code \`${cfg.versionCode}\`)
Min SDK: Android ${cfg.minSdk} · Target SDK: Android ${cfg.targetSdk}

## Why this bundle is included
This web app has been converted into an offline-first Progressive Web App (PWA) with bundled charts, icons, and service worker caching. Because compiling a binary \`.apk\` requires the Java JDK, Gradle, and Android SDK, this kit gives you two fast ways to generate the installable APK:

### Option 1: Build APK on GitHub Actions (No Android Studio needed)
1. Push your project repository (plus the files from this zip) to GitHub.
2. Open the **Actions** tab and run **Build Android APK**.
3. Download \`app-debug.apk\` from the workflow artifacts and install it on your Android phone.

### Option 2: Build locally with Capacitor + Android Studio
\`\`\`bash
npm install
npm run build
chmod +x build-apk.sh
./build-apk.sh
\`\`\`
Or open the \`android/\` folder in Android Studio via \`npx cap open android\` to create a signed Release APK / AAB for Google Play.

### Option 3: Instant PWA Install (No APK required)
Open the hosted app in Chrome on Android, tap **Install App** (or Chrome menu -> **Add to Home screen**) to run it fullscreen and offline immediately.
`;
}
