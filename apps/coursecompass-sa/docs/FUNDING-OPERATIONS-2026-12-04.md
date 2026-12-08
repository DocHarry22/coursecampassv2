# CourseCompass funding directory and operations

Release: `funding-2026-12-04-v1`. Public directory: `/bursaries`. Private learner tracker: `/funding/tracker`. On-device budget: `/funding/plan`. Global reviewer workspace: `/admin/funding`.

## Reviewed release

`lib/funding/release.json` contains 50 independently compiled research routes. Twenty have a limited source review and are initially published; thirty are staged, including policies whose current year or eligibility still needs confirmation. `sources.json` records 59 source entries, including historical and unavailable sources and the API assessment. A source count is not a completeness score. Exact qualification mapping is unknown until reviewed: `approvedProgrammeIds: null` never means all courses.

This release includes national bursaries, MQA continuation versus closed new routes, separate Funza new/returning windows, Wits registration/transitional accommodation, selected closed 2027 calls and current commercial loan information. Scope is not nationwide completeness. Internal NWU/UP/UJ awards whose current policies are unresolved remain staged. Source facts, access limitations, historical policy years, funding years, unknown documents and co-funding conditions remain visible.

The bounded release loader only inserts missing release records and evidence. It does not overwrite edits, restore archived data or create tables. Migration `0004_neat_infant_terrible.sql` adds funding applications, watches, notifications, source checks and discoveries. Sites applies migrations before the Worker; fixtures execute the real SQL. Existing runtime bootstrap code is retained for older tables, but the new migration-owned tables are not created during requests.

## Public behaviour

`GET /api/v1/funding` supports q, type, origin, institution, includeUnknown, coverage, group, field, status, page and pageSize. Results and totals use the same filter. Reads page through stored content beyond 500 rows; storage/validation failure returns 503, not an empty directory. Only content and evidence both marked verified and active can enter the public funding reader.

`GET /api/v1/funding/{id}` and `POST /api/v1/funding/matches` expose published records and explained checks. Matching never claims an award/credit decision. Known negative conditions are distinguished from missing information; provider-specific score rules are separate from admission APS. Canonical programme IDs and applicant windows are separate from funding years and entry intakes. Current exact approved course lists remain a review gap.

Opening badges use Africa/Johannesburg at read time; the open directory refreshes each minute. A future verified date needs no deployment to open. A close date alone cannot establish an open call. Unknown times have no exact countdown. An explicit closure overrides dates. Changed evidence or a source review older than 45 days suppresses an active badge pending review; expired deadlines remain closed. Automatic, invitation and credit routes use distinct actions. An official link click does not change a learner application status.

The tracker uses separate rows per learner, funding ID and applicant window. Status, submission reference, checklist, sponsor recognition, residence status and offered amount are independent. Reads, changes, removals, subscriptions and notifications are scoped to the authenticated account. Account export and deletion include the new data. No sensitive document upload or proxy is provided.

The budget is a user-entered scenario, not a provider quotation. Pending awards and loans do not reduce confirmed grants. Confirmed allocations cannot exceed entered component costs or published combined/component caps. Users must verify offer amounts, co-funding and accreditation. Registration instalments already within tuition must not be entered twice. Unknown caps are never represented as a verified zero or unlimited award.

## Source monitoring and review

`lib/funding/monitor.ts` checks at most 16 due sources per run, in groups of four with ten-second request timeouts and bounded HTML bodies. It fetches only URLs registered in the reviewed source bundle. Redirects are restricted to registered origins. Vendor API data is excluded. PDF policies, inaccessible sources and unknown redirected domains need manual review; there is no bot or access-control bypass. Most HTML sources are checked daily, selected near-term calls every six hours, and manual/error sources back off for a week.

The first successful fetch establishes a comparison baseline; it does not re-verify award fields. Meaningful page-text changes create a source review request. Funding-related links create deduplicated discovery candidates, preserving ATS query IDs. New links are not fetched or published automatically. Review new providers' official domains and reuse/access conditions before adding a new source adapter; the initial collector intentionally covers its registered official sources only.

Reviewers can edit/import a schema-validated funding JSON record, retain unresolved conditions, and save for review. Publishing requires the publish and verify permissions, a current checked date, limited publication level and a substantive review reason. Generic bursary editor/verification routes direct structured funding records to this workspace. Changes and publications use the existing audit/review records. Acknowledge source comparisons separately from reviewing affected award fields. Source acknowledgement does not refresh a programme's checked date.

### Public web discovery

Set `FUNDING_SEARCH_API_KEY` as a private Worker binding to enable Brave Search discovery. With only the key configured, the monitor verifies the connection and discards search results. Set `FUNDING_SEARCH_STORE_RESULTS=true` only after confirming the plan permits persistent storage of result URLs and titles. The funding monitor runs one rotating South African funding query per Johannesburg calendar day after a successful discovery pass. It searches recently indexed pages across providers and queues up to 20 results per pass. The freshness filter is a discovery signal, not an application date.

Candidates are pending discoveries attributed to `web-search`. Review the official provider, access conditions and application window before adding a URL to the monitored source bundle. Search results never trigger direct fetches to new domains, award edits or notifications. The saved run exposes the discovery status and number queued. A missing binding or a search failure leaves the registered source checks and alerts operational.

## Unattended writer and schedule

The Site declares the `mcp` capability and serves stateless JSON-RPC at `/mcp` with protocol 2026-07-28. `funding_monitor_overview` reads compact operational state. `funding_monitor_run` executes the bounded collector and persists opted-in, deduplicated in-app open/closing notifications. Both require global content administration identity; the writer additionally requires content-write or verify permission. Anonymous requests and learner/institution-scoped identities cannot run it. Site dispatch authenticates MCP callers; no credentials or user identity headers are embedded in source.

Intended cadence is every six hours at 00:15, 06:15, 12:15 and 18:15 Africa/Johannesburg. The connected Site plugin must be available to the cloud task. Verify the writer through that connection and inspect persisted source checks before claiming readiness. The schedule's actual saved status and first run are operational receipts, not facts implied by this code. Do not create a duplicate schedule. Scheduled runs must use the linked Site tools and must not publish changed requirements, guess annual dates, submit funding applications or redeploy the site.

## Verification and deployment

Run `npm run typecheck`, the Sites build helper, `npm test`, and `npm audit`. Funding tests cover persisted migration/release paths, 500+ records, no reseeding over edits, SAST transitions, new/renewal separation, missing qualifications, caps, account ownership, opt-in/deduplicated notifications, source changes and anonymous MCP refusal. Built-Worker tests render the directory/details and exercise the public API. Managed browser preview may fail with `uv_interface_addresses`; report that limit rather than changing app code to repair the environment.

The maintained GitHub mirror is `DocHarry22/coursecampassv2`, `apps/coursecompass-sa`. The confirmed Hostinger address `https://coursecampass.docheng.co.za/` is a route-preserving 302 gateway. `/bursaries`, `/funding/tracker` and `/funding/plan` therefore reach this same Worker/D1 application. Hostinger has no independent funding database. Do not deploy the legacy V2 app or modify the parent DoCHEngV2 Node service.

## Priority source gaps

Current internal-award policies at NWU/UP/UJ; approved qualification/SAQA and donor-university lists; 2027 NSFAS accommodation caps and full loan terms; Assmang Black Rock's conflicting acceptance-year/BEng wording; current Khumani/Kumba calls; residence accreditation and institutional external-sponsor procedures. Keep these staged or explicit until supported by current primary sources. The commercial API assessed in the research is not used: its standard terms restrict competing bursary aggregation and bulk redistribution.
