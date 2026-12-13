# Stage 07 — Mark changes and backup plans

**CourseCompass SA · Stage 07 of 14 · 13 December 2026 (SAST)**

This document describes the implementation in the Stage 07 review candidate. It is a source and verification guide, not a release acceptance certificate. The final build, complete automated suite and browser results belong in the release evidence produced for the saved candidate.

Implementation started from saved **v51**, commit `e3907322ff3ac9460c1ec518b24ba30906df672f`, which includes Stage 06 and the v50 deadline follow-up. Before saving this candidate, a concurrently saved **v52**, commit `d2c7acc6b2d90c6aa25f55440a9890338bb6c233`, was discovered and incorporated. The final candidate therefore uses **v52 as its immediate predecessor** and preserves its existing Stage 08 affordability work. This stage implements Stage 07; it does not claim authorship or completion of the concurrent Stage 08 work. The stage instruction requires a **saved, unpublished candidate**. It does not authorise production deployment, live plan publication, changes to schedules, external messages, checkout activation or application submissions. The production baseline at the start of this stage was v44, commit `31fbec4311cc2fdbc355f1e7dccd5143c4e80d97`.

## Reconciliation of the saved predecessor

v52 adds the independently gated `funding_comparison`, `total_cost_comparison` and `residence_comparison` releases and their existing affordability modules. Those modules are retained. Shared registry, Product, navigation and acceptance expectations were reconciled so that these three releases and the three Stage 07 scenario releases coexist. The immutable v44 reference and the v51 comparison reference remain unchanged.

The combined default catalogue contains 49 stable IDs. All eight Plus additions are now available: two course/intake comparisons, three scenario tools and the three previously saved affordability tools. Default allowed totals are Guest 17, Free 25, Plus 33, Pro 33, Ultra 36 and Inspection 36. The original v44 check therefore matches **39 of 47** rules: five comparison releases and three scenario releases differ from that historical snapshot. Products retains the affordability group and adds the three scenario cards, producing 20 task groups and no remaining planned Plus additions. These counts are independently asserted in the reviewed fixtures, not derived from the implementation under test.

## Implemented scope

| Stable feature ID | Default minimum | Candidate route | Operation |
|---|---|---|---|
| `subject_scenarios` | Plus | `/scenarios/marks` | Compare a baseline mark copy with a hypothetical copy against one to four published offerings. |
| `pathway_alternatives` | Plus | `/scenarios/routes` | Explore related published routes with entry checks, filters and explicit evidence gaps. |
| `planning_scenarios` | Plus | `/scenarios/plans` | Save, restore, rename, duplicate, update and deliberately remove private plans. |

The three capabilities have independent release and entitlement checks. None depends on course comparison, intake comparison or either of the other scenario features. An eligible learner can use a single course even when the comparison tool is unavailable. A specific feature grant unlocks only that feature; it does not implicitly grant the other scenario operations.

The default candidate registry marks these three implemented capabilities available. A previously saved policy that deliberately holds them as planned remains valid and continues to block them. Plan edits cannot exceed the code-supported release ceiling. Account benefits, effective policy changes, paused releases and access outages use the existing server decision path.

Authoritative implementation files: [feature registry](../lib/learner-features.ts), [policy](../lib/access/policy.ts), [policy validation](../lib/access/registry.ts), [destinations](../lib/access/directory.ts), [scenario pages](../app/scenarios/[kind]/page.tsx), [scenario catalogue API](../app/api/v1/scenarios/[kind]/route.ts).

## Mark workspace

The workspace can start from a saved academic profile, manually entered marks or the visibly fictional Mathematics example of **59% to 60%**. A profile is read for its authenticated owner and copied into detached objects. Applying a baseline creates separate baseline and hypothetical copies; editing the latter never updates `academic_profiles`.

The learner can change whole-percentage marks, change a subject, add or remove hypothetical subjects, identify languages and confirm the qualification and bachelor’s-entry context. The editor rejects invalid percentages, unknown subjects, duplicates, incompatible Mathematics choices and duplicate identified home/additional languages. Up to 14 subjects are supported. An incomplete but non-contradictory set may explain missing evidence; it does not become a complete score.

For each selected course the results show the baseline assessment, hypothetical assessment, score change on that institution’s scale, changed requirement result and first blocking condition. The engine checks subject floors separately from the total. A higher total can therefore remain below a required subject floor. A capped method can correctly show no score change. Missing or mismatched methods, stale evidence, unsupported qualification systems and provider-assessed trades stay unconfirmed.

The fictional 59% to 60% example illustrates a possible subject-floor transition. It does not promise that an actual course becomes eligible, that the full APS is sufficient, or that admission follows. The result also displays remaining gaps and the provider source.

### Working-copy behaviour

- **Reset to baseline** restores the hypothetical values from a fresh copy of the baseline.
- Starting a different baseline requires an explicit apply action. Partially editing the baseline form does not silently replace the active copy.
- An empty hypothetical percentage is invalid; it is not converted into a zero mark.
- Moving from mark changes to alternatives keeps the in-memory copies. The alternatives panel identifies whether it uses baseline or hypothetical marks and provides an explicit switch.
- The plan panel is shown only when `planning_scenarios` is independently allowed. Including mark copies is optional at save time.
- Unsaved marks remain in component memory and clear on navigation/reload. Only public offering IDs may appear in a scenario URL. Private marks and plan contents are not added to query parameters or comparison-tab storage.

The APS calculator retains its existing Free operation and links to the gated scenario capability. The comparison page offers the three independently gated next actions. Neither entry point transfers private marks through a URL.

Implementation: [workspace](../app/scenarios/Workspace.tsx), [reused baseline form](../app/compare/MarkForm.tsx), [scenario engine](../lib/catalogue/scenarios.ts), [comparison rules](../lib/catalogue/comparison.ts), [institution calculation model](../lib/catalogue/model.ts).

## Related routes and evidence boundaries

The alternatives engine consumes the existing published catalogue and the same programme, campus, intake and score-method checks as comparison. It does not create speculative programme records. The first selected offering is the reference; an explicit field filter may select a different field. Without that override, matching uses the same field and the bounded engineering/artisan relationship described in the code.

Learners can filter by province, study mode, field and maximum tuition estimate. Results retain their programme, campus, intake, mode, academic gaps, sources, application state and fee assumptions. An alternative can be useful while still failing a recorded floor; the result explains that gap. Suggestions are separate entry routes, not transfer or articulation agreements.

### Current supported scope

The inherited reviewed catalogue has **38 published offerings, all for 2027**, including **two artisan routes requiring provider assessment**. It does not provide verified extended-programme coverage for this release. The two artisan entries can be suggested with their provider entry conditions, but no automated academic pass or unverified mark floor is assigned to them. General provider information and prospectuses remain available for routes awaiting verification.

This stage does not refresh or expand the admission catalogue. The underlying source dates and per-offering confidence remain visible. The check must retain the exact scope of the reviewed programme, campus, year and method rather than applying an institution-wide method to a different offering.

### Costs

The tuition limit uses a current published amount/range or a labelled planning range for the relevant intake. For a range, its upper amount must fit the entered limit. Unknown amounts are excluded while a tuition limit is active. A missing fee is never treated as zero.

A “lower recorded cost” result requires published, non-estimated figures on the same recorded year, fee scope and inclusions, with the alternative’s upper amount below the reference’s lower amount. Estimated uplifts are not identified as verified savings. Living expenses, accommodation, funding awards, final quotations and a complete funding gap remain outside the Stage 07 alternative-route calculation. The separately implemented affordability tools inherited from v52 are preserved and retain their own scope and access checks. A saved **lower-cost** plan is a learner-selected purpose label, not a cost certification.

Sources: [published catalogue](../lib/catalogue/server.ts), [reviewed study routes](../lib/catalogue/study-routes.ts), [alternative matching and comparable-cost rules](../lib/catalogue/scenarios.ts).

## Read-only scenario input API

All endpoints use the existing response envelope: `{ok:true,data,meta}` for success and `{ok:false,error:{code,message},meta}` for failure. Responses and pages are private and non-cacheable; see [Worker headers](../worker/index.ts).

| Request | Required feature | Success data |
|---|---|---|
| `GET /api/v1/scenarios/marks` | `subject_scenarios` | `{selected: Selection[]}` |
| `GET /api/v1/scenarios/routes` | `pathway_alternatives` | `{selected: Selection[]}` |
| `GET /api/v1/scenarios/plans` | `planning_scenarios` | `{selected: Selection[]}` |
| Any of the above with only `?profiles=1` | The route’s feature plus `academic_profile` | `{profiles:[{label,subjects}]}` for the current owner; `[]` in inspection. |

`Selection` contains the published offering and its `hold` reason, if any. No query returns the available published selections. Repeated `offer` parameters select up to four distinct public offering IDs; one selected course is supported. Duplicate IDs, extra query fields, overlong IDs and private mark inputs in the query receive `422 INVALID_SELECTION`. A requested offering that is no longer published receives `409 OFFERING_CHANGED`.

Guest requests require sign-in (`401`). Accounts without eligible access receive `403`. A planned policy remains blocked with the existing `PLANNED` code. An access/catalogue outage returns `503`; the UI offers a retry and retains its current working entries. This API does not write profiles, favourites or private plans.

## Private plan contract and lifecycle

Plans are stored in `planning_scenarios`, keyed by UUID and authenticated `owner_id`. A plan contains its name, purpose, revision, selected offering snapshots, optional baseline/hypothetical marks and creation/update timestamps. The client cannot supply an owner. Reads, updates, duplicates and removals scope their database lookup to the authenticated owner.

### Payloads

`PlanInput`:

```ts
{
  name: string;                         // trimmed, 1–80 characters
  kind: "preferred" | "backup" | "lower-cost";
  offeringIds: string[];                // 1–4 distinct published offering IDs
  baseline?: Marks | null;
  scenario?: Marks | null;
}
```

`Marks` contains `subjects` with recognised subject IDs and whole percentages from 0 to 100, optional subject/language labels, optional `qualificationSystem` (`""`, `"NSC"`, `"IEB"` or `"Other"`) and optional `bachelorsEntry`. Payloads use strict object schemas. The existing JSON reader also enforces the 128 KiB request limit.

| Method on `/api/v1/me/planning-scenarios` | Input | Result |
|---|---|---|
| `GET` | None | `{plans,preview,limit:20}` for the owner. Inspection returns an explicitly fictional plan where a published choice exists. |
| `POST` | `PlanInput` | Creates a plan at revision 1; `201 {plan}`. |
| `POST` | `{duplicateId,expectedRevision,name}` | Creates a separate copy at revision 1; `201 {plan}`. |
| `PUT` | `PlanInput` plus `{id,expectedRevision}` | Replaces that owner’s plan fields and increments the revision; `200 {plan}`. |
| `PATCH` | `{id,expectedRevision,name}` | Renames the plan and increments the revision; `200 {plan}`. |
| `DELETE` | `{id,expectedRevision,confirm:"REMOVE PLAN"}` | Deliberately removes that plan and its saved mark copies; `200 {deleted:true}`. |

Each owner may have up to 20 plans. The create/duplicate quota checks are in the insert statements. Mutations require an authenticated account, eligible `planning_scenarios` access and the same-origin request context. Inspection cannot write.

The optimistic revision check is part of the database mutation. A stale tab receives `409 VERSION_CONFLICT`; it does not overwrite the current plan. The UI preserves the working draft and asks the learner to reload the saved list and open the current version. On an uncertain network result, the UI asks the learner to reload before repeating the write.

Other relevant failures are `404 PLAN_NOT_FOUND` for a missing or another owner’s plan, `409 PLAN_LIMIT`, `409 OFFERING_CHANGED`, `422 INVALID_PLAN`, `422 CONFIRMATION_REQUIRED`, `403 ORIGIN_MISMATCH` and `503 PLANS_UNAVAILABLE`.

### Removed programmes

Saved choices retain the offering ID, name, institution, campus and intake year from the saved snapshot. Reading a plan adds a current `available` flag. A removed programme remains visible by name and is not silently substituted. Restoring a plan removes unavailable offerings from the working catalogue view and displays an explicit removal action.

Renaming or duplicating an old plan can preserve an unavailable choice visibly. Creating or fully updating a plan requires all selected offerings to be published; the learner must deliberately remove or replace an unavailable one first. Removing a whole plan uses a two-step UI confirmation and the server confirmation string.

### Preservation, downgrade and account controls

Hypothetical editing and plan writes do not modify `academic_profiles` or Free `favourites`. Expiry or downgrade blocks the paid planning operation but retains its existing records. The Free shortlist remains separately accessible. Restored eligible access can read the retained plans again.

The existing Free account data export includes private `planningScenarios`, and account deletion removes the owner’s plans. These controls do not require a paid plan. A plan removal does not delete the original academic profile or the Free shortlist. This stage does not create subscriptions or benefits from an enquiry.

Implementation: [validation and limits](../lib/planning/model.ts), [owner-scoped store](../lib/planning/store.ts), [CRUD API](../app/api/v1/me/planning-scenarios/route.ts), [plan panel](../app/scenarios/PlanPanel.tsx), [account export](../app/api/v1/me/export/route.ts), [account deletion](../app/api/v1/me/route.ts).

## Products before and after

| Feature | v51/v52 title and release | Candidate title and release | Default action |
|---|---|---|---|
| `subject_scenarios` | Subject and mark scenarios · Planned Plus | What if my marks improve? · Available Plus | `/scenarios/marks` |
| `pathway_alternatives` | Personalised alternative pathways · Planned Plus | Find another route · Available Plus | `/scenarios/routes` |
| `planning_scenarios` | Saved planning scenarios · Planned Plus | Save a backup plan · Available Plus | `/scenarios/plans` |

Current descriptions:

- **What if my marks improve?** “Compare a working copy of your marks with a hypothetical change. Check APS and each subject requirement while keeping your saved results intact.”
- **Find another route.** “Explore related published courses and trade routes by entry requirements, field, location, mode and recorded cost. See where evidence is missing.”
- **Save a backup plan.** “Keep named preferred, backup and lower-cost plans privately. Restore, rename or duplicate a plan and review changed or removed courses.”

Each capability is a separate discoverable card, with effective tier, release status and account access. The read-only admin simulation suppresses real sign-in links, including the Free-shortlist alternative for its fictional guest; an ordinary guest still receives the safe sign-in return link. The fictional Mathematics note is separate from real learner input. The Free alternatives are the original APS calculator, the course catalogue and the signed-in Free shortlist respectively.

Pricing, My plan, APS/course-matching guides, public navigation, dashboard and the admin matrix reuse the effective policy. The dashboard labels each scenario action using the server decision; a locked or held operation points back to its Product entry. The three scenario additions do not change launch prices.

The current catalogue still has 49 feature IDs, giving 245 decisions across the five ordinary audience states. The immutable v44 reference preserves 235 decisions; `reference-v51.json` preserves the 245-decision Stage 06 state. Stage 07 changes only the three scenario releases relative to the retained v52 predecessor. Relative to v51, the combined review includes six release changes: those three scenario tools plus the three existing affordability tools from v52. Default allowed totals for the combined candidate are Guest 17, Free 25, Plus 33, Pro 33, Ultra 36 and Inspection 36.

References: [Product groups and search](../app/product/finder.ts), [Product rendering](../app/product/ToolFinder.tsx), [v51 reference](../lib/access/reference-v51.json), [reviewed expectations](../tests/reviewed-plans.mjs).

## Additive database migration

`drizzle/0014_confused_maelstrom.sql` adds `planning_scenarios` and its owner/update index. It introduces no seed data, backfill or modification of existing learner rows. The table has a foreign key to `user_accounts`, cascading account deletion, a supported-purpose check and a positive revision check. The corresponding Drizzle snapshot and journal entry are included.

Apply migration 0014 only to the local isolated test/preview database during this stage. Saving source and an archive is not authorisation to apply migrations to production. A later authorised deployment must apply the committed migration through the existing Sites workflow. Applied migration SQL, snapshots and journal history must remain immutable.

## Verification commands and acceptance

Run from the selected checkout, after the existing dependency installation has completed. Build before tests that import `dist/server/index.js`.

```bash
npm run typecheck
node /home/agent/.codex/plugins/cache/openai-curated-remote/sites/1.1.7/scripts/build-site.mjs
npm test
```

For a focused Stage 07 run after a successful build:

```bash
node --import ./tests/register-cloudflare-loader.mjs --test \
  tests/scenario-calculations.test.mjs \
  tests/planning-scenarios.test.mjs \
  tests/scenario-access.test.mjs \
  tests/plan-access.test.mjs \
  tests/product-finder.test.mjs
```

Use the current installed Sites helper path if the plugin version changes. `CC_RESULTS` may point to an existing scratch directory for tests that emit evidence files. Fixtures use isolated synthetic accounts and databases; never substitute production data or a production identity to make a test pass.

A preview regression was found during verification: the new Free-shortlist alternative initially showed a real sign-in link inside the fictional guest admin simulation. The rendering guard now suppresses that link only during simulation; ordinary guest sign-in remains available. The existing assertion was changed from comparing a full DOM node with null to checking a zero node count, preserving the requirement while keeping failure diagnostics bounded. The pre-fix built candidate failed the bounded check. After rebuilding, the completed compiled suite passed the read-only simulation test, including ordinary guest sign-in behaviour covered separately by Product parity.

Before reconciliation with v52, the focused policy run passed 13 tests. A complete compiled suite on that pre-reconciliation source ran 267 tests: 266 passed and one failed on a stale admin display assertion expecting 45 of the 47 original v44 rules to match. The correct value is 42: two comparison releases and three scenario releases differ from the unchanged v44 fixture. Only that explicit expectation was corrected; the historical fixture was preserved.

The affected “Stage 02 · isolated staff draft, six audiences, real actions, conflict, outage and restore” test then passed in a bounded focused run (1 pass, 0 failures; approximately 8.5 seconds overall). The later v52 reconciliation changes that display expectation to 39 of 47 while preserving the fixture; the combined policy tests were rerun separately and passed all 13 checks (approximately 3.7 seconds).

**Final combined verification: PASS.** Typecheck and the production build each exited successfully. The complete compiled suite ran **282 tests: 282 passed, 0 failed, 0 skipped**, in approximately 34.9 seconds, with a 120-second per-test timeout. It includes the existing affordability tests, historical plan policy checks, actual route/API checks, private ownership, optimistic conflicts, removed programmes, account export/deletion, downgrade and original-profile preservation. The final release report and evidence archive record the saved revision and logs.

Browser review used the managed preview and a separate synthetic Plus fixture. All three Product actions opened their own workspaces. The saved profile was copied explicitly; the fictional 59-to-60 change, reset, APS42 with a separate Science59 failure, invalid101, search recovery, route filters and unknown-fee empty state behaved as required. A private plan survived reload, rename, duplicate, confirmed removal of its duplicate and restoration. A read-only database check passed 18 assertions, including a byte-identical original profile. Responsive frames at 360, 390 and 1200 CSS pixels had no horizontal overflow. Keyboard disclosure and visible focus were checked. The reconciled candidate was rechecked from Products and restored the saved owner plan.

**NOT RUN:** a physical Android/iOS device, operating-system reduced-motion preference and a real production identity-provider sign-out/sign-in cycle. The reduced-motion CSS rule was inspected, and account isolation/retention was verified with synthetic authenticated fixtures. Preview-only identity, framing and wrapper changes remain outside the candidate source. Production migration and deployment were not performed, as required by the stage boundary.

Required browser and integration review:

1. Open all three tools from Products and directly, using guest, Free, Plus, higher-tier, expired and specific-grant fixtures. Inspect the admin read-only mode separately.
2. Run the synthetic 60% threshold, separate failed subject floor, capped-score and missing-method cases. Confirm the source academic profile is byte-identical before and after.
3. Use a single course while comparisons are unavailable. Check empty search, reset, empty alternatives, unsupported evidence and a recoverable access/catalogue outage.
4. Save a named plan, reload or sign in again, reopen, rename, duplicate, conflict from another tab and deliberately remove. Confirm owner isolation and the Free shortlist after downgrade.
5. Remove a programme in the fixture, restore its plan and confirm that its name remains visible and no replacement is selected automatically.
6. Review 360 px, 390 px and desktop layouts, keyboard focus, focus after actions, explicit labels and reduced-motion behaviour. Record a physical-handset or operating-system preference check as NOT RUN if unavailable.
7. Run plan-access, Product parity, rendered-page and regression tests after all edits. Record every acceptance item as PASS, FAIL, BLOCKED or NOT RUN with its evidence and limits.

## Rollback

For this unpublished stage, reject or stop using the candidate and continue from saved **v52** at `d2c7acc6b2d90c6aa25f55440a9890338bb6c233`. This removes the Stage 07 candidate changes while preserving the independently saved affordability work. v51 remains the historical starting point, not the default rollback target after reconciliation. Production does not need a rollback because this stage does not publish it. Preserve all earlier Stage 01–06 changes, the v50 deadline work and v52’s affordability modules.

If a later authorised deployment publishes Stage 07, rollback requires a reviewed compatibility change: hold the three scenario features as planned or unavailable under a policy the target code can validate, restore the required earlier application behaviour, and preserve valid grants, account controls and existing private records. Keep migration 0014 and its data; do not drop the table or rewrite applied migration history. Older code does not expose the new private-plan export fields, so retain a compatible owner export/deletion path or explicitly resolve that limitation before a production rollback. Never remove subscription events, retained benefits or learner data as part of a code rollback.
