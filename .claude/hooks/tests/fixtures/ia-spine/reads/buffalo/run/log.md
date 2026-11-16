---
skill: arch-extract-competition-data
result: PARTIAL
coverage: { residue: [sanborn-new-york-united-states--24-hour-bee-removal-near-me, buffalo-new-york-united-states--exterminator-for-house-flies, buffalo-new-york-united-states--pest-control-for-ticks-in-house, niagara-falls-new-york-united-states--exterminator-for-house-flies, niagara-falls-new-york-united-states--tick-exterminator, sanborn-new-york-united-states--exterminator-for-house-flies, sanborn-new-york-united-states--pest-control-for-ticks-in-house, buffalo-new-york-united-states--tick-exterminator] }
local_plans: [prep/city-reads, search/read-google, output/write-report]
---

Route: default (local business). Plan from prep/city-reads.

Run: 2026-11-16, Chrome tab closed after the loop. No CAPTCHA or unusual-traffic page seen. Stop: none.

report-reads stdout:
planned 33 ok 32 failed 1 skipped 0 unread 8

Failed read:
- sanborn-new-york-united-states--24-hour-bee-removal-near-me: RAW_INVALID (page 1). Not redone, save-page blocks re-saving a finished read.

Unread (not run, per plan):
- service_limit: 6 terms (flies and ticks for buffalo, niagara-falls, sanborn)
- hub_term: 2 terms (service/flies, service/ticks for buffalo)

Data issues in saved reads (not fixed):
- niagara-falls-new-york-united-states--ant-control, page 2: transcription error ("production" for "property", line 64).
- sanborn-new-york-united-states--bed-bug-control, page 2: transcription error from paste (duplicate entries at positions 18 and 19, title mismatch). Save-page blocks re-saving.

Output: report.yaml at deliverable_dir/competition/report.yaml.
