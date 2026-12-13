# Stage 10 · In-app alerts

Candidate only. There is no scheduled Pro dispatch. The existing Free funding and resource jobs were left attached and unchanged. On 13 December 2026 the Site listed these Africa/Johannesburg schedules.

| Attached job | Local start times | Scope |
| --- | --- | --- |
| Keep CourseCompass funding current | 00:15, 06:15, 12:15, 18:15 | funding_monitor_overview before and after one funding_monitor_run. Bounded source checks and discovery, manual review queue and supported Free watches. |
| Maintain CourseCompass resource links and private PDF storage | 03:35, 09:35, 15:35, 21:35 | library_monitor_overview around one library_monitor_run. Up to four publishers, a storage check and expired-copy cleanup. This is independent of learner alerts. |

## Proposed dispatch after separate approval

Use a single dispatch task after deployment and a dry-run review. No task was created in this stage. A possible cadence is 45 minutes past each hour in Africa/Johannesburg. The task would call only the Site tool alerts_dispatch_batch. It must not call either collector. Each invocation covers up to ten active owners using approved stored records and the existing policy. Only a global reviewer with data.verify may run it.

1. Start with {"dryRun":true,"after":0}. Follow the returned numeric next cursor until null. Keep aggregate counts and timestamps only. The dry run reads existing records without seeding or writes.
2. In an authorised environment, use explicit {"dryRun":false,"after":0} and the same pagination. Start the next scheduled pass at zero. On interruption retry the same cursor. Never include account IDs, queries, profile data, personal notes or emails in operations logs.
3. Check a synthetic opt-in, its receipt, link and retry. Keep automatic delivery labelled planned until a scheduled pass, receipt and unchanged replay have been observed. Disable the dispatch task if errors, incorrect recipients or duplicates appear.
4. Quiet hours are local and apply to both paths. Eligible changes are reconsidered on the next pass. Reminder offsets are evaluated on the selected local day only. An elapsed cut-off is never backfilled. Paused rules reset to current reviewed records on resume.

## Storage and safety

Free opening and closing events retain the original funding_notifications key, supported filters and ten-watch limit. alert_details records public evidence with each notification or a dismissal tombstone. alert_rules stores up to 20 private settings with per-rule baselines. alert_hours stores an optional quiet window. A failed or disputed source is withheld. Never treat monitor fingerprints, unreviewed discoveries or missing fetches as provider decisions. Run the existing site tests with CC_RESULTS set to an empty local directory for machine-readable evidence.

Revert to v54 before release. If records already exist, stop the new dispatch first and preserve the additive tables, dismissal filtering, opt-out controls, owner export and account erasure. Do not roll back user grants or change the attached monitors.
