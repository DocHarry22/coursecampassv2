# Study route review and import

## Review

1. Check the provider’s actual programme entry, named cycle, location, mode, entry subjects and selection notes. Record the direct URL, section, date reviewed and confidence for each field. Use a code as a string to preserve leading zeroes. Keep discovery pages and examples outside the intake catalogue.
2. Record provider-wide requirements and faculty campuses as context. Check that the provider really lists the qualification. Hold uncertain qualifications or unsupported intakes for review. Keep amounts, dates, duration and codes null when unverified. Record application status separately. Never assign APS to a trade using a university formula.
3. Add reviewed inputs in a new release module following lib/catalogue/study-routes.ts. Keep each shipped release and marker immutable. Add the provider’s official hosts, validate against the exact intake and check application evidence. Use a stable programme ID and one unique offering ID per provider, programme, campus, mode and intake. A later cycle requires fresh evidence. Do not reuse its predecessor’s offering ID.
4. Register the reviewed batch in lib/catalogue/server.ts. Reuse the existing archived and active identity checks for each cycle. Keep legacy IDs and bindings. Update the dry run and expected counts for the new batch. Preview with synthetic data. No production writes are needed for review.

## Reproduce this release

Run `node scripts/review-study-routes.mjs` for a JSON evidence register, coverage totals and two in-memory loads. The existing fixture creates empty local tables and uses the application’s actual bootstrap. The output can be diffed between runs. Run `npm run typecheck`, the Site build and `npm test`. The source review is manual. A passing structural check cannot confirm a new web claim.

The public reader selects only active verified programmes with a verified evidence record. The release uses a single batch with insert-only writes and a completion marker. Reconciliation includes archived rows and compares programme IDs, names and codes within the same provider, intake, campus and mode. Approval checks the year and provider evidence separately from import. Inspect skipped collisions manually. Withdrawing an offering must use the existing authorised archive flow. Keep its marker and history. Recheck on source change or before 90 days. No scheduled task was changed.

## Review queue

- Northern Cape Rural TVET College, Kathu. Confirm the 2027 training site and specific conditions for Diesel Mechanic and Electrician. Ask separately about placement, dates and fees for the two listed trades. [College programmes](https://ncrtvet.com/)
- Northern Cape Urban TVET College, City Campus. Confirm current intake and entry rules for NC(V) IT. [Campus](https://www.ncutvet.edu.za/city-campus/) and [admissions](https://www.ncutvet.edu.za/admission-requirements/)
- Sol Plaatje University. Check BCom Accounting and Retail Business Management against a new cycle-specific document. [2026 prospectus](https://www.spu.ac.za/wp-content/uploads/2025/04/2026-Undergraduate-Prospectus.pdf)
- NWU. Keep Electromechanical Engineering on the prior review list until intake-specific evidence is conclusive. [Engineering](https://engineering.nwu.ac.za/engineering/undergraduate)
- Water treatment. No eligible standalone intake verified in this batch. Obtain a named qualification, provider, site, intake, delivery mode and requirements before adding a record.

## Rollback

For an unpublished review, return to the preceding saved version. If a release has already been loaded, first archive only the offerings actually inserted by this release through the authorised workflow. Verify the public count, legacy saved references and excluded rows. Restore the previous compatible code while keeping all evidence, audit events, grants, saved choices and markers. Never clear the database or rerun old seeds to undo a release.
