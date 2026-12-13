# Stage 12 · Private study reviews

## Limits of the candidate

The default registry labels shared_study_plan as a limited Ultra preview. Existing individual grants still apply. A published rule that holds the feature at Planned remains in force. A Free account can manage its own copies and receive a review under account_data_controls. The Free shortlist remains available. Administrator inspection uses a fictional copy and has no write access.

Do not release this candidate without checking the browser journey. The tests cover a built worker with synthetic accounts, a local database and isolated React state changes. They do not verify hosted authentication, browser layout, keyboard interaction or a production database. The profile is self-declared. The service does not verify a family relationship, age document or an adviser's credentials.

## Review flow

1. Start at /product?q=sharing. The reader signs in to /sharing/review and creates a one-use code. A replacement invalidates the previous code. A code expires after 15 minutes. There is no emailed invitation or public link.
2. The learner opens /sharing/create from Products or from a saved plan. Select one to four published courses. Institution and course are the only required fields. Campus, intake, a fixed planning label and an available public course source are optional. No text from the plan name, marks, private profile or documents is copied.
3. Check the preview. A current completed adult profile with storage consent is required for approval. Missing, under-18 and unresolved profiles get only a private preview. Check the code privately with the intended reader and confirm the exact selection and duration. The server rechecks the plan revision, profile, permission, unauthorised fields and one-time code before accepting a snapshot.
4. The signed-in reader sees the selected copy on /sharing/review. It expires after 1 hour, 24 hours or 7 days. Only the owner can revoke it at /sharing/manage, including after a downgrade. The service cannot retrieve a screenshot or downloaded copy.
5. The server rechecks access on each read. A visible reader tab normally refreshes every 10 seconds. It clears the copy on a failed request, when hidden or offline, at expiry, or after 20 seconds without a successful refresh. Browser scheduling can delay these updates. A reader who sees a stale copy can use Check for updates.

## Records and recovery

Migration 0017 adds study_review_codes and study_shares. Only a digest of each active code is stored. A completed share keeps the digest and last four characters. Up to ten unrevoked, unexpired shares count towards each party's limit, including copies whose permissions have changed. The owner can revoke those entries. Management shows up to 50 records, prioritising unexpired, unrevoked entries.

Editing a plan leaves the previous snapshot unchanged. Updates to profile, subscription or relevant grants may end access and require a fresh review. Removing the plan or profile deletes affected shares. Closing either account removes the connection. The owner's export includes retained outgoing snapshots and expiry. Incoming copies and review credentials are excluded.

To undo this unpublished change, restore the parent draft. If sharing is ever enabled, disable new approvals and stop recipient access before reverting. Invalidate pending codes and revoke outstanding shares. Preserve the additive tables and owner export and deletion behaviour until records have been handled under the applicable retention decision.

## Verification

Run npm run typecheck, build the site, then run npm test. The sharing.test.mjs suite exercises the built routes, APIs and account lifecycle. The sharing-client.test.mjs suite mounts the reader using a synthetic DOM and controlled responses. The tests use synthetic identities. They send no invitations.

For a browser pass use isolated learner, recipient and unrelated accounts. At 360 px, 390 px and desktop, check the Products entry, selection, preview focus, approval, code handling, refresh, revocation and the Free alternative. Repeat with keyboard navigation and reduced motion. Confirm there is no horizontal page overflow or unwanted focus loss and that a restored reader tab must recheck access.
