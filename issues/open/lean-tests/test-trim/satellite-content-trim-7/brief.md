# Brief: satellite-content-trim-7

## What

Judge every test file on this leaf's list (1 files, 10370 lines on main 49106eb475) under the 2026-12-05 keep rule: delete whole files with no keep reason, trim kept files per case, delete every redundant case, and remove fixtures and script lines only these files use. Work stops at 60 minutes; what is not judged by then goes to `satellite-content-trim-rest`. Supersedes the `satellite-content-test-audit` contract for these files. It waits for `satellite-content-test-audit`, which lands its reviewed deletions first (salvage); files that leaf deleted are recorded as gone.

## Why

Operator, 2026-12-05 (cut-rule re-opened round): "I want to trim as much as possible, and keep only the important deterministic stuff inside. ... we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can  think about and decide." and "we still need to be thorough and delete all of the redundancies." The earlier per-case audits deleted 292 of 3,294 cases (8.9%) in about 30 hours; this leaf applies the 2026-12-05 keep rule in the smaller leaf shape the akrogon change brought (inline implement).

## Done-criteria

1. Each listed file still present on the leaf's base ends in one recorded state in `implementation/report.md`: deleted (no keep reason); kept with its named keep reason from the cut-rule 2026-12-05 1a list; kept and trimmed, each removed case with its reason (no keep reason, or redundant with a named surviving case); gone (an upstream leaf deleted it); or handed on unchanged to `satellite-content-trim-rest` under criterion 6, naming the first unjudged case when the file was partly judged.
2. Every deleted test that touches login and access, money and spend, data loss or an outside service contract has one plant record: the defect planted in a scratch worktree and the named catcher red under it. The P1-P11 protections in the design keep every refusing and allowing case.
3. Files flagged R are judged first: deleted, or the flaky cause fixed in the owning test, helper or product source, with the failure shown under the forced cause and gone after, that run kept as the record.
4. Kept end-to-end spines, the step-bench dependencies, walk-control replays, the renderer sweep, the protections named under Area clauses and each case that caught a regression (flag C; failing case titles in `issues/verify-runs.jsonl`) stay unchanged except a recorded cause fix; unmatched titles are listed for the reviewer.
5. A fixture, runner or `package.json` line that only tests on this leaf's list read, and no surviving tracked test reads, is gone, shown by a grep over tracked tests; anything another file reads stays for the area sweep in `satellite-content-trim-rest`.
6. When implement wall time, counted from this leaf's first implement `visit_start` row in `issues/timings.jsonl`, reaches 60 minutes the leaf commits its finished verdicts and lists every unjudged file and every kept file not yet trimmed under `## Required scope for satellite-content-trim-rest` in the report; an empty list is written `none`.
7. The report gives counts of files and cases deleted, kept and trimmed.
8. Each deleted or modified test file has one `Test-Change` line, written by script, citing its verdict.
