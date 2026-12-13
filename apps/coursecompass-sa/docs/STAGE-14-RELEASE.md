# Stage 14 · Learner journey and release review

13 December 2026 • Course Compass SA • Review candidate only

## Decision

Hold public promotion until the live database is ready. At review, the published version remained v44 (31fbec43) and the immediate draft parent was v58 (cf166b9e). The current release contains 47 original feature IDs plus resource_library and study_pack. The source inventory in STAGE-14-EVIDENCE.tsv pairs with the six-audience release matrix. The date is the application test date. It does not replace the date of any institution's evidence.

The candidate keeps 25 Free features, including 17 available anonymously. Sign-in, profile completion, plan, active benefits and record coverage are separate checks. Pricing lists 37 available features across tiers, 11 limited previews and one planned tool. An enquiry does not purchase access. No tier, checkout, grant or subscription rule changes in this stage.

## Scope across drafts

| Stage | Candidate lineage | Verified scope |
| --- | --- | --- |
| 01 | v45 | Tool finder |
| 04 | v46 | Library and study packs |
| 02 | v47 | Versioned plan access and read-only inspection |
| 03 | v48 | Catalogue and honest gaps |
| 05 | v49–50 | Published windows, watches and correction routes |
| 06 | v51 | APS, course and intake comparisons |
| 08 | v52 | Affordability |
| 07 | v53 | Hypothetical marks and alternate plans |
| 09 | v54 | Private tracker and calendar |
| 10 | v55 | Alert preferences and dry-run logic. Automatic Pro dispatch remains off |
| 11–12 | v56–57 | Preparation and review, limited PDF support, adult-only sharing and revocation |
| 13 | v58 | Fictional practice. Real portal filling remains planned |

Use the evidence archive for exact source revisions. Do not infer broader provider coverage from the number of working routes. TVET dates with no cut-off, unconfirmed Wits funding dates and differing Funza renewal notices must stay qualified. Preserve the existing Free monitoring jobs. Do not infer external delivery from an in-app alert test.

## Repeatable checks

Run the production build after typechecking, then use the built Worker with isolated SQLite and synthetic account headers. No production sessions or provider submissions are necessary.

```sh
npm run typecheck
npm run build
export CC_RESULTS="$(mktemp -d)"
node --import ./tests/register-cloudflare-loader.mjs --test --test-concurrency=2 tests/*.test.mjs
node --import ./tests/register-cloudflare-loader.mjs tests/release-crawl.mjs
node --import ./tests/register-cloudflare-loader.mjs tests/release-timing.mjs
```

The matrix checks each gate against the reviewed independent expectations and compares Products and Pricing. The inspection role is a read-only preview, never a paid learner. The finder and feature-specific suites test operations independently of the decision endpoint. The crawler follows internal routes, verifies sign-in return targets with synthetic identities, checks rendered metadata and runs the fragment handler on initially closed details. Its simulated focus and scroll calls supplement the desktop test. No external URL or hosted authentication exchange is followed.

## Before any future rollout

1. Confirm the candidate SHA, live SHA, migration journal, deployment configuration, storage bindings and profile encryption key availability. Never print the key. Snapshot the database and document storage and verify that the restore point works in isolation. Record baseline counts for accounts, profiles, saved choices, trackers, grants, subscriptions and private files.
2. Compare the journal and schema with the intended target. The live overview exposed 40 application table names matching the local schema through 0011. Table names alone cannot confirm columns, constraints, indexes, records or journal state. This release adds no new SQL over v58.
3. In staging, apply only missing migrations in order. 0012 adds study-pack progress. 0013 adds plan history, pins and retained features. 0014 adds scenarios. 0015 adds application plans. 0016 adds alert state. 0017 adds shares and review codes. Confirm 11 additional tables, required indexes, no unexpected losses and zero foreign-key violations. Treat existing partial schema as a reconciliation issue. Do not blindly replay CREATE statements.
4. Recheck the six audiences, sign-in returns, Free APS and tracker, profile encryption, saved records, withdrawal, fresh and stale permissions, share expiry and official handoff on the migrated target. Repeat touch, keyboard, browser navigation, slow network and OS motion checks. Keep scheduled Pro dispatch, payments and external portal filling off. Preserve existing schedules.
5. Reject rollout on a leaked private field, false availability claim, broken core route, missing data prerequisite or a Free regression. Approve optional previews individually. Obtain a separate release decision before production changes.

## Recovery

For draft-only rejection, restore v58 as a new review candidate. Keep the live v44 version untouched. For a later failed rollout, pause new writes and return traffic to the last known-good deployed build. Leave additive tables intact. Reconcile intervening writes before any restore. Use the tested backup only for confirmed corruption or incompatible schema, preserve subsequent valid records and recheck counts, grants, privacy boundaries and revocations before resuming. The SQLite transaction verifies reversibility only in the synthetic rehearsal.
