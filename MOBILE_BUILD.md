# WaveSling mobile load (iOS + Android)

WaveSling is a Vite web game wrapped with Capacitor. Native projects are source only. Do **not** expect this repo to emit `.apk`, `.aab`, or `.ipa` binaries.

- App name: `WaveSling`
- App ID: `com.wavesling.game`
- Web output: `dist`

## One-time setup

```bash
npm install
npm run build
npx cap add ios
npx cap add android
```

If the `ios/` and `android/` folders are already present, skip `cap add`.

## Sync the latest web build

```bash
npm run cap:sync
```

This runs `npm run build` and then `npx cap sync`, which copies `dist` into both native projects.

## iOS (Xcode)

1. Use a Mac with Xcode 16+ (Capacitor 8 prefers a current Xcode).
2. From the repo root: `npx cap open ios`
3. In Xcode, select the **App** target and your simulator or a connected device.
4. Confirm the bundle identifier is `com.wavesling.game`.
5. Press Run. The WKWebView loads the synced WaveSling web build.

If CocoaPods is requested by the generated project, run `pod install` from `ios/App` first.

## Android (Android Studio)

1. Install Android Studio and an SDK for API 24+.
2. From the repo root: `npx cap open android`
3. Let Gradle sync finish.
4. Select a device or emulator and press Run.
5. The WebView loads the synced WaveSling web build. Application ID is `com.wavesling.game`.

## Notes

- `vite.config.ts` uses `base: "./"` so asset paths work inside the native WebView.
- Touch controls, `viewport-fit=cover`, and safe-area insets are already in the web UI.
- Store builds, signing, and binary export stay in Xcode / Android Studio on your machine.
