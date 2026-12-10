# Native platform validation boundary

The Android `:app` module is an offline AutofillService practice app restricted to its own fictional PracticeActivity. It has no network permission and cannot read a CourseCompass profile or fill a browser. Course and funding journeys have separate fields, consent before exposing fields to Android autofill, preservation of nonempty answers and manual final review. A browser link opens the real guided application workspace without sharing any profile.

The separate [`:login` module](android/login/README.md) opens the existing CourseCompass account flow in a system browser. It uses its own application ID and does not change the offline practice app, production authentication or student data. Personal account features stay in the browser; returning to the APK never establishes native identity.

## Build and verify

Use a full JDK (17 or later), Android SDK 35 and build tools 34.0.0. Set JAVA_HOME and ANDROID_HOME, then run `native/android/gradlew -p native/android assembleDebug lintDebug` from the repository root, or `./gradlew assembleDebug lintDebug` inside native/android. Its Gradle 8.9 distribution checksum is pinned. `python3 scripts/check-native-policy.py` compiles the independent Java policy and checks 20 assertions. No SDK, dependency cache, private keystore or local machine configuration belongs in Git.

On 4 December 2026 the APK built successfully with Gradle 8.9 / Android plugin 8.7.3 / SDK 35 / Corretto JDK 21. Android lint passed; apksigner verified its v2 signature. The APK manifest has no requested permissions. The downloadable artifact is `public/companion/coursecompass-native-practice-0.3.0.apk`; metadata and SHA-256 are alongside it. It is debug-signed for practice and **has not been installed or tested on an emulator or phone**. Do not call it a production university autofill client.

To try it, install on an authorised test device, open the app and explicitly select the practice service in Android's autofill settings. This changes the preferred autofill service. Review/approve the displayed fictional values, request a suggestion, check answers and finish the fictional process. Restore the preferred password manager afterwards.

## Safari and real-browser work

The desktop/Firefox extension is the integrated server-grant test client. Safari uses Apple's conversion command in `safari/convert-on-macos.sh`; Xcode, signing, packaging and iPhone/iPad validation are still required. No signed iOS app is included.

Before native Chrome production support: validate browser signing identities, exact form context beyond Android's domain-only API, device-bound permission transport, per-page preview and one reviewed portal. Keep unknown shared domains and every current real institution manual. The native practice app is not that integration.

## Version 0.3.0 framework checks

`./gradlew testDebugUnitTest` runs eight Activity tests on SDK 28 and SDK 35 (16 passing cases). They cover consent gating, course/funding separation, final-review gating, first-party guidance, screen recreation with preserved manual answers and fresh consent, Back navigation, fictional completion/restart and absence of requested permissions. These are Robolectric Android-framework simulations, not physical-phone or full-emulator tests. They detected and now protect against the earlier screen-recreation answer-loss bug. The APK remains offline practice only.
