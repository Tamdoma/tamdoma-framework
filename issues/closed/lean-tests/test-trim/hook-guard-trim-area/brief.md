# Brief: hook-guard-trim-area

## What

Judge every test file of the hook-guard area (69 files, 14165 lines on main 5375720d75) under the 2026-12-05 keep rule: delete whole files with no keep reason, trim kept files per case, delete every redundant case, and sweep the area's fixtures (assigned folders `.claude/hooks/tests/fixtures/context-delivery/` and `video-intake/`), runners and script lines. First carry the two commits of the stopped `hook-guard-test-audit`: b8c13cabc9 (git-ops R1 cause fix) and c765fb1975 (case deletes in four files). Eight files are left to lean-check-classes, whose checks they test. `unit-verdict-blocks.test.ts` gets one recorded cause fix only, never a delete. The four scans (`skills:scan`, `sections:scan`, mojibake, context loading) are objective checks and stay. Supersedes the `hook-guard-test-audit` contract.

## Why

Operator, 2026-12-06, via watch t1xw: "hook guard test audit needs to pass, it's been too long. What's up with the slowness? Working more than 30 hours on it. That's a shame." The old leaf was held for the lean-check-classes handoff (classes 4a). Its successor starts now: files whose check a lean-check-classes Taken deletes or splits are excluded, so no two leaves edit one file, and no wait remains (lean-tests forks/hook-guard-successor.md). Operator, 2026-12-05 (cut-rule re-opened round): "I want to trim as much as possible, and keep only the important deterministic stuff inside." This leaf is one test area, cut by function, with no time cap.

## Done-criteria

1. Each file on this leaf's list still present on the leaf's base ends in one recorded state in `implementation/report.md`: deleted (no keep reason); kept with its named keep reason from the cut-rule 2026-12-05 1a list; kept and trimmed, each removed case with its reason (no keep reason, or redundant with a named surviving case); or gone (an upstream leaf deleted it). The cases c765fb1975 deleted are recorded under this rule.
2. Every deleted test that touches login and access, money and spend, data loss or an outside service contract has one plant record: the defect planted in a scratch worktree and the named catcher red under it. The P1-P11 protections in the design keep every refusing and allowing case.
3. Files flagged R are judged first: deleted, or the flaky cause fixed in the owning test, helper or product source, with the failure shown under the forced cause and gone after, that run kept as the record. `git-ops.test.ts` carries b8c13cabc9 as its fix. `unit-verdict-blocks.test.ts` is never deleted.
4. Kept end-to-end spines, the step-bench dependencies, walk-control replays, the renderer sweep, the protections under Area clauses and each case that caught a regression (flag C; failing case titles in `issues/verify-runs.jsonl`) stay unchanged except a recorded cause fix; unmatched titles are listed for the reviewer.
5. The area sweep: every test-data folder, fixture file, custom runner, `run-*-proof.ts` runner and `package.json` line under Area clauses and in the area's folders has a verdict under the keep rule; what no surviving tracked test reads is gone, shown by a run over every tracked test that reads the folder (each surviving reader gives the same result before and after); no owned test-data file exceeds 512 KB except one reported to `verify-area-collapse` with its waiting reader named.
6. After each coherent group of files, the leaf commits the finished edits and records the completed scope in `implementation/report.md`, so a lost seat or a compaction loses nothing.
7. The report gives counts of files, cases, fixtures and script lines deleted, kept and trimmed.
8. Each deleted or modified test file has one `Test-Change` line, written by script, citing its verdict.
9. The eight files named in the design's Exclusions stay byte-unchanged.
10. In its own files, this leaf applies the slow-tests rule (lean-tests forks/slow-tests.md Taken): every case of 5 s or more in the latest green land log is deleted, with a fast replacement for an only-catcher (for example `page-data-annotations-dispatch.test.ts`, 8 s).
