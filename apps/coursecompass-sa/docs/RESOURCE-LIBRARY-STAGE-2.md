# CourseCompass resource library stage 2

Base release was Sites version 38 at dfb091059e3be254a21d4c4e8c584c2ae4f0a9ed.

## Evidence paths

| Displayed fact or result | Where its evidence is shown |
| --- | --- |
| NWU Chemical Engineering 2027 entry requirements | The course page links to the dated engineering requirements, with the institution score rule linked separately. The source record preserves its intake and campus context. [NWU engineering requirements](https://studies.nwu.ac.za/undergraduate-studies/engineering-2027) |
| NWU APS worked example | The public methodology runs the production scoring function on seven example marks of 70%. The six counted subjects contribute 36 points. The approved policy requires two languages and Mathematics or Mathematical Literacy among the six. The prospectus describes the six best subjects. [Approved NWU policy](https://www.nwu.ac.za/sites/www.nwu.ac.za/files/files/i-governance-management/policy/2025/7P_7.1_Admissions-Policy-approved-Council-13-March-2025.pdf) · [NWU 2027 prospectus](https://studies.nwu.ac.za/sites/studies.nwu.ac.za/files/files/undergrad/2027-Grade-12-prospectus.pdf) |
| Funding conditions and status | The source register uses the published funding service. Funding details identify the provider, applicant window, policy year, source date and unresolved conditions. The NSFAS route links to provider material and related document preparation guidance. [NSFAS application guidance](https://nsfas.org.za/content/how-to-apply.html) |
| Dashboard figures | Total private records are counted by authenticated account. Latest saved marks use the most recently updated current academic profile. Course names, institutions and province counts use the published offering catalogue. |

The public source register covers external library references, score rules, published courses and reviewed funding. It shows the source location and the record it supports. Old editions, pending score confirmation and the source-monitor review state are labelled.

The academic marks panel uses the rounded unweighted average of valid saved marks and displays an empty state when it has no marks. A recorded zero is included. The province panel counts distinct institutions that have published offerings in that province. It describes catalogue coverage.

## Saved resources

Users can save and remove a resource from its detail page, then reopen it from the library or the dashboard. Bookmarks use an additive account-owned table with a unique account and resource key. Repeated requests return the same state. The saved page and APIs use private cache policy. Resource bookmarks are included in account data export and deletion. Programme and career favourites use their existing records.

The library now includes two indexed entries for the Source Register and Methodology pages. The full catalogue contains 64 entries.

## Verification

- Built the production Worker, ran TypeScript checks and passed 144 tests.
- Checked the published course and funding source anchors, the NWU worked total of 36, and the saved-mark example with a zero.
- With synthetic accounts, verified guest boundaries, concurrent save requests, account isolation, removing another account’s resource without affecting its saved state, dashboard counts, data export, removal and account deletion.
- The schema migration creates one table and leaves existing tables intact. The prior Sites version is compatible with the additive table.
