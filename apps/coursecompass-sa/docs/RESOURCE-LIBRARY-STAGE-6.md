# CourseCompass SA · Exam and workbook coverage

12 December 2026 · Baseline v43 (bed0bb7) · [Library](https://coursecompass-sa.thletsholo2.chatgpt.site/resources) · [Operations](https://coursecompass-sa.thletsholo2.chatgpt.site/admin/resource-library#coverage)

This release addresses the exams and foundation phase priorities from the [Stage 4 backlog](RESOURCE-LIBRARY-STAGE-4.md). It preserves the private PDF pilot, permissions and schedules. No database migration is required.

## What learners can find

Search for “matric accounting p2 memo” and open [Accounting Paper 2](https://coursecompass-sa.thletsholo2.chatgpt.site/resources/dbe-nsc-2025-nov-accounting-paper-2). The three DBE links lead to the paper with its formula sheet, the answer book and the marking guidelines. Use the companion link to switch to Paper 1. Business Studies and Geography also have a new English Paper 2 and memo for November 2025. Both Geography papers require additional maps. The library identifies the sheets but does not supply them.

Open the [workbook finder](https://coursecompass-sa.thletsholo2.chatgpt.site/resources/dbe-rainbow-workbooks-2026-t1-2?grade=2&language=Setswana#workbooks). Choose a grade and language and use Show workbooks. The URL retains both choices. Each result names the section and row on the official page and gives the publisher's reported size in MB. Browser text fragments target the section heading where supported. Otherwise search for the displayed heading on the DBE page. English First Additional Language is a separate literacy row.

## Evidence and limits

- [DBE November 2025](https://www.education.gov.za/Curriculum/NationalSeniorCertificate%28NSC%29Examinations/2025NovemberExamPapers.aspx) lists the subject sets. The exact seven additional file URLs are in lib/resources/release.json. DBE document text identified subject, paper and sitting. Three files (Geography question paper, Accounting and Business Studies memos) were checked from indexed DBE text when direct retrieval was unavailable. The ordinary source monitor will sample publisher links. Recheck full files before changing access status.
- [DBE 2026 Book 1](https://www.education.gov.za/Curriculum/LearningandTeachingSupportMaterials%28LTSM%29/2026Workbooks1.aspx) supplied the 102 grade, subject and language rows in lib/resources/workbook-sizes.json. They are index entries, not additional hosted or independently tested files. The foundation phase editor should check covers, editions and download access before adding direct links. Reconcile size changes against the index, particularly Grade 2 Life Skills.
- The seed manifest has 85 entries, including 19 directories, 72 publisher PDF assets and 18 question paper and memo pairs. Category counts are 29 past papers, 19 prospectuses, 13 funding, 11 study guides, 4 careers and trades, 4 sources and methods, 3 applications and 2 parent and educator entries. Live totals depend on moderation.

## Editor checks and recovery

In Operations, open Coverage & demand. The English checklist compares 14 expected listings across seven subjects with the visible catalogue. It flags absent listings, mismatched sitting metadata, missing paper, memo or expected answer book, and separate map needs. The exams editor should confirm map rights and availability with DBE before adding a map or clearing its notice. This checklist does not certify all subjects, languages or exam sessions.

For another exam set, compare the DBE index, question paper instructions and marking guidelines. Add a stable ID and matching assets to lib/resources/release.json. Update the explicit scope in lib/resources/study.ts and the expected counts and missing-material checks in tests/rendered-html.test.mjs. Keep the resource types and language labels consistent. For ordinary publisher links use the existing batch review procedure. Run npm run typecheck, changed-file ESLint, the production build and npm test. For rollback revert this stage on the current branch, rebuild and retest. Keep all hosted data and the Stage 5 maintenance job intact.
