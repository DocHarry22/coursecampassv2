# CourseCompass resource contributions

Base release is Sites version 39 at c4fe30bb1d6f5a8c454a29ff3bcfb9061d77040a.

| Route | Audience and purpose |
| --- | --- |
| /resources | Public catalogue with Contribute and My contributions links. |
| /resources/contribute | Free account holders can save a draft or submit a publisher link, correction, missing-resource request or private report. |
| /resources/contributions | The account owner can read statuses, feedback, history and a private points ledger. The owner can edit eligible drafts or withdraw their work. |
| /admin/resource-contributions | Global reviewers can review submitted work and record evidence. Editors with publishing permission can approve, withdraw and restore content. |
| /resources/[id] | Approved links and corrections appear with their publisher source and community review label. Resource details offer private reporting. |

## Review

Start review, read the source and check for duplicates. Confirm the source, public access, edition, sharing rights, privacy and assessment integrity before publishing or restoring. Include evidence in the decision. Feedback goes to the account holder and evidence stays in the editorial queue. Reports about copyrighted material, private information and leaked assessments can trigger a reversible takedown.

Approved changes apply across search, detail, the source register, bookmarks and the sitemap. Reviewers can temporarily hide a resource after confirming a report, including a seeded resource. A reinstatement needs fresh evidence. Contributor withdrawals of their own material remain withdrawn. Funding eligibility and deadlines still go through the funding source review queue.

## Pilot configuration

The adult pilot uses an account holder declaration. It requests no birth date or learner profile details. Contributor identities stay private. Account export includes submissions and the contribution ledger. Account deletion removes unpublished work and de-identifies contributions with a publication record so the public catalogue and editorial history can be retained.

First publications that fill verified gaps earn 10 points and published material corrections earn 3 when the editor records the contribution's value. Awards and eligible reversals are recorded in the same database transaction as the decision. Proof of fraud, duplication, rights, privacy or assessment issues can reverse an award once. Publication history prevents repeat awards for a restored or refiled item.

`RESOURCE_CONTRIBUTIONS_ENABLED=false` pauses new and edited submissions. `RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP` defaults to 30 points per account per Johannesburg calendar day. Set the cap to 0 to pause awards while editors continue reviewing. Existing points have no cash value.

## PDF uploads

The library opens reviewed PDFs at the publisher and generates existing CourseCompass checklist downloads. The hosted pilot rejects document uploads. The Site currently has no private file bucket or upload scanner configured. Before enabling file ingestion, verify private quarantine and retention, approved malware scanning, isolated PDF rendering, format and size limits, and clearance-controlled delivery. The contribution route for minors also needs its own approved consent process. [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) · [Information Regulator guidance on children's personal information](https://www.inforegulator.org.za/wp-content/uploads/2020/07/GuidanceNote-Processing-PersonalInformation-Children-20210628-1.pdf)

## Verification

The production Worker build, TypeScript check and lint on changed files passed. All 150 tests passed. The Worker tests use synthetic accounts to exercise draft isolation, changes and resubmission, authorization, first-publication points, duplicate approvals, contribution export and deletion, takedowns, reinstatement and access to an existing checklist download. The tests confirm that file requests to the contribution endpoint are rejected during this pilot.
