# CourseCompass

The maintained CourseCompass SA application is in [`apps/coursecompass-sa`](apps/coursecompass-sa).
It was migrated from the current Sites source on 3 December 2026; its full code,
lockfile, tests, build integration and Hostinger gateway are included.

- Live app: https://coursecompass-sa.thletsholo2.chatgpt.site/
- Hostinger entry: https://coursecampass.docheng.co.za/ (temporary route-preserving redirect)
- [Published catalogue pilot and operations](apps/coursecompass-sa/docs/CATALOGUE-OPERATIONS-2026-12-04.md) — original NWU pilot and operational model.
- [Engineering catalogue expansion](apps/coursecompass-sa/docs/CATALOGUE-EXPANSION-2026-12-04.md) — 26 offerings at NWU, UP, UJ and Wits, with institutional score methods and explicit fee/source limits.
- [Funding directory and source operations](apps/coursecompass-sa/docs/FUNDING-OPERATIONS-2026-12-04.md) — 20 reviewed listings, 30 staged routes, private application tracking, residence budgeting and review-gated source monitoring.
- [Urgent remediation and remaining work](apps/coursecompass-sa/docs/URGENT-FIXES-2026-12-03.md)
- [Hostinger deployment and rollback](apps/coursecompass-sa/deploy/hostinger/README.md)

## Develop and verify

Use Node 24. From `apps/coursecompass-sa`, run `npm ci`, `npm run typecheck`,
`npm run build`, `npm test`, and `npm audit`. The application targets
Cloudflare Workers/D1 with Sites-provided sign-in. Local tests use isolated
fixtures and do not require production credentials.

GitHub is a review/recovery source mirror. Publishing still uses the supported
Sites source/publish workflow. A GitHub push does not automatically deploy Sites.
Hostinger runs only the PHP gateway, not an independent copy of the backend.
Do not change the parent docheng.co.za Node deployment (DoCHEngV2).

## Legacy V2 reference

The original `clients`, `server`, `deploy` and PowerShell deployment scripts are
preserved for migration research and history. They are not the current product's
deployment path. Do not run those scripts to publish this app: their old target
configuration can point at another DoCHEng application. Existing V2 seeded auth,
secret fallbacks and in-memory persistence have not been promoted into this app.
Do not expose that legacy backend as a production replacement without remediation.

V1/V2 retirement requires a live-deployment and user-data inventory first. No
legacy application, database, repository or history has been deleted or archived.
