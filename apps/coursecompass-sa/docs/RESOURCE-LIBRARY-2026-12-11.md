# CourseCompass public resource library

Stage 0 audit and Stage 1 release, 11 December 2026, South Africa.

## Baseline audit

| Area | Verified at Sites version 37, commit b10f1f161f60fa98f320bbe9fe0afe0997566f6b | Reuse in this release |
| --- | --- | --- |
| Public Resources | The Resources page used the shared marketing component and linked to eight separate guidance surfaces. The same header and footer serve other public pages. | Replace the landing content with a guest-accessible catalogue and link from the existing navigation. Retain the guides, Blog, APS methods, deadlines, careers, partners and FAQ routes. |
| Course catalogue | Published offerings come through the D1 catalogue service. Offering detail renders programme evidence, admissions requirements, status and eligibility using the existing assessment functions. | Link publisher prospectuses and resource details without introducing new admissions records or formulas. |
| Funding | The public bursary page reads verified active content and verification records through the existing funding service. Source discoveries and updates have their own protected review workflow. | Publish official funding guides and references with an entry point to the live bursary directory for current status, eligibility and opportunities. |
| Admin content | The protected admin UI supports a generic resource record, while the public managed-content query does not include that type. Its generic fields do not capture exam sets, publication rights or PDF delivery details. | Use a reviewed, versioned release manifest for this public catalogue. A later admin workflow can extend the existing review model explicitly. |
| Dashboard and methods | The dashboard requires sign-in and an application profile. Saved choices and application counts use account records. The academic progress panel has fixed example percentages. APS methods and eligibility use existing rule modules. | Keep the Resources tab independent of the private dashboard. The methodology stage can document each measure and distinguish account-derived values from examples. |
| Storage and auth | Hosting declares a D1 binding with no R2 binding. Account actions and corrections have existing server-side access checks. | Keep third-party materials with their publishers. Use an existing corrections entry point and generate three original printable checklists without adding storage or permissions. |

The implementation reuses Vinext, React, Cloudflare Workers, Lucide and the project's existing PDF library. Catalogue requests read the checked-in release and support regular browser GET forms. They require no new database tables or guest access to account records.

## Published seed

| Collection | Records |
| --- | ---: |
| Past papers and memos | 21 |
| Study guides and textbooks | 7 |
| Prospectuses and admissions | 12 |
| Funding and student finance | 11 |
| Applications and student life | 3 |
| Careers, TVET and trades | 4 |
| Parents, teachers and counsellors | 2 |
| Data sources and calculations | 2 |
| **Total** | **62** |

The machine-readable catalogue is [lib/resources/release.json](../lib/resources/release.json). A record may represent a document, a paired exam set, an official collection or a publisher access guide. The release contains 12 paired paper sets, 50 references to publisher-hosted PDFs, and three CourseCompass checklists bundled with their HTML text. The paired sets cover four Grade 12 subjects in the 2025 November sitting and selected Grade 10 and 11 papers in the 2018 November sitting. [DBE examinations archive](https://www.education.gov.za/Examinations/tabid/338/Default.aspx)

The DBE Grade 12 question papers and marking guidelines were identified from the same subject, sitting and paper number on the publisher's page. The Grade 3 Afrikaans and Grade 6 English Mathematics diagnostic covers were checked against their publisher listing. An incorrectly titled Setswana link was excluded after checking the cover. [November 2025 exam archive](https://www.education.gov.za/Curriculum/NationalSeniorCertificate%28NSC%29Examinations/2025NovemberExamPapers.aspx) · [2024 diagnostics](https://www.education.gov.za/DiagnosticTestItems2024.aspx)

NWU, UKZN and the archived SPU prospectus provide direct publisher PDFs. UCT and UJ point to their official prospectus entry pages. The Wits guide is shown without a year because its landing page did not verify an edition. [NWU 2027 prospectus](https://studies.nwu.ac.za/sites/studies.nwu.ac.za/files/files/undergrad/2027-Grade-12-prospectus.pdf) · [UCT undergraduate prospectus](https://www.uct.ac.za/students/prospective-students/undergraduate-prospectus) · [Wits undergraduate guide](https://www.wits.ac.za/undergraduate/guide-for-undergraduates/)

## Publishing and updating entries

1. Confirm the publisher URL, document title, edition, source and access. For a paper, verify the question paper and memo against the same sitting and paper number. Confirm actual file content before assigning PDF format or a download action.
2. Add a unique ID and the required record fields to the release manifest. Use a publisher page for general guidance, a PDF only for a verified file, and an institution access guide for restricted material. Set an archived edition explicitly.
3. Record the review date and applicable grade, university, subject, year and language. Use the existing funding review process for opportunity dates, award terms and eligibility.
4. Run the application build, type check and rendered-worker tests. Exercise the changed search terms and the publisher or original download path. Publish through the site's existing release process.

Stages covering detailed calculation provenance, saved resources, uploads, contribution rewards and automated source-health monitoring are ready for separate implementation. The next collection expansion can prioritise additional languages and school subjects, more recent released papers, and publisher access guidance for TVET and university modules.
