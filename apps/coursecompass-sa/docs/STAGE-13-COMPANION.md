# Stage 13 · Application practice and device support

This candidate supersedes the pairing instructions from 4 December. It adds no live provider integration, native platform release, schema change or scheduled task.

## Test only

Open /product?q=assistance and /product/devices. Use synthetic data only.

| Surface | Scope in this revision | Evidence and limitations |
| --- | --- | --- |
| Free course and funding forms | No sign-in or extension. Manual entry remains available. | Built page and form engine tests. No live browser result. |
| Phone or desktop web review | Pair a single tab for up to 10 minutes. Select fields, approve, then confirm the copy in the fictional tab. | React, synthetic DOM, real route modules and in-memory database. No installed mobile browser, native handoff or visual layout result. |
| Chromium and Firefox test extension 0.3.0 | First-party fictional course or funding page on the configured CourseCompass site only. | Compared both ZIPs with source. Simulated browser APIs exercised the popup, bridge, background and form engine with the built worker. Chrome, Edge and Firefox installation and behaviour remain unverified. |
| Offline Android practice 0.3.0 | Own PracticeActivity only. No provider, browser, account or network integration. | Rechecked APK digest and 20 Java policy assertions. The earlier build records 16 Robolectric checks on SDK 28 and 35. No emulator or physical installation. |
| Safari, iPhone and iPad | Manual fallback. Native integration is unverified. | Conversion script only. No Xcode build, signed extension, simulator or device test. |
| All real providers | Guided preparation only. No portal is approved for transfer. | The real-fill feature remains Planned. Tests reject real snapshots and unrecognised targets. No external provider tests or submissions. |

The default registry keeps browser pairing and mobile review in limited Ultra preview. Mobile requires access to browser pairing, which depends on Free practice. Published restrictions, individual entitlements and account checks still apply. Administrator inspection cannot pair or transfer. Owners can revoke after a downgrade. The mobile tab does not provide a way to send information to another device.

## Review procedure

1. For browser tests, use an isolated test profile with the matching 0.3.0 ZIP. The helper is tied to the configured CourseCompass origin. Start pairing from the popup. The two-minute request contains a random device ID in the URL. Check the matching ID and decline any unexpected request. The key is exchanged using the first-party bridge. Pairing alone transfers no answers.
2. For mobile review use /applications/assistant?view=mobile. Pair the current tab, then choose a fictional sample. Decline, cancel a selection, cancel a pending approval and try an interrupted return. Leaving this view clears the mobile session locally and attempts to revoke it on the server. A lost request may leave a session listed until expiry. Review and revoke it under My plan.
3. Confirm only the selected fields. Each permission expires at the earlier of five minutes or the pairing deadline. Approving a new selection invalidates older pending approvals on the same device. A browser popup inspects available labels and occupancy without retrieving answers. Only eligible empty fields can be selected. Preview and confirm separately for each page.
4. The server matches device, current plan access, consent version, current fictional channel, exact target, fingerprint and permitted keys. A mobile copy also needs the original signed-in account. The conditional database update permits one retrieval. Interrupted delivery needs fresh approval. Existing values are preserved and no submission is attempted. An approval receipt does not confirm a successful transfer.
5. For a real institution or funder, use guided preparation. Keep credential entry, verification, personal declarations and submission on the provider site.

## Reproduction

Run npm run typecheck, build the site and run npm test. Stage-specific tests live in tests/assistance*.mjs. Run python3 scripts/check-companion-packages.py to check both bundles and the APK. Use the Java policy test under native/android/policy-test with the offline PracticePolicy class. Do not infer browser or device support from these results.

Before a release, repeat on installed browsers and supported physical devices. Check the 360 px, 390 px and desktop layouts, keyboard focus, reduced motion, switching tabs and interrupted transfers. Do not enable real transfers on this evidence.

## Rollback

Restore the v57 draft while this version is unpublished. If activated later, pause both preview features and invalidate outstanding helper permissions and pairings before reverting the site and packages together. Keep saved application plans and user entitlements. Do not re-enable a client that caches approved values without a fresh server check.
