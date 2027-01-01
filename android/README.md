# Visper Android App

Android Trusted Web Activity (TWA) wrapper for [Visper](https://visper.up.railway.app).

## Features

- Full-screen native launch with Visper's watercolor splash screen & adaptive icon (no browser bar once `public/.well-known/assetlinks.json` is deployed to `https://visper.up.railway.app/.well-known/assetlinks.json`).
- Native Google Sign-In, photo picker/camera, voice recording, offline PWA caching, and ZIP/HTML backup downloads via Chrome's TWA engine.
- Android Share Sheet target (`Save to Visper`): share links directly to the Link tab or quotes/text directly to the Write tab.
- Home-screen long-press shortcuts: **Write**, **Save link**, and **Ask journal**.

## Building Locally

Requires JDK 17+ and Android SDK (`compileSdk 35`, `build-tools 35.0.0`).

```bash
cd android
gradle assembleRelease
```

The signed release APK is output to `android/app/build/outputs/apk/release/app-release.apk`.

If you regenerate `visper-release.keystore`, update the SHA-256 fingerprint in `public/.well-known/assetlinks.json` so Chrome verifies full-screen mode without a URL bar.
