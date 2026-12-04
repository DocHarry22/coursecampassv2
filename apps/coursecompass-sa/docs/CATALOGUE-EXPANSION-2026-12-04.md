# Engineering catalogue expansion — 4 December 2026

This release adds 20 four-year engineering offerings to the six NWU offerings.
The published catalogue now contains 26 offerings across four universities, all
for the 2027 intake. It covers this engineering niche, not entire universities.

| Institution | New offerings | Academic comparison | Fee evidence |
| --- | ---: | --- | --- |
| University of Pretoria | 9 | UP APS 35; English 60%; Mathematics and Physical Sciences 70% | Numerical amount unverified; official quotation link supplied |
| University of Johannesburg | 3 | UJ APS 32; English, Mathematics or Technical Mathematics, and Physical Sciences 60% | 2026 faculty-wide first-year band, with explicit 2027 scenario |
| University of the Witwatersrand | 8 | Wits APS 42; English, Mathematics and Physical Sciences 60%; wait-listing conditions shown | 2026 BSc(Eng) first-year average, with explicit 2027 scenario |
| North-West University | 6 retained | Existing NWU method and reviewed programme requirements retained | Existing labelled scenario retained |

## Coverage and source limits

UP: Chemical, Civil, Computer, Electrical, Electronic, Industrial, Mechanical,
Metallurgical and Mining Engineering. These are the four-year routes in the
[2027 requirements table](https://drupalwebprod-files.up.ac.za/Public/2026-03/UP_DESA_Application%20requirements%20tables_2027_web.pdf),
PDF p.2. The original PDF was downloaded and its table visually inspected.
The separate five-year route is not conflated with these records. Current
application codes have not been confirmed. The six-subject NSC/IEB APS scale
is supported by the official 2027 brochure, PDF p.6. This and the application
date sheet were downloaded and checked directly.

The UP fee page could not be retrieved. Neither third-party fee tables nor
another university's fee were promoted into a numerical UP quotation. The
[official UP fee hub](https://www.up.ac.za/student-fees) is supplied for quotation
follow-up, explicitly marked unavailable during review. UP records show an unverified
amount, do not imply free tuition, sort after priced options, and are omitted
when a numeric maximum-fee filter is selected.

UJ: Civil, Electrical and Electronic, and Mechanical BEng at Auckland Park
Kingsway. The [official 2027 prospectus](https://www.uj.ac.za/wp-content/uploads/2026/06/uj_undergrad_prospectus2027.pdf)
and official course pages support their requirements, codes, four-year duration
and campus. UJ direct retrieval is restricted, so these facts were checked
against indexed official text, explicitly labelled in the learner-facing sources.
No full direct-document inspection is claimed. The monitor requires manual
review for UJ rather than trying to bypass its robots restrictions.

The [UJ APS FAQ](https://www.uj.ac.za/frequently-asked-questions/) explicitly says
best six, excluding LO and including required programme subjects. This replaces
the previous conservative six-in-input-order interpretation. The
[2026 fee booklet](https://www.uj.ac.za/wp-content/uploads/2022/01/uj-2026-fee-booklet-8jan26.pdf),
PDF p.21, gives a faculty-wide four-year-programme first-year band of
R34,040–R43,360, with R650 registration and R500 ICT charges separate.
The 2027 tuition scenario, R35,742–R47,696, applies 5% to the lower end and 10%
to the upper end. It is not a programme quotation; actual module composition
can fall outside the band. Unconfirmed 2027 levies are not invented.

Wits: Aeronautical, Chemical, Civil, Electrical, Industrial, Mechanical, Mining,
and Metallurgy and Materials BSc(Eng). Each record links to its own official
course entry. The [Wits APS scale](https://www.wits.ac.za/undergraduate/entry-requirements/)
includes LO and special English/Mathematics points. Required subjects remain in
the selection even when extra high marks are supplied. Level-5 wait-listing,
selection, rewrite and supporting-document conditions are visible. They are
not converted into a fabricated admission probability. See the official
[additional requirements](https://www.wits.ac.za/undergraduate/apply-to-wits/additional-requirements/).

The [Wits 2026 fee book](https://www.wits.ac.za/media/wits-university/students/academic-matters/2026%20University%20Fees%20Book_e_book.pdf),
printed p.16 / PDF p.21, lists R71,600 average first-year BSc(Eng) tuition,
excluding additional charges. The table was downloaded and visually checked.
This takes precedence over the older R65,755 figure in applicant-guide material.
The R75,180–R78,760 2027 figure is an explicit CourseCompass 5–10% scenario.

## Applications

All three 2027 deadlines have passed as at the review date: UP 30 June 2026,
UJ 31 October 2026 at 12:00, and Wits 30 September 2026. UP/UJ status is based
on the published deadline; late openings are not confirmed. Wits explicitly
says its 2027 intake applications are closed. Official application links and
status-basis notes are embedded. No next-cycle dates are inferred.

## Operations and validation

`gauteng-engineering-2027-v1` is a separate idempotent release marker. An existing
NWU marker does not suppress the new release. Existing NWU edits, archives,
saved choices and learner records are preserved. There is no schema migration.
The new release inserts 20 content rows plus source-verification records and an
audit event, in one atomic batch. The public data source remains D1.

The website's institution filter and institution pages use the expanded catalogue.
APS filtering requires one selected institution because scales differ. Academic
checks use the institution-specific score and required subjects. Technical
Mathematics is supported only where a reviewed offering allows it. Fees support
published ranges and unknown amounts without substituting zeros. Source-access
limits and other selection conditions are shown on detail pages.

The weekly read-only source review now covers 29 distinct URLs in the explicit
manifests for all four institutions. Seven UJ URLs require manual review and
the UP fee hub remains unavailable. Missing/new fingerprints and transient
retrieval errors are review conditions. Availability issues do not silently
refresh the evidence date. A missing fingerprint or inaccessible source is a review
condition, not an accepted baseline. Changes never automatically edit admissions
facts. UJ sources are assigned manual review. No permission bypass, school login,
paid API purchase or institutional application is part of this release.

All 95 tests pass, together with TypeScript checking and the production build;
the dependency audit reports zero vulnerabilities. The tests cover separate-release upgrades, institution-specific score boundaries,
required-subject retention, Technical Mathematics, language gates, unverified
fees, filters/pagination, protected learner records and rendered Worker pages.
Managed interactive browser preview was unavailable in this environment during
the pilot; browser/mobile interaction remains a release verification limit.

The app still publishes through Sites, with GitHub main as its source mirror.
Hostinger's coursecampass.docheng.co.za address redirects to the same app; no
change to the unrelated parent DoCHEngV2 deployment is needed.
