# CourseCompass SA · Library editor runbook

12 December 2026 · [Public library](https://coursecompass-sa.thletsholo2.chatgpt.site/resources) · [Operations](https://coursecompass-sa.thletsholo2.chatgpt.site/admin/resource-library) · [Review queue](https://coursecompass-sa.thletsholo2.chatgpt.site/admin/resource-contributions)

## Read the coverage report

The release manifest grew from 64 to 82 records. It contains 63 individual listings and 19 directories, with 65 publisher PDF assets and 15 complete question paper and marking guide sets. The publisher remains responsible for hosting and access. Local CourseCompass checklist downloads are separate. Four archive guides describe institution access. Counts can change as editors review submissions.

The report groups live records by collection, province, institution, level, subject and language. An entry can carry several tags. All nine provinces and eleven languages have at least one tag. Directory tags describe the range on a publisher page. To find a specific workbook select the language, grade and PDF format. To check for omissions compare individual files with the index, including session, paper number and language. The missing-pair check detects incomplete listed sets. Entirely absent papers require a comparison with the publisher index.

The 30-day view shows the average wait between submission and first review, the open workload and up to ten unsuccessful search topics. Only exact vocabulary matches count. Counts are daily UTC aggregates capped at 10,000 per topic. Older rows are purged on the next accepted event. Counts indicate demand and may include repeat searches.

## Review publisher links

Global content approvers can inspect the dashboard and record checks. Institutional permissions are scoped out. Import requires data.import and publication requires content.publish. Use only an authorised editor account. Source responsibilities are role assignments for this workflow.

1. In Source checks, start with Needs review and Due now. Search by title or host. The initial register contains 117 distinct URLs across 31 hosts. The check button samples up to four different publishers per click. Checks are editor initiated.
2. A first successful check saves a SHA-256 comparison of up to 96 KiB of PDF bytes or normalised page text. This can miss later changes or flag cosmetic changes. Always open the full source to verify edition, content, access, rights and links. Only exact public URLs in the shipped catalogue are eligible for automatic requests. Record manual evidence for institutional portals and newly submitted links using their public instructions. Never store passwords, student information or signed links.
3. Recheck funding references every 3 days, admissions every 14, other material every 45 and archived editions every 120. The funding team handles award status, closing dates and eligibility through the existing funding monitor. An accessible document proves none of those facts.
4. If the sample changed, compare the entire document. Accept the sample with a short evidence note only if the listing remains correct. Otherwise suggest a correction. For a redirect inspect the new destination manually. For sign-in or blocked access check the publisher's public entry page. For a missing or wrong document report it for review. Never automatically hide a link after a single network failure.
5. The checker waits at least five seconds between starts on the same host. A timeout or temporary error becomes eligible for retry after one hour. HTTP 429 pauses that host for an hour. Other issues become eligible after one day. The check policy and intervals are in lib/resources/health.ts. Do not force retries.

## Stage a batch safely

Use Batch intake on the operations page. Paste 1–25 rows as a JSON array. The included example is a safe duplicate check. It should show one skipped row and no staged rows.

```json
[{
  "title": "University of Limpopo · 2027 undergraduate prospectus",
  "collection": "prospectuses",
  "type": "Prospectus",
  "format": "publisher-page",
  "publisher": "University of Limpopo",
  "institution": "University of Limpopo",
  "year": "2027",
  "summary": "Find the undergraduate prospectus for 2027.",
  "sourceUrl": "https://www.ul.ac.za/admissions/undergraduate-studies/"
}]
```

- Use publisher-page, publisher-pdf or institution. Supply edition, level, language, subject and session where applicable. Check every source independently. Use the public publisher's HTTPS link. A host match alone does not establish the publisher's endorsement.
- Preview checks validation and duplicate keys without staging. Compare proposed rows against existing editions and alternate URLs. Fix skipped rows and preview again. Stage only after reading the results. An edit changes the batch digest. Replaying an identical submission preserves the original review record.
- Review staged links in the queue. Start review, verify safety, sharing rights and access, then add evidence and publish or decline. A declined import needs a corrected batch. Editorial imports receive no contributor points. The adult contribution pilot continues separately under the [Stage 3 rules](RESOURCE-LIBRARY-STAGE-3.md).
- Register a new publisher or add paired papers through a reviewed change to lib/resources/release.json. Include publisher, exact link, access, checked date, edition and applicable tags. Keep stable IDs and separate asset labels. Mark directory IDs in lib/resources/coverage.ts. Recheck the counts, run the Worker build and tests, then verify the published detail page. Keep restricted papers at the institution.

## Takedown and rollback

For an imported listing open its published review, withdraw with a reason, evidence and feedback, and confirm the public detail returns 404. For a seeded listing use the report workflow and hide the resource after review. Preserve the event history. To reinstate, verify the source again, record fresh evidence and restore from the same record. Confirm the original address works and there is a single search result. A repeated or outdated decision should fail. An incorrect batch still in review can be declined without publication.

For a release regression restore the prior compatible Site version or revert the affected source change on the latest branch. Preserve later unrelated changes and the audit tables. The pre-stage baseline is version 41 at 8a786f1f487ff45dc2560f24282f965e4fce006b. Migration 0010 adds two tables. A code rollback leaves reviewed database publications intact, so withdraw incorrect records separately.

## Prioritised backlog

| Owner | Observed gap | Next evidence and acceptance |
| --- | --- | --- |
| Exams editor | Accounting, Business Studies and Geography have November 2025 Paper 1 only | Compare Paper 2 and marking guides with the [DBE index](https://www.education.gov.za/Curriculum/NationalSeniorCertificate%28NSC%29Examinations/2025NovemberExamPapers.aspx). Match both files, language and any required insert. |
| Foundation phase editor | Individual Grade 3 workbook links cover Setswana, isiZulu and isiXhosa. Other language tags include directories | Verify the next language editions and Grades 1–2 against [DBE workbooks](https://www.education.gov.za/Curriculum/LearningandTeachingSupportMaterials%28LTSM%29/2026Workbooks1.aspx). Check cover, term and PDF access. |
| Admissions editor | KwaZulu-Natal and Mpumalanga each have one province-tagged entry. Capricorn's guide is archived | Check the [Mpumalanga admissions page](https://www.ump.ac.za/Study-with-us/Application-Process/Online-Applications) and institution sites for current downloadable editions before adding files. Preserve archive labels. |
| Funding editor | A directory can point to multiple awards with different deadlines | Reconcile the [UFS bursary directory](https://www.ufs.ac.za/kovsielife/student-fin/bursaries) with the funding queue. Verify each award at its provider. |
| University library editor | Four institutional paper routes require manual review | Check the [UWC archive](https://pastexams.uwc.ac.za/) and [Rhodes library](https://www.ru.ac.za/library/search/) instructions and record evidence, without rehosting papers. |

## Reproducible checks

Run npm run typecheck, ESLint on changed files, the Sites production Worker build and npm test. The synthetic Worker rehearsal in tests/rendered-html.test.mjs stages competing identical batches, publishes once, checks zero points, withdraws, verifies a 404, restores, verifies a 200 and compares all five events. tests/library-health.test.mjs uses simulated publisher responses to test expiry, changed content, stale evidence, restricted access, redirects, cooldowns and transient errors. These checks do not certify every live external file.
