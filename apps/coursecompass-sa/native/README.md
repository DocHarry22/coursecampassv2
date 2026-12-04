# Native platform validation boundary

The Android project is a native AutofillService proof of concept for its own fictional PracticeActivity. It has no network permission and cannot read a real CourseCompass profile or fill a browser. This deliberate allowlist prevents an unvalidated browser-domain mapping from releasing learner information. Build with JDK 17, Gradle 8.9 and Android SDK 35 (`gradle -p native/android assembleDebug`), then explicitly enable the service on a test device. These build tools/SDK were unavailable in the implementation environment; no APK build or device test is claimed.

The desktop/Firefox extension is the integrated server-grant client. Safari uses Apple's conversion command in `safari/convert-on-macos.sh`; Xcode, platform testing, developer signing and distribution are still required. Generated Xcode outputs are ignored. No signed iOS application is included.

Before native Chrome production support: validate browser signing identities, exact form context (the standard Android domain field omits path), a device-bound permission transport, per-page preview and one reviewed portal. Keep unknown shared domains and every current real institution manual. The native proof of concept is not equivalent to that integration.
