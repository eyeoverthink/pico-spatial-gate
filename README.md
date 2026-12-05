# PICO Spatial Gate (Build with AI — PICO Space Program)

Android/Kotlin + 3D WebView Spatial XR safety-geofence and `OPEG/1` action verifier with WebCrypto Ed25519 `SVA-ER/1` receipts.

- **Live 3D Spatial Preview:** https://eyeoverthink.github.io/pico-spatial-gate/
- **Android / PICO Emulator Project:** `android/` (`SpatialSafetyGate.kt` + `MainActivity.kt` + `AndroidManifest.xml` with `pvr.app.type=vr`)
- **Agentic Workflow Write-Up:** [AGENTIC_WORKFLOW.md](./AGENTIC_WORKFLOW.md)

## Test

```bash
npm test
```

## Build APK for Official PICO Emulator

Open `android/` in Android Studio (or run `./gradlew assembleDebug` with Android SDK 34 installed) to generate `app-debug.apk` and install it onto the official PICO emulator.
