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

`native/android` contains an Android AutofillService proof of concept restricted to its own fictional PracticeActivity. It deliberately has no network permission or browser support. Android SDK/Gradle were unavailable, so there is no built APK or device-test result. Native Chrome integration still needs trusted-browser verification, recipient/form identification beyond the domain-only API, secure grant transport and actual device tests.

`native/safari/convert-on-macos.sh` supplies the Safari conversion entry point for the shared extension. Xcode conversion, signing, packaging and iPhone/iPad validation remain outstanding; no signed iOS app is claimed. Desktop support does not imply native Chrome, Firefox Android or Safari compatibility.

## Validation

TypeScript and production build pass. The full test suite passes **125 tests**, including 12 new companion tests. API tests execute persisted SQLite migrations and verify encrypted readback, owner isolation, source-only identity handling, permissions, wrong recipients/devices, expiry, revocation, one-use retrieval and real-profile/simulation separation. DOM tests execute the exact bundled extension fill engine against a parsed form and verify approved-only writes, preserved answers, hidden/password/duplicate-field rejection, changed forms, recipient mismatch and no submit event. PDF tests generate a genuine fillable fixture and verify draft values, existing-answer preservation and blocked-field rejection. Built Worker tests cover both simulation routes, private assistant rendering, authenticated snapshot creation/readback and cross-origin refusal.

The managed preview failed at startup with `uv_interface_addresses`. No browser visual QA, installed-extension workflow, Android APK or iOS device test is claimed. These are explicit release limits rather than inferred successes. Native application builds and a reviewed real-portal pilot remain necessary before advertising assistance beyond fictional practice.

The dependency audit reports zero vulnerabilities. No provider award rules, source-monitor schedule, learner application, email or production profile secret was changed. The Hostinger gateway continues to reach the same Site; do not deploy the repository's legacy app or parent hosting service.
