# Published catalogue pilot — 4 December 2026

This records the original six-offering release. For the current 26-offering,
four-university catalogue, see [the engineering expansion](CATALOGUE-EXPANSION-2026-12-04.md).

## Release contents

The maintained app now reads one published D1 catalogue for the main courses page,
search, programme detail pages, account programme choices, tracker validation and
published-catalogue academic comparisons. Existing bookmarked demonstration links
are retained as historical planning references; they are not counted as published
offerings. `/programmes` redirects to `/courses`.

The initial catalogue is the six BEng fields explicitly listed in NWU's 2027
prospectus: Chemical; Electrical and Electronic; Computer and Electronic;
Mechanical; Industrial; and Mechatronic Engineering. The Electromechanical intake
candidate remains inactive and pending verification in the protected content tools.
The broader faculty/yearbook listing is not silently treated as a confirmed intake.

Public source facts were checked on 4 December 2026. Original short descriptions
are used, not copied prospectus prose or university branding. The app does not
claim institutional endorsement, an approved individual fee quotation, a verified
current application code, or guaranteed admission.

## Data and initial population

`lib/catalogue/pilot.json` is the reviewed release bundle. It separates offering
and programme IDs, historical identifiers, academic rules, application observations,
fee evidence/scenarios, and sources by field group.

`ensurePilotCatalogue()` performs a bounded, idempotent data bootstrap into the
existing `content_records`, `verification_records`, `platform_settings` and
`audit_logs` tables. It runs when the published catalogue is first requested.
The public request accepts no content or release parameters. The bundle inserts
six records, an unpublished candidate and a release marker in one D1 batch.
`INSERT OR IGNORE` plus provenance checks protect existing records. After the
marker exists, reads never reseed or overwrite editorial changes, archive choices
or deletions. No schema migration or learner-data backfill is part of this release.

The bootstrap is data loading outside migrations. No new table is created during
catalogue requests. Database errors return a safe unavailable response; they never
cause the app to pretend that an example catalogue is production data.

## Publication and editorial changes

Both the content and its evidence must have verified status, and the content must
be active. Malformed published payloads fail closed. The protected course resource
and import model retain typed catalogue fields; edits become pending verification
and leave the public dataset until reviewed. Canonical offering IDs are stable on
edit and supported by imports. A programme ID resolves to its pilot offering.

To add an institution, prepare the same payload shape with authoritative sources
and intake-specific rules. Use the protected import/review workflow. Do not simply
append unverified rows to the release bundle or reuse another institution's APS.
The existing admin validation checks nested catalogue payloads. The private-data
and institution permission boundaries from the urgent-fix release remain in force.

## Public contracts

- `GET /api/v1/catalogue/programmes`: published offerings, true total, page,
  pageSize (maximum 100), totalPages and nextPage. Supports q, field,
  qualification, aps, mode, duration, sort, institution and intake filters.
- `GET /api/v1/catalogue/offerings/{id}`: a published offering or stable programme
  alias. Drafts and the unresolved intake candidate are not returned.
- `POST /api/v1/eligibility/check`: explained comparison of a selected offering
  against valid unique subject marks and qualification/bachelor-entry context.
- The programme-matching API uses published offerings and respects route,
  institution and province preferences. Career/alternative-route ideas remain
  labelled exploratory material.

Server-side reads page through D1 rather than silently limiting the dataset to
500 records. The browser catalogue reader follows nextPage and rejects invalid
pagination. Course pagination and statistics derive from published records.

## Academic and fee semantics

NWU's formal 2025 Admissions Policy takes precedence over guideline summaries.
Its compulsory-subject-plus-next-best APS method is retained, with the difference
from the prospectus's six-best-subjects summary exposed in the explanation. The
policy was rechecked for this release. Exact subject thresholds, actual language
identity, bachelor-entry status, missing information and source-review age are
checked separately. Unsupported school systems require assessment rather than a
claimed pass. No probability of admission is invented.

The learner-facing marks checks run locally on the device after fetching public
programme data. They do not upload marks or create an application. The optional
server API accepts marks for an explicitly requested calculation and does not
persist them. Saving/tracking requires the existing account authentication and
preserves ownership checks.

The published 2026 NWU Engineering category estimate is R70,344.99. The displayed
2027 range R73,862.24–R77,379.49 is an explicit CourseCompass 5–10% uplift scenario,
not an approved 2027 fee. Study-year/applicant/inclusion limits are visible; living
costs are not implied. Current codes remain unknown; 2026 codes are labelled
historical. Applications were closed when checked; no next-intake dates are guessed.

## Source monitor

The root GitHub workflow `catalogue-source-review.yml` checks the explicit six-URL
NWU manifest weekly, Monday 05:17 UTC / 07:17 South African time, and can be run
manually. `scripts/check-catalogue-sources.mjs` accepts only HTTPS NWU destinations,
checks PDF signatures and expected HTML content, and normalizes HTML before
fingerprinting. It writes a review artifact, never a programme update or publication.
The workflow has read-only repository permission and no school/app credentials.

The baseline stores reviewed source fingerprints, not copies of prospectuses.
Changed/unavailable sources and missing baselines require review. Review the
artifact, check the evidence, then submit editorial updates through the protected
workflow. Approval of a new baseline is a separate review; never automatically
accept a changed hash as proof that admissions data is accurate.

## Hosting and rollback

Sites remains the app runtime and D1 owner. GitHub main mirrors the maintained
source under `apps/coursecompass-sa`; a GitHub push alone does not publish Sites.
The Hostinger address https://coursecampass.docheng.co.za/ still redirects to
https://coursecompass-sa.thletsholo2.chatgpt.site/. Its 302 and Location header were
rechecked on 4 December 2026. The parent DoCHEngV2 deployment is untouched.

Rollback the Site version to restore code. The additive catalogue rows and release
marker can remain for recovery; do not delete learner records. To hide a programme,
archive/deactivate it through the protected editorial workflow. A release read will
not resurrect it. Disabling the initial release requires a source change or a
reviewed operational change, not removal of its marker alone.

## Validation and known limits

Validation covers the real SQLite SQL paths, one-time bootstrap, draft/evidence
publication gates, persistence of edits and archives, reads beyond 500 records,
APS/subject/language/certificate conditions, alias IDs, saving/tracker ownership,
API filters/pagination, and rendered Worker detail pages. All 89 tests pass,
along with TypeScript checking and the production build. The dependency audit
reported zero vulnerabilities on 4 December 2026.

Managed visual preview could not start because the environment failed
`uv_interface_addresses` inside the Cloudflare dev plugin. No environment/network
bypass was attempted. The production Worker is built and tested through its fetch
handler; physical mobile and interactive browser QA remain a verification limit.

This is one intake-specific pilot, not a national catalogue. Further institutions,
new intake codes, real programme-specific quotations, source-use agreements where
required and partnership work remain separate research/review packages. No paid
API was purchased and no third-party application was submitted.
