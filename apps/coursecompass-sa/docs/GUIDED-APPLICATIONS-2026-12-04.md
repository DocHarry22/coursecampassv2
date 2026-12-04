# Guided applications — 4 December 2026

CourseCompass now provides one **Apply with guidance** entry point for published course, institution, illustrative pathway and funding detail pages. Automatic awards use **View award steps** with the same workspace. Scholarship and managed funding aliases resolve to the funding detail page; managed course aliases resolve to their course page.

## Learner flow

1. Select Apply with guidance. Anonymous learners sign in through the existing Sites authentication, preserving the selected target and funding applicant window.
2. Complete the private application profile. A first visit to the student dashboard, guided tracker or funding tracker also requests a complete profile. Saving a draft does not satisfy this gate. Browsing public courses and using the public APS tools remain available.
3. Review the selected route, intake/status, qualification code where verified, preparation details, saved academic marks, document checklist and provider-specific instructions.
4. Copy individual details or download a preparation summary. The summary excludes the optional identity number. Checkboxes record preparation only; documents are not uploaded to CourseCompass.
5. Save and open the official page. The server resolves the URL from reviewed content or a versioned institution adapter, saves and reads back the preparation record, and returns the destination. No profile, credentials or document is sent to that provider. The destination opens in the same tab; Back returns to the guide.
6. The learner completes the provider's actual application, then returns to record a reference and their own progress. No confirmation of receipt, offer or funding is inferred from a click.

Where only verified instructions or a route selector are available, the guide labels that destination honestly. It does not invent a login address, course preselection or intake date. An unidentified occupational provider has no outward application redirect and offers a correction request instead.

## Coverage and source rules

`lib/applications/targets.ts` resolves all published offering and funding records dynamically. `destinations.ts` registers destinations for Wits, UP, UJ, NWU, UCT, Stellenbosch, SPU, Unisa, CPUT, UKZN, TUT, UFS, Northern Cape Urban TVET and Northern Cape Rural TVET.

The existing course/funding records remain authoritative for their reviewed dates, applicant windows and unresolved conditions. Closed calls remain closed. Staged funding is not exposed or promoted by this implementation. Assessment, nomination, invitation and credit routes retain their distinctions and explanations.

Wits registration-assistance routes open student self-service, following their recorded steps; the award's original terms remain linked as evidence. Other funding destinations use the current reviewed record's application URL. No award rules or eligibility thresholds were changed.

The institution registry records source information pages next to portal destinations. Links were selected using official application guidance, including:

- NWU: https://studies.nwu.ac.za/studies/apply → https://vssweb.nwu.ac.za/aaa-webclient/
- Wits: https://www.wits.ac.za/undergraduate/apply-to-wits/ → https://www.wits.ac.za/applications/
- UP: https://www.up.ac.za/online-application (official instructions; automated research retrieval returned 403)
- UJ: https://www.uj.ac.za/admission-aid/undergraduate/important-information-before-you-apply/ → https://www.uj.ac.za/admission-aid/new/ (route selector; automated direct retrieval returned 403)
- UCT: https://undergrad.uct.ac.za/students/applications-apply-undergraduate-qualifications/application-procedure → https://applyonline.uct.ac.za/
- Stellenbosch: https://www.su.ac.za/en/apply/undergrad → https://student.sun.ac.za/applicant-portal
- SPU: https://www.spu.ac.za/index.php/how-to-apply/ → https://applications-prod.spu.ac.za/
- Unisa: https://www.unisa.ac.za/sites/corporate/default/Apply-for-admission/Undergraduate-qualifications/Apply-for-admission
- CPUT: https://www.cput.ac.za/study-at-cput/undergraduate/apply/step-3
- UKZN: https://applications.ukzn.ac.za/ukzn-applications/ → https://applications.ukzn.ac.za/ (applicant-specific direct/CAO routing)
- TUT: https://www.tut.ac.za/?do=register → https://applications-prod.tut.ac.za/ (outgoing link confirmed in official HTML)
- UFS: https://www.ufs.ac.za/prospective → https://apply.ufs.ac.za/Application/Start
- NCU: https://www.ncutvet.edu.za/apply-online/
- NCR: https://www.ncrtvet.com/ → https://ncr.coltech.co.za/

These are source-linked application entry points, not a claim of affiliation, end-to-end portal testing or present availability at every institution.

## Private data and migrations

Migration `0005_brainy_goliath.sql` adds `learner_application_profiles` and `guided_application_records`, with account-ID ownership and cascading account deletion. It does not alter or backfill existing records. Migration history remains append-only.

Configure the secret `COURSECOMPASS_PROFILE_KEY` as a base64-encoded 32-byte key. Production configuration was added as a Sites secret; the value is not in Git. Profile fields are encrypted using AES-GCM with a fresh random nonce and account ID as authenticated additional data. Do not rotate or remove the key without a separate re-encryption/migration plan; it is required to read existing profiles. No identity/profile payload is copied into audit logs or preparation rows.

Permission to store the profile is required. For a declared minor, or a date of birth indicating a minor, guardian details and a permission declaration are required even for draft saving. These declarations and identity/contact details are self-reported; no government, identity-document or guardianship verification is claimed. The identity number is optional; learners may provide it only to the institution.

Profile and preparation APIs enforce authenticated ownership and same-origin browser writes. Sensitive pages and authenticated responses receive private/no-store caching and no-referrer headers. Private routes are excluded from indexing. Export includes the learner's own profile and preparation; deletion removes them. Profile load/decryption errors block overwriting an existing profile with an empty form.

## Status and extension points

Preparation states are `preparing`, `portal_opened` and explicitly learner-reported submission/outcome states. Only the learner's explicit update can mark a submission report. Opening a provider page does not submit, and reopening does not downgrade a reported submission. Repeated saves use a unique owner/target/window/cycle key. Existing course/funding trackers remain available and the guided records appear in their respective views.

The user-facing entry point and application selection are independent of a future delivery method. Assisted autofill and approved API adapters are intentionally not enabled. They can later be routed inside this same workspace after institution-specific validation and access review; no extra transport buttons are shown.

## Validation and hosting

Tests exercise profile encryption and readback, missing secret/permission cases, guardian gating, account isolation, untrusted redirect rejection, duplicate preparation, reference persistence, all published course/funding routes and institutional destination coverage. Built Worker tests cover sign-in/profile resumption, rendering the guide, saving a portal-open action, private cache headers and cross-account reads. No real learner application or account was created at an institution.

TypeScript and production build are required before release. Browser preview could not start because the managed environment's Cloudflare development runtime failed with `uv_interface_addresses`; browser visual/interaction QA remains unverified. The built Worker HTTP tests run without a browser or listening server.

The Hostinger URL https://coursecampass.docheng.co.za/ already forwards paths and query strings to the Sites application. A read-only check of `/apply?type=funding&id=cc-funding-nsfas-bursary` returned a 302 preserving that path and query. Publishing the Sites version updates the application reached through this domain; a second backend deployment is not required.
