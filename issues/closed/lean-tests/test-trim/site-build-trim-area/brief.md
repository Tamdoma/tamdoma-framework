# Brief: site-build-trim-area

## What

Judge every test file of the site-build area (60 files, 10614 lines on main 49106eb475) under the 2026-12-05 keep rule: delete whole files with no keep reason, trim kept files per case, delete every redundant case, and sweep the area's fixtures, runners and script lines. Supersedes the `site-build-test-audit` contract. It waits for `site-build-test-audit`, which finishes its check repair and lands its reviewed deletions first (salvage); files that leaf deleted are recorded as gone.

## Why

Operator, 2026-12-05 (cut-rule re-opened round): "I want to trim as much as possible, and keep only the important deterministic stuff inside. ... we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can  think about and decide." and "we still need to be thorough and delete all of the redundancies." The earlier per-case audits deleted 292 of 3,294 cases (8.9%) in about 30 hours; this leaf applies the 2026-12-05 keep rule in the smaller leaf shape the akrogon change brought (inline implement). Operator, 2026-12-05 (akrogon merge-speed chart, fifth to seventh messages): "There doesn't need to be a sixty-minute cap. ... The main agent, which is slot A, can do all the fixes itself. If it goes above the context, it can compact and continue working." and "the leaves should take on their own part of functionality. But if multiple of them can be parallelized, that's great, and if not, the dependency is still okay." This leaf is one test area, cut by function, with no time cap.

## Done-criteria

1. Each file on this leaf's list still present on the leaf's base ends in one recorded state in `implementation/report.md`: deleted (no keep reason); kept with its named keep reason from the cut-rule 2026-12-05 1a list; kept and trimmed, each removed case with its reason (no keep reason, or redundant with a named surviving case); or gone (an upstream leaf deleted it). The files of the started leaves `site-build-trim-1` and `site-build-trim-2` are theirs; this leaf also judges every file those leaves list under `## Required scope for site-build-trim-rest` in their reports.
2. Every deleted test that touches login and access, money and spend, data loss or an outside service contract has one plant record: the defect planted in a scratch worktree and the named catcher red under it. The P1-P11 protections in the design keep every refusing and allowing case.
3. Files flagged R are judged first: deleted, or the flaky cause fixed in the owning test, helper or product source, with the failure shown under the forced cause and gone after, that run kept as the record.
4. Kept end-to-end spines, the step-bench dependencies, walk-control replays, the renderer sweep, the protections under Area clauses and each case that caught a regression (flag C; failing case titles in `issues/verify-runs.jsonl`) stay unchanged except a recorded cause fix; unmatched titles are listed for the reviewer.
5. The area sweep: every test-data folder, fixture file, custom runner, `run-*-proof.ts` runner and `package.json` line under Area clauses and in the area's folders has a verdict under the keep rule; what no surviving tracked test reads is gone, shown by a run over every tracked test that reads the folder (each surviving reader gives the same result before and after); no owned test-data file exceeds 512 KB except one reported to `verify-collapse` with its waiting reader named.
6. After each coherent group of files, the leaf commits the finished edits and records the completed scope in `implementation/report.md`, so a lost seat or a compaction loses nothing.
7. The report gives counts of files, cases, fixtures and script lines deleted, kept and trimmed.
8. Each deleted or modified test file has one `Test-Change` line, written by script, citing its verdict.
