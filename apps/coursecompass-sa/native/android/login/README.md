# CourseCompass Android browser login

This separate Android app opens the existing CourseCompass Sites sign-in in a system-browser Custom Tab, with a regular-browser fallback. Account features stay on the web. Returning, cancelling or receiving an incoming Intent never authenticates the APK.

Application ID: `za.co.docheng.coursecompass.login`. It can coexist with the unchanged `za.co.docheng.coursecompass` offline practice app. No production Worker, database schema, account mapping, auth helper, OAuth registration or Sites settings are modified.

## Why the browser fallback

Verified on 10 December 2026:

- OpenAI documents [native Sign in with ChatGPT](https://developers.openai.com/siwc/native-mobile), using a registered HTTPS callback or a backend-issued one-use handoff code.
- That integration requires an [approved OAuth client and registered callbacks](https://developers.openai.com/siwc/request-client-id). Having Sites browser sign-in does not establish control of its managed OAuth client, native redirect registration or a token exchange.
- [Sites' documented integration](https://learn.chatgpt.com/docs/sites/data-and-connections) provides browser identity headers and platform sign-in/sign-out paths. A service bypass token does not provide visitor identity.
- CourseCompass's inspected Sites source delegates `/signin-with-chatgpt`, `/signout-with-chatgpt` and `/callback` to the platform. Neither that source nor the available Sites management tools exposes a native handoff/token contract. Native handoff is therefore **not verified for this project**. This does not mean OpenAI's separate native OAuth integration is unavailable globally.

The fallback is the implemented mode. It has no native callback handler, token store, cookie bridge, embedded WebView, client-supplied identity or shared service credential. A future native mode needs a separately verified client, App Link association, server token validation and account-linking design; do not enable it based on an Intent or a remote boolean alone.

## User flow

1. Open **CourseCompass** and tap **Continue with ChatGPT**.
2. The default browser opens the existing first-party `/signin-with-chatgpt?return_to=%2Flogin` route. With no default selected, choose from the installed generic HTTPS browsers.
3. Complete the normal Sites login. The existing login page confirms “You’re signed in” and links to the dashboard. Existing accounts and permissions apply there.
4. Return to the APK and use **Open my dashboard** to reopen the web workspace. The APK does not claim to know whether browser sign-in succeeded.
5. **Sign out in browser** opens the existing sign-out route only when explicitly tapped. App startup, cancellation and Back never sign the user out.

The browser owns all network traffic. The app requests no network, account or document permission. It opens only three fixed HTTPS first-party destinations, with no intent-supplied URL or identity input. Browser discovery uses a hostless HTTPS probe, then pins the browser package so a website-specific app cannot intercept login.

AndroidX Browser 1.8.0 is pinned because its AAR requires compileSdk 34 and works with this project's SDK 35 / AGP 8.7.3 toolchain. Browser 1.9/1.10 AAR metadata requires compileSdk 36 and AGP 8.9.1; that toolchain upgrade is outside this change.

## Build and automated verification

From `apps/coursecompass-sa`, with JDK 21 and SDK 35 available:

```sh
python3 scripts/check-native-policy.py
native/android/gradlew -p native/android :app:testDebugUnitTest :login:testDebugUnitTest :login:assembleDebug :login:lintDebug --console=plain --max-workers=2
```

APK: `native/android/login/build/outputs/apk/debug/login-debug.apk`.

The debug APK is for testing. It is separate from the practice APK and is not production release signing. The new workflow builds and uploads a testing artifact; it does not deploy or publish authentication.

The new module has 33 passing framework cases: 32 on SDK 28/35 and one API 26 minimum-version smoke test. They cover fixed destinations, explicit browser routing, Custom Tabs/plain fallback, multiple-browser selection, no-browser failure/retry, double taps, cancellation/return, recreation, ignored forged Intent data, clipboard recovery, sign-out intent, night resources and sensitive-permission/callback absence. The existing 16 practice Activity cases and 20 policy assertions remain separate regression checks.

## Device checks

Install on an authorized test device:

```sh
adb install -r native/android/login/build/outputs/apk/debug/login-debug.apk
adb shell am start -n za.co.docheng.coursecompass.login/.LoginActivity
```

Complete login with an authorized test account in Chrome, then repeat in Samsung Internet. Test Back before finishing, app recreation, already-signed-in dashboard access, disabled browsers, no default browser and explicit sign-out. Verify existing user data and permissions on the website without changing student records. Framework simulations and anonymous HTTP checks do not establish successful device/browser sign-in; record those results separately.

No production deployment or OAuth registration is needed to test this browser-only APK. Do not add a production callback or distribute a Sites bypass token to make native login appear to work.
