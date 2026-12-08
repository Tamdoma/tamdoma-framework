# Brief: backlink-spine-trim

## What

Trim the backlink-audit spine `.claude/hooks/tests/backlink-audit-spine.test.ts` and its script line `test:backlink-audit-spine` to the outcomes named in this design, and trim `.claude/hooks/tests/fixtures/backlink-audit-spine/` (11.0 MB, 5 files over 512 KB) to what any tracked test, capture script or runner reads (fixtures 1a, 2a). It has one rerun-rescued failure since 2026-11-12: fix its cause or delete the flaky case under the cut rule (flaky 1a).

## Why

Kept-set 1a: the existing spines, trimmed to their important outcomes, are the main proof; audit leaves may cite a spine as the catcher only after it is trimmed. Fixtures 1a and 2a: the owning leaf trims its folder deeply, every reader of the folder staying green.

## Done-criteria

- T1 · Each kept outcome of the spine still goes red on a deliberately broken copy; the red runs are recorded in the implementation report.
- T2 · The spine's per-case output before and after the trim is recorded and differs only by cases the report ledgers with a reason; no case is skipped (a missing recording fails).
- T3 · The owned fixture folders hold no file that no tracked test, capture script or runner reads, shown by a deletion run over every tracked test that names the folder (listed in plan.md, wait-bucket tests included), every reader keeping the same output; no removable duplicate remains (a path a reader or capture names stays); no file over 512 KB except one reported with its waiting reader under the shared fixture rule.
- T4 · No step-bench capture script lives in the owned folders (recorded); no file outside this leaf's owned files and folders is edited.
- T5 · Each kept model recording carries model, date, commit and capture command, and each kept service answer carries source, date and capture command, in the stamp file it already has (`meta.json`, `evidence.json` or `PROVENANCE.md`); a stamp lacking a fact is listed in the report, not patched. For each committed capture input the spine replays, plan.md names the owning skill's existing prep validator; the spine runs it at start and fails loud on a tampered copy (recorded). Where no validator exists for an input, the report names the input and the gap; no validator is built.
