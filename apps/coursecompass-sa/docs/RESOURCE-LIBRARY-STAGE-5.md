# CourseCompass SA · Study PDF pilot

12 December 2026 · [Share a PDF](https://coursecompass-sa.thletsholo2.chatgpt.site/resources/contribute/pdf) · [My contributions](https://coursecompass-sa.thletsholo2.chatgpt.site/resources/contributions) · [Review queue](https://coursecompass-sa.thletsholo2.chatgpt.site/admin/resource-contributions) · [Library operations](https://coursecompass-sa.thletsholo2.chatgpt.site/admin/resource-library)

## What contributors can share

Signed-in adults can submit original or authorised study guides, workbooks and practice assessments. The pilot uses an age and rights declaration. Choose a plain PDF with 1–8 pages, up to 10 MiB. Review the preview and supply a descriptive title, summary, subject, language and level. Use a publisher link for an official examination or admissions document.

The pilot limits each account to three submissions in a rolling 24 hours. Use the withdrawal control in My contributions to end access. A declined item can be corrected and resubmitted after cleanup. Identical pages already under review or published for the account return the original submission. A qualifying publication can earn 10 non-cash points once, subject to the existing daily cap and reversal rules.

## What reaches the server

The original PDF stays on the contributor's device. The browser checks the PDF header and page count, screens for scripts, forms and attachments, then renders the pages locally using PDF.js. The preview represents the 1024 × 1448 greyscale images sent with the metadata. Colour, selectable text, annotations, original file metadata and links are lost. Choose a publisher link if those features matter. Visible names, marks, QR codes and sensitive content can survive rendering. Inspect all pages.

The server accepts a bounded fixed-size page format. It rebuilds the PDF from pixels using its own PDF objects and compression. It rejects direct PDF uploads. Private storage keeps the copy under an internal random key. The database tracks the pixel hash, stored-file checksum and review history. The server verifies the stored checksum before serving a copy. A missing file or failed check prevents publication.

This workflow uses document reconstruction. No antivirus engine scans original files. Keep original-file and general document ingestion disabled pending an isolated scanner, privacy review and a separate release decision. See [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

## Editor workflow

1. Open a submitted community PDF, start review and inspect its private copy. Check every page, the title and the summary. Verify sharing permission and authorship. Decline suspected duplicates, live assessments, restricted books, personal information and illegible copies. Avoid recording personal details in feedback.
2. Record evidence and complete all declarations. Only a separate reviewer with publishing permission can approve. Select the contribution value option only for a useful gap. No award is made on upload.
3. Verify the approved entry, PDF and download in the public catalogue. Reports and withdrawals apply to the file URL too. The contributor's withdrawal blocks public access immediately. A reviewer withdrawal is recoverable for 30 days before its copy becomes eligible for cleanup. Restore only after inspecting the file and recording new evidence.
4. The cleanup routine removes up to ten stale objects per run. It covers abandoned reservations after an hour, declined submissions, contributor withdrawals, unpublished submissions removed with an account and expired editor withdrawals. Raw originals are never retained. Active reviews need an editorial decision. Published copies can outlive a deleted account without the account identity.

## Operations and rollback

Keep the existing funding schedule independent. The library_monitor_run action samples up to four distinct approved publishers, processes cleanup and checks private storage using a temporary synthetic object. The library_monitor_overview action reads aggregate totals and last check time. Both require global content approval permission. Review changes under Library operations. Restricted and unregistered links stay manual. A check never approves or publishes material.

Set RESOURCE_PDF_ENABLED=false to pause new page copies. RESOURCE_CONTRIBUTIONS_ENABLED=false pauses both intake routes. Set RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP=0 to pause awards. On a release incident pause the intake and preserve the object store, audit records and migration 0011. Withdraw affected entries before restoring earlier application code. Version 42 predates community PDF support.

## Verification scope

The production build, changed-file lint, TypeScript and 169 automated tests passed. The browser preview used a synthetic two-page mathematics file in a 390-pixel-wide form. Tests in tests/library-render.test.mjs and tests/rendered-html.test.mjs cover conversion, unsafe or incorrect input, account separation, duplicate retries, checksum failure, approval, visibility, a single award, takedown, restoration and cleanup. Tests used synthetic accounts, an isolated database and a storage double. A live learner submission was deliberately excluded.
