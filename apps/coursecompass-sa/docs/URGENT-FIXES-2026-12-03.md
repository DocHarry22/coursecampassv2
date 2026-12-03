# CourseCompass urgent audit remediation — 3 December 2026

## Maintained product

The current CourseCompass SA Sites source is the product baseline, originally
exported from commit 6473eafb0e49220e52076349971c4ebec2c98d22. It is mirrored into
`DocHarry22/coursecampassv2/apps/coursecompass-sa` for source review and recovery.
The original V1/V2 code and histories are preserved as migration references.
This is a source migration, not a merge of unrelated application histories.
Sites retains its own supported source/publish workflow; pushing GitHub alone
does not deploy this application to Sites or Hostinger.

## Completed code changes

- SA-01: role/scope grants require roles.write on both current and legacy routes.
  Account support cannot edit administrator accounts; status-only changes do not
  silently create roles. Self-lockout protections remain.
- SA-02: institution application list/count/read/create/update and audit data
  enforce the assigned institution. Missing assignments fail closed. Institution
  dashboards expose only their scoped summary; global legacy APIs are denied.
- SA-03/04: the course catalogue has 18 distinct labelled planning examples across
  six institutions. Counts derive from these records, pagination never repeats
  manufactured IDs, and zero saved items remains zero. Preset Jordan/activity,
  match percentages and course-level live application/deadline claims are removed.
- SA-05 mitigation: source cards expose check dates, and a 90-day editorial review
  policy flags stale checks in cards/API warnings. Historical verification dates
  are preserved. This does not claim the July sources have been reverified.
- SA-06 mitigation: remove sample personal tasks/events and fake calendar exports.
- SA-07: Wits/UP/UJ API aliases use the same institutional calculation engine as
  the source-linked calculator. Explicit demo methods remain labelled demos.
- SA-09 mitigation: newsletter records future interest and accurately says
  automated delivery is unavailable. It does not promise emails/reminders.
- SA-10/11 mitigation: unfinished translations disabled and labelled coming soon;
  empty social links removed; course search labels match its actual scope.
- SA-12: /api/v1/readiness probes storage with SELECT 1 and returns 503 without
  leaking diagnostics when unavailable; /health remains process liveness.
- Dependency remediation includes patched React/RSC 19.2.9, Next 16.5.0 and
  Vite 8.4.1 plus explicit vulnerable-transitive overrides. The lockfile is
  authoritative. Overrides require rechecking on future framework upgrades.

## Hostinger

The user-confirmed address is https://coursecampass.docheng.co.za/.
Inspection found only `default.php` in `public_html/coursecampass/`; the parent's
Node deployment is DoCHEngV2 and was not changed. A reversible PHP/.htaccess
gateway now redirects browser routes and queries to the maintained Sites origin.
Root navigation and an engineering course search were verified in the browser.
Default PHP remains as a recovery copy. See `deploy/hostinger/README.md`.

This is **not** an independent native Hostinger app deployment. Workers/D1 and
Sites identity still serve the app. A native migration needs a storage/auth
adapter, separate acceptance checks and an explicit deployment pipeline.

## Validation and limits

- TypeScript check, production Worker build and all 80 tests passed, including
  SQLite-backed institution isolation/role tests and built-Worker route tests.
- A final dependency audit is part of the release checks; retain its actual output
  rather than treating this document as proof of future dependency safety.
- Managed browser preview could not launch because the environment failed
  `uv_interface_addresses` during Cloudflare dev startup. No network/security
  bypass was attempted. Built-Worker rendered-route checks passed.
- No learner data migration, live privilege edits, password changes, repository
  archival, deletion or parent DoCHEng deployment was performed.

## Remaining product work

A verified production catalogue, canonical IDs across all catalogue families,
current intake/source revalidation, personal event/task CRUD, email delivery and
monitoring/backup drills remain. The mitigations above remove misleading claims;
they do not implement those larger features. V1/V2 retirement must wait for a
live-deployment/data inventory and migration acceptance.
