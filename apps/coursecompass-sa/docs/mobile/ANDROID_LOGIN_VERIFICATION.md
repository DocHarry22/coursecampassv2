# Android login implementation and verification

Date: 10 December 2026 (South Africa).

## Result and scope

Implemented the supported browser fallback as the separate Android `:login` app. The app starts existing Sites browser authentication and reopens the existing dashboard. It does not establish a native account session. No production authentication code, OAuth registration, Site audience, database schema, student profile or website source is changed or deployed. The authorized browser test performs ordinary sign-in to the existing account.

The existing `:app` offline practice module is unchanged. The new module has application ID `za.co.docheng.coursecompass.login` and can be installed alongside it.

## Native handoff verification

The official [mobile Sign in with ChatGPT guide](https://developers.openai.com/siwc/native-mobile) documents both direct HTTPS App Link callbacks and backend-issued single-use handoff codes. This is positive evidence that OpenAI supports native OAuth integrations generally. The [client-registration guide](https://developers.openai.com/siwc/request-client-id) requires the appropriate client, registered callbacks and review/access; it does not automatically grant a Sites owner control of a managed client.

[Sites' public integration contract](https://learn.chatgpt.com/docs/sites/data-and-connections) documents platform sign-in/sign-out and trusted server identity headers. A service bypass credential provides no visitor identity. The runtime integration guidance also reserves `/signin-with-chatgpt`, `/signout-with-chatgpt` and `/callback` for Sites, and restricts sign-in return paths to relative same-origin paths.

Read-only project inspection found a managed OAuth client ID, but the available Sites management API exposes no native callback registration or user-token handoff operation. The inspected application source contains no native OAuth exchange or handoff contract. The available management interface did not verify approval/callback control for native reuse. The existing browser sign-in was separately exercised successfully, as recorded below.

Conclusion: **native handoff is not verified for CourseCompass's current Sites integration**. It would be incorrect to conclude either that OpenAI has no native OAuth flow, or that the Site's existing browser client is ready to be reused by the APK. The explicitly authorized browser fallback is therefore the implemented mode. No speculative token bridge or separate identity provider is enabled.

## Source reconciliation

| Source | Commit | Inspection |
| --- | --- | --- |
| GitHub `DocHarry22/coursecampassv2`, `main` | `4ca34001ffbd998183b28255f0c6bce80620f868` | Clean source before the isolated development branch. |
| Sites source inspected initially, version 28 | `948ea2f3de670202f0f4fe2b56065ff938cc827f` | Opened as a separate read-only reference checkout. No push/save/deploy. |

The following files were compared byte for byte and match across both sources:

- `app/chatgpt-auth.ts`
- `lib/server-auth.ts`
- `db/schema.ts`
- `app/login/page.tsx`

The latest saved Site advanced to version 30 (`b130bbb3393d784ab88c21fa11feb462f4a50fa6`) during concurrent website work. A fresh read-only checkout confirmed that all four files above still match byte for byte. This task did not push to, save or deploy the Site.

The source commits differ elsewhere. Versions 28 and 30 are saved-source snapshots; neither is blindly treated as proof of deployed behavior. The current authentication source comparison and live checks are recorded separately. Read-only live HTTP checks below separately verify the observed production behavior.

## Implemented protections

- Three fixed HTTPS destinations on the real Sites origin: sign in, dashboard and explicit sign out. No Hostinger API proxy assumption.
- Hostless HTTPS browser discovery and explicit browser package targeting; a browser chooser is constrained to those candidates.
- Custom Tab with plain-browser fallback. No embedded WebView, injected identity headers, cookies, bearer tokens, shared secrets or direct private API calls.
- No native auth callback filter. Incoming Intent URLs, claimed tokens and signed-in flags are ignored.
- Browser opening, cancellation, resume and recreation never become a native signed-in state. Only a presentation flag records that the user opened the browser.
- Repeated taps are blocked while launching; errors restore controls and offer a public sign-in link to copy.
- Light/night resources, scrolling content, accessible status updates and touch targets.
- No changes to account resolution, email ownership keys, permissions, suspension, deletion or helper-grant restrictions.

## Live read-only checks

| Request | Observed result | Interpretation |
| --- | --- | --- |
| GET `/login` | 200 HTML containing the existing sign-in link | Public login page remains available. |
| GET `/api/v1/me`, no credentials | 401 JSON, `AUTHENTICATION_REQUIRED` | Anonymous callers are denied account data. |
| GET `/signin-with-chatgpt?return_to=%2Fdashboard` from a non-browser HTTP client | 403 plain text | This client could not complete the browser entry. This is not a successful sign-in or proof that a real browser is rejected. |
| Connected Brave browser, exact sign-in route returning to `/login` | Existing account selected on OpenAI; returned to CourseCompass `/login` with “You’re signed in” visible | Browser authentication and confirmation passed; no account/profile edits or settings changes. |
| Browser dashboard access | Existing incomplete-profile redirect reaches `/application-profile`; protected profile form is visible after a reload | Existing signed-in account access confirmed. A blank main area during the redirect was observed before reloading; this is a pre-existing website navigation issue, not introduced by the APK. |

The APK returns sign-in to `/login` because that confirmation passed without a reload. `/dashboard` remains a separate explicit action; its existing profile-completion redirect can require a reload. No forged identity headers were sent to production, and no student profile record was created or edited. Normal sign-in may update the existing account’s login timestamp.

## Automated checks

| Check | Final result |
| --- | --- |
| New browser-login framework tests | 33 passed: 32 cases on SDK 28/35 and one SDK 26 minimum-version smoke test; zero failures/errors/skips. |
| Existing practice Activity regression tests | 16 passed on SDK 28/35; zero failures/errors/skips. |
| Existing offline policy checks | 20 assertions passed. |
| Debug assembly | Passed with the checksum-pinned Gradle 8.9 wrapper, AGP 8.7.3, SDK 35 and JDK 21. |
| Android lint | Zero errors and zero warnings. API 27 navigation-bar styling is version-qualified; accessibility headings use ViewCompat. The Browser version suggestion alone is explicitly suppressed for the documented SDK/AGP compatibility pin. |
| APK signature | apksigner verification passed; v2 signature; Android debug certificate for testing. |
| Packaged permissions | AAPT reports no requested permissions, including no INTERNET permission. |
| Live browser sign-in | Passed using the existing account in Brave and the exact `/login` confirmation return. |
| Physical phone / full emulator / Samsung Internet | Not run: no ADB device was connected and no hardware-accelerated emulator was available. |
| Website test/build suite | Not rerun: no website/runtime source changed. Source/scope checks and live account checks are recorded separately. |

The existing practice source-target 8 compiler deprecation warnings are pre-existing. The new module compiles Java 17. Framework simulations are distinct from physical-device and live authenticated checks.

Local artifact bytes and SHA-256 are recorded in [`android-login-build.json`](android-login-build.json).

The new Android CI workflow runs the existing practice policy, both modules' framework tests, debug APK assembly and login lint. It uploads an APK/report artifact and contains no publishing or deployment action.

## Reproduction

From `apps/coursecompass-sa`, with JDK 21, SDK 35 and build tools 34.0.0:

```sh
python3 scripts/check-native-policy.py
native/android/gradlew -p native/android :app:testDebugUnitTest :login:testDebugUnitTest :login:assembleDebug :login:lintDebug --console=plain --max-workers=2
```

For installation and browser/device scenarios, see [`native/android/login/README.md`](../../native/android/login/README.md).

## Remaining boundaries

Do not label browser-only access as a signed-in native API session. Direct native login requires separate proof of client/callback control, supported identity validation and account linking, App Link association, policy/revocation semantics and device tests. Do not modify Sites' reserved routes, ship bypass credentials or change audience to bypass those requirements.
