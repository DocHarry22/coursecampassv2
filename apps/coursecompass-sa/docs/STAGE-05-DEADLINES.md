# Application dates · Stage 05

## Editorial scope

Use the protected content and verification workflow. The initial reviewed subset is in
`lib/deadlines/release.json`. Its 12 rows include 8 dated current windows, one rolling course,
one closed residence and one closed TVET window plus one unconfirmed TVET notice.
The source records themselves determine the count. The first read imports the reviewed
manifest once into content and verification tables in one transaction using a release
marker. The second manifest in
`lib/deadlines/tvet-review.json` has its own insert-only marker,
`dates-tvet-2026-12-13`. The Ellis Park announcement has no confirmed cut-off.
False Bay lists eight full programmes without closing days. Do not extrapolate to
the rest of either college. These notices add no current dates. No new tables or schedules. Do not delete the marker to restore an archived row.

Publish deadlines only after checking the provider-controlled notice, the exact programme,
campus, applicant group, intake year and any separate term. Keep the title, provider and
applicant labels consistent between records. Use a distinct category for residence. Set
`openingDate` and `closingDate` as ISO dates or null. Include `opensAt` or `closesAt` only for an
explicit time, with an offset and matching provider calendar day. Store an IANA timezone.
Default South African local time is Africa/Johannesburg. Use `rolling` only when the provider
says so. Never copy last year's deadline. A verified notice can confirm the absence of dates.

An active verified record and verified source are required. Newer data under review
does not replace a published observation. Correct a shifted date in the existing record
and verify the revision, or withdraw an obsolete observation under review. Distinct
published dates for the same scope become a conflict until reconciled. Don't resolve
a dispute by ordering sources by recency. Watch for naming variants, which need
editorial comparison. There is no fuzzy merge between providers or qualifications.

## Other sources

Published course intake records contribute only matching-year application evidence.
The weekly NWU source manifest yields a review artifact, never a publication.
Funding uses the published funding service. The bounded observations in
`lib/deadlines/funding-review.json` supplement exact provider listing IDs, window IDs,
applicant groups and funding years. A later provider review supersedes
undisputed observations. If linked official sources disagree, update the conflicting
evidence for the affected window after checking a definitive notice. A routine
change to the overall record cannot resolve a disagreement.
The Wits source-change flag holds three dates for manual review.
Check the official financial aid page under Application Dates. On 13 December
the regular registration assistance window ran from 7 December 2026 to
15 January 2027. The 48% to below 50% window was 15 to 27 January 2027.
Temporary accommodation was separate, 7 December 2026 to 31 January 2027.
No clock times were given. A failed monitor check leaves old evidence behind.
After a successful check, reload the funding review page, inspect the notice and
record the reason for the comparison decision. The action is tied to the displayed
check time. A reversion needs review too. Review each affected listing separately. Returning Funza
bursars have conflicting official notices. Keep them separate from first-time applicants.
A failed automated fetch is not a new date. Recent checks of the linked official
sources are independent of the monitor. Changed evidence blocks new opt-ins and
in-app events. Discovery rows and unresolved private reports never enter the board.

## Counts and recovery

Only currently dated opening, open and closing windows count. A confirmed close
alone is not proof of open applications. Exclude conflicts, closed, rolling, unknown
and overdue windows. Recheck within 45 days, or sooner under an existing
funding review rule. If reads fail or dedicated content exceeds the 500 row reader
limit, hide the count, retain the query and offer source links. Expand the bounded
reader before that volume. Filtering matches either dated endpoint in SAST.
Only a supported listing, applicant group and window ID are sent for a watch.
Existing filter subscriptions continue to work. This release adds no personal timers,
calendar export, outbound delivery or submission. Never submit an application during QA.

Run the production build before the Node suite. Use synthetic D1 data only. See
`tests/deadlines.test.mjs` for the pinned 13 December 2026 replay. If this saved
candidate is discarded, leave the current deployment alone. If reversing the stage
after a later release, preserve private records and grants. Keep window-specific
notification checks in place for existing watches or suspend delivery for those
watches pending review. Archive only this release's unedited seeds via editorial
controls if the previous application would otherwise display them.
