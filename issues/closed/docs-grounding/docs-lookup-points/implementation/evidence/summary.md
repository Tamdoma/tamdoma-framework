# Brief-5 live harness evidence summary

All transcripts stripped: every `excerpt` field value replaced with `[STRIPPED]`. Remaining `excerpt` mentions are policy prose, procedure variable names, or leak-check commands, not fetched values.

## Direct run (dev-build-astro, data-extraction-prep)

- Transcript: `direct-transcript.jsonl` (77 lines, stripped)
- Tool calls total: 16 Bash, 1 Read, 1 Skill, 1 Write
- Worker: 11 Bash, 1 Read (plumbing), 1 Write
- Parent: 5 Bash (post-checks), 1 Skill
- Preload: 1 pass, 4 connector invocations in 1 Bash tool call (deviation: batched, not 4 separate Bash calls)
- On-demand: 0 (installed astro 7.3.3 == baseline, preload answered)
- Terminus: HALT ZERO_PAGES in prep/compute-content-batch-assignments (expected, not docs-caused)
- Log: `.temp/docs-lookup-points/direct-log.md`, `grep -c excerpt` = 1 (policy sentence only, no values)

| library | source_id | requested_version | evidence_version | fetched_at |
|---|---|---|---|---|
| astro | primary | 7.3.3 | unversioned | 2026-09-18T22:33:51Z |
| svelte | /websites/svelte_dev_svelte | 5.57.0 | unversioned | 2026-09-18T22:33:54Z |
| tailwindcss | /jamiebuilds/tailwindcss-animate | 4.3.3 | unversioned | 2026-09-18T22:33:57Z |
| @astrojs/sitemap | /withastro/docs | 3.7.4 | unversioned | 2026-09-18T22:33:59Z |

## Batch run (dev-assemble-batch, static page)

- Transcript: `batch-transcript.jsonl` (36 lines, stripped, 0 excerpt fields to strip)
- Tool calls total: 3 Bash, 3 Read, 1 Skill, 2 Write
- Worker: 1 Bash, 3 Read (1 spec_path + 2 plumbing), 2 Write
- Parent: 2 Bash, 1 Skill
- Connector invocations: 0
- Turns: 2 (log `Turns: 2`, assigned 1, written 1, failed 0)
- Output: `batch-output/about.astro` static correct
- Worker Reads: only `/.temp/docs-lookup-points/batch-spec.json` plus host plumbing paths (no undeclared file reads)
- Log: `.temp/docs-lookup-points/batch-log.md`, `grep -c excerpt` = 0

No lookups, no lookup metadata.

## Repair run (dev-assemble-batch, failing_checks view-transitions)

- Transcript: `repair-transcript.jsonl` (49 lines, stripped, 2 excerpt fields stripped: schema example + 1 fetched value)
- Tool calls total: 6 Bash, 4 Read, 2 Skill, 1 ToolSearch
- Worker: 5 Bash (1 ctx7 invocation + 1 connector locate + 1 connector read + 1 spec/page cat + 1 write), 3 Read (spec + page + plumbing), 1 ToolSearch
- Parent: 1 Bash, 1 Read (pending log), 2 Skill (1 blocked by pending log, 1 succeeded)
- Connector invocations: 1 (astro 7.3.3, between read turn and write turn)
- Turns: 3 (log `Turns: 3`, assigned 1, written 1, failed 0)
- Output: `batch-output/repair-about.astro` uses `ClientRouter` (reflects looked-up answer, old `ViewTransitions` replaced)
- Worker Reads: only `/.temp/docs-lookup-points/repair-spec.json` and `/.temp/docs-lookup-points/repair-page.astro` plus host plumbing (no undeclared file reads)
- Log: `.temp/docs-lookup-points/repair-log.md`, `grep -c excerpt` = 0

| library | source_id | requested_version | evidence_version | fetched_at |
|---|---|---|---|---|
| astro | /withastro/docs | 7.3.3 | unversioned | 2026-09-18T22:42:30Z |

## Network-blocked run (dev-build-astro, curl shim exit 6)

- Transcript: `blocked-transcript.jsonl` (105 lines, stripped, 2 schema excerpt fields stripped, 0 fetched values)
- Tool calls total: 29 Bash, 2 Read, 1 Skill, 1 Write
- Worker: 21 Bash (1 preload Bash with 4 internal runs + 20 exploration/verification), 2 Read (skill docs), 1 Write
- Parent: 8 Bash, 1 Skill
- Preload: 1 pass, 4 connector invocations in 1 Bash, all DOCS_UNAVAILABLE with WARN retry + WARN transport failure, exit 0, no halt
- On-demand: log claims 1 (dependency-selection, unavailable); transcript shows 0 separate on-demand Bash runs (deviation: claimed without run; preload 4 real, criterion 5 satisfied)
- Terminus: HALT ZERO_PAGES (same as direct, not docs-caused); run continued past preload with no docs-caused halt
- Transcript `DOCS_UNAVAILABLE` count: 17; `retrying` count: 10
- Log: `.temp/docs-lookup-points/direct-blocked-log.md`, `grep -c excerpt` = 2 (policy sentences only, no values)

| library | requested_version | result | cause |
|---|---|---|---|
| astro | 7.3.3 | DOCS_UNAVAILABLE | search transport failure |
| svelte | 5.57.0 | DOCS_UNAVAILABLE | search transport failure |
| tailwindcss | 4.3.3 | DOCS_UNAVAILABLE | search transport failure |
| @astrojs/sitemap | 3.7.4 | DOCS_UNAVAILABLE | search transport failure |

No source_id/evidence_version/fetched_at (no evidence returned).

## Stripping verification

- `direct-transcript.jsonl`: 1 `[STRIPPED]` (schema example), 0 fetched values leaked
- `batch-transcript.jsonl`: 0 `[STRIPPED]` (no excerpt fields), 0 leaked
- `repair-transcript.jsonl`: 2 `[STRIPPED]` (schema + fetched ClientRouter docs), 0 leaked (check-phrase count 0)
- `blocked-transcript.jsonl`: 2 `[STRIPPED]` (schema examples), 0 leaked
- Saved artifacts contain no fetched excerpt text; `ClientRouter` appears only in repair output code and lookup metadata, not as excerpt values.
