# Application companion implementation — 4 December 2026

## Released scope

The single guided Apply flow links to `/applications/assistant`. Account-owned application plans contain an AES-GCM encrypted snapshot of the private profile, one selected academic result set, ordered programme choices, source-profile version and contextual funding answers. The learner confirms programme codes/rankings and result choice; financial answers record household definition, period, gross/net basis and fresh confirmation. Residence preferences do not imply funding or a booking. Plans do not mutate the profile or an existing external application.

This release implements assisted filling against **fictional practice portals only**. It must not be represented as validated autofill for any actual institution. Every real portal retains guided continuation. Real snapshots are useful for preparation and local PDF drafting, but the server rejects their release to a simulation helper.

## Try it

Open `/applications/simulation?kind=course` or `/applications/simulation?kind=funding`. These installation-free responsive exercises use only fictional data, preview individual fields, preserve nonempty answers, and provide two pages with a manual final declaration. The practice reference is visibly fictional. No real application is sent. Practice form entries remain in page memory; the in-memory upload control sends no files.

For the extension/server flow:

1. Sign in at the platform URL and open `/applications/assistant`.
2. Download the matching Chromium or Firefox test ZIP, extract and load it through browser developer/test-extension settings. These are test packages, not store-listed releases. Temporary Firefox installation needs the browser's developer workflow; Firefox Android packaging/distribution still requires validation.
3. In the helper popup choose Pair this session. Approve that pairing only if you initiated it yourself.
4. Create a fictional course or bursary snapshot, select it and explicitly choose the paired helper.
5. Select the fields and approve their release. A single-use five-minute grant is sent to the helper; the permission itself has no private field values.
6. Open the approved practice page from the helper. Preview, select fields and approve filling in the popup. Existing values remain untouched. Return for a new grant when needed; never claim the helper submits.
7. End the helper session and revoke it on the website. Session state is memory-only. Closing the popup clears its local preview; browser restart clears stored helper credentials. Revocation prevents future retrieval and cannot recall data already retrieved or written.

The extension is bound to `https://coursecompass-sa.thletsholo2.chatgpt.site`. Hostinger forwards to this platform address. No all-sites or cookie permission is requested. Temporary activeTab access drives filling; a first-party content script handles explicit approvals on the assistant page. Chrome and Firefox packages have different background manifests. Browser installation and extension UI were not tested in a real browser in this environment.

## Permission and storage design

Migration `0006_hot_tinkerer.sql` adds companion plans, devices and grants. Device keys and grant tokens are random 256-bit values; only hashes are stored server-side. Snapshot encryption reuses the existing server-held profile encryption configuration with a separate authenticated-data prefix; do not rotate the key casually. No extra secret or public encryption key is introduced.

The normal authenticated owner approves pairing and grants from the exact same origin. Helpers redeem with an explicit device bearer key and a single-use token, without cookies or copied Site authentication headers. Grants bind owner, device, snapshot, reviewed adapter, exact destination and field set. Consumption is atomic and checks expiry/revocation. Cross-origin browser access to redemption requires these credentials. Real profile data cannot pass the simulation-only gate. Grant rows retain field names, adapter version, consent version and timestamps, not answers or browser screenshots.

Only approved semantic fields are eligible. Identity numbers, passwords, OTPs, bank details, sureties, credit consents, signatures and final submission are outside the helper. Course choices require explicit confirmation; income requires a complete definition/period/basis and confirmation. Marks are snapshotted from the owner's chosen saved result set, but no subject-mark autofill mapping is enabled. No APS-to-marks inference exists.

Deleting the private profile removes its companion snapshots, paired devices and permissions. Account deletion includes the new tables. Data export includes decrypted owned snapshots and device metadata, never helper secret hashes or tokens.

## PDF preparation

A learner can choose a local official PDF template, inspect supported editable field names, map selected snapshot values and approve a draft download. pdf-lib runs in the browser; the document is not uploaded to CourseCompass. Existing answers are preserved, unsupported/blocked fields are rejected, dropdown values must match exact options, and XFA or oversized templates fail with a manual fallback. The learner must check the template's authenticity and every drafted answer, sign where required and submit themselves. No signature, eligibility decision or PDF-based submission is automated.

## Native delivery boundary

`native/android` contains an Android AutofillService proof of concept restricted to its own fictional PracticeActivity. It deliberately has no network permission or browser support. The continued release includes a built, debug-signed practice APK, a pinned Gradle wrapper and successful lint/signature verification. Device and emulator tests are still outstanding. Native Chrome integration still needs trusted-browser verification, recipient/form identification beyond the domain-only API, secure grant transport and actual device tests.

`native/safari/convert-on-macos.sh` supplies the Safari conversion entry point for the shared extension. Xcode conversion, signing, packaging and iPhone/iPad validation remain outstanding; no signed iOS app is claimed. Desktop support does not imply native Chrome, Firefox Android or Safari compatibility.

## Validation

TypeScript and production build pass. The full test suite passes **128 tests**, including 15 new companion tests. API tests execute persisted SQLite migrations and verify encrypted readback, owner isolation, source-only identity handling, permissions, wrong recipients/devices, expiry, revocation, one-use retrieval and real-profile/simulation separation. DOM tests execute the exact bundled extension fill engine against a parsed form and verify approved-only writes, preserved answers, hidden/password/duplicate-field rejection, changed forms, recipient mismatch and no submit event. PDF tests generate a genuine fillable fixture and verify draft values, existing-answer preservation and blocked-field rejection. Built Worker tests cover both simulation routes, private assistant rendering, authenticated snapshot creation/readback and cross-origin refusal.

The managed preview failed at startup with `uv_interface_addresses`. The two published web practice flows subsequently passed real-browser interaction checks, described below. Installed-extension workflow and Android/iOS device tests remain unverified. These are explicit release limits rather than inferred successes. Native device validation and a reviewed real-portal pilot remain necessary before advertising assistance beyond fictional practice.

The dependency audit reports zero vulnerabilities. No provider award rules, source-monitor schedule, learner application, email or production profile secret was changed. The Hostinger gateway continues to reach the same Site; do not deploy the repository's legacy app or parent hosting service.

## Continued verification and fixes

The published version 24 completed both practice journeys in the cloud Chrome browser on 4 December 2026. In the course journey, eight first-page values filled while a manually entered surname remained unchanged; the second page filled the approved programme, campus and intake and waited for the learner's review before the fictional receipt. The funding journey filled nine first-page fields and its defined annual gross household income, then waited for final review. Both ended with DEMO-ONLY-001 and no real provider application. This verifies the installation-free web practice in a real browser; it does not validate an installed extension or a native device.

The helper popup now binds its preview to the current grant and paired device. New permissions, a cleared session or a changed recipient require a new preview; pairing clears the old preview. The approval bridge rejects non-finite expiry dates. Three additional tests execute the bundled popup and bridge with browser API mocks, including retrieval, explicit consent, existing answers and stale-context rejection. The full web suite now passes **128 tests**. Practice field labels use plain learner-facing names.

The native practice app now has separate course/funding pages, consent before exposing fields to autofill, existing-answer preservation, manual final review, safe system-bar spacing and a link to the real CourseCompass guide. The independent Java policy checks pass **20 assertions**, covering allowed activity identity, supported fictional fields and refusal of passwords, OTPs, bank data, declarations and unknown fields. Run them with `python3 scripts/check-native-policy.py` using an installed JDK.

The Android build passed `assembleDebug` and `lintDebug` with zero lint errors. Its v2 APK signature was verified with the Android SDK's apksigner; the manifest declares no requested permissions. The APK, SHA-256 file and build metadata are downloadable under `/companion/`. It is debug-signed for testing and has not run on a phone or emulator. The SDK/Gradle tools were installed from official distributions with checksums checked; caches and private signing material are outside Git. Gradle wrapper distribution integrity is pinned in source.

## Practice completion and Android framework validation

The web practice now retains manual answers between its two pages, provides a Back control, lets the learner switch to manual completion and displays an answer summary at review and receipt. Editing an answer resets final-review acknowledgement. Only recognised text fields enter the memory-only summary; files, identity numbers, passwords and unknown fields are excluded. Two added state tests bring the web suite to 130 passing tests.

Android framework testing uses Robolectric 4.18.1 with the actual PracticeActivity, resources and manifest. The initial screen-recreation test exposed an answer-loss bug. The fix preserves page and manually entered answers in Android instance state, restores them after recreation, resets consent, retains choices on Back and shows a separate fictional receipt. It never changes the reusable CourseCompass profile. Device/emulator execution and real institution-browser integration remain separate validation requirements.

The rebuilt 0.3.0 native release passes **16 Android-framework cases**: the eight flows run on SDK 28 and SDK 35. It also retains the 20 independent policy assertions. The practice download is updated in the assistant workspace. This is Android framework simulation coverage, not a claim of physical-phone or full-emulator verification. Real-portal helpers and signed iOS distribution remain outside this validated practice release.
