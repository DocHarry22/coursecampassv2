# CourseCompass SA release review for Stages 01–14

**HOLD · 13 December 2026**. The [public Site](https://coursecompass-sa.thletsholo2.chatgpt.site/) was serving v44 when checked. v59 was saved only. This review does not publish an application, enable payments, apply live SQL or start a job.

## Source identity

| Reference | Value |
| --- | --- |
| GitHub base | [4ca3400](https://github.com/DocHarry22/coursecampassv2/commit/4ca34001ffbd998183b28255f0c6bce80620f868) |
| Previous mirror | Sites v26, matching tree `fe1707312afd250ae1454194ae2973a5a0aa8b4a` |
| Live baseline observed | Sites v44, `31fbec4311cc2fdbc355f1e7dccd5143c4e80d97` |
| Saved candidate | Sites v59, `db5dd542ec0f9ee009b72752b7585a6eb3c34501` |
| GitHub mirror | [b4be68a](https://github.com/DocHarry22/coursecampassv2/commit/b4be68a25bf86f4a9ab9928358c2428e8ec198b1) |
| Exact app tree | [561 files](https://github.com/DocHarry22/coursecampassv2/tree/b4be68a25bf86f4a9ab9928358c2428e8ec198b1/apps/coursecompass-sa) · `2c4e75c5684a26860b113bd46f501c9373d6d440` |

The main branch previously matched the older application tree. Bringing the mirror forward requires the intervening v44 changes as well as the 14 stages. The two retired pages are replaced by a deadline redirect and the current Pricing implementation. The source commit changes only the application subtree. Review evidence lives separately here. No workflow, parent app, unrelated PR, native source or hosting gateway was changed.

[Stage lineage](lineage.csv) gives the exact source and tree at each stage in save order. Stage 05 includes both revisions. [Results](results.json) records isolated checks, migration file hashes and blockers. [Access](access.csv) records 294 decisions against independently reviewed expectations. A correct denial counts as a gate pass. Limited Preview and Planned reflect restrictions, including the absence of a portal launch. Inspection cannot authorise writes.

## What passed locally

A clean compilation with matching lockfile dependencies passed typecheck, 374 tests with two workers, 546 internal destination and audience checks, 35 metadata checks and 14 learner journey checks. Controlled runs were used because prior unrestricted runs had intermittent test process exits. Keep the existing GitHub checks enabled and examine their results separately. The last Sites change passes the whitespace check. Four historical end-of-file blank lines in the v44–v59 range remain a cosmetic finding.

The synthetic rehearsal applied six forward migrations from 0012 through 0017. The reconstructed schema grew from 40 to 51 application tables. The test repeated v44 on the partial and complete forward schema, then restored the candidate. Selected records, including a revoked share, retained their hashes. A newer Plus feature was denied by v44. A separate synthetic backup restored successfully. This does not establish production recovery.

## External resources

[Resource checks](resource-checks.csv) covers all 124 distinct HTTPS references in the reviewed resource manifest. The first column is the SHA-256 of the literal source URL. Public retrieval returned 65 PDFs and 44 HTML documents. Another 15 could not be confirmed directly. Of 55 in-scope funding destinations, 30 returned a document and 25 remain unconfirmed. Four other sources stayed excluded. A returned document may be cached, stale or incomplete. An unconfirmed result does not establish a broken URL. Keep publisher review separate from automated retrieval. No live maintenance action ran.

## Reproduce in an isolated checkout

Verify the tree from the repository root. Use Node 24 with the committed lockfile. Do not load production credentials, real records or storage.

```sh
set -eu
test "$(git rev-parse HEAD:apps/coursecompass-sa)" = 2c4e75c5684a26860b113bd46f501c9373d6d440
test -z "$(git status --porcelain -- apps/coursecompass-sa)"
cd apps/coursecompass-sa
npm ci
npm run typecheck
npm run build
export CC_RESULTS="$(mktemp -d)"
node --import ./tests/register-cloudflare-loader.mjs --test --test-concurrency=2 tests/*.test.mjs
node --import ./tests/register-cloudflare-loader.mjs tests/release-crawl.mjs
python3 scripts/check-companion-packages.py
```

## Release restrictions and recovery

1. Resolve the current live and saved revisions again. Require the exact saved archive identity, protected database and storage bindings, constraints, indexes and migration journal. Compare them with an equivalent hosted rehearsal. Do not deploy to discover schema state.
2. Obtain a dated, operator-verified production recovery point and isolated restore receipt, including object versions and key continuity. Verify a write pause and how to preserve later grants, revocations and deletions. Keep any private receipts out of this public repository.
3. Verify hosted sign-in, logout, multiple synthetic roles, file privacy and account isolation. Repeat desktop accessibility and real phone journeys on the candidate. Record actual device and browser evidence privately. Resolve any affected stale sources and retest.
4. Resolve required checks on this revision. Re-evaluate every gate after source changes. Use the existing Sites project only after all gates pass. Confirm the exact deployment and repeat ordinary safe live checks, including schedule and aggregate data parity. Do not submit a provider application or send a notification.
5. If anything regresses, stop rollout and writes with the authorised operator. Inspect migration progress even after an interrupted upload. Restore the prior app only when compatible. Preserve additive tables. Reconcile intervening changes against an isolated restore before any authorised recovery. Verify data protection and jobs before reopening writes.

