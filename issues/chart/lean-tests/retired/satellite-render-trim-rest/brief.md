# Brief: satellite-render-trim-rest

## What

Finish the satellite-render area after its parts land: judge what their reports list under `## Required scope for satellite-render-trim-rest`, then sweep the area's shared fixtures, runners and script lines under the 2026-12-05 keep rule, with a 60-minute cap. Parts: `satellite-render-trim-1`, `satellite-render-trim-2`, `satellite-render-trim-3`, `satellite-render-trim-4`, `satellite-render-trim-5`, `satellite-render-trim-6`, `satellite-render-trim-7`, `satellite-render-trim-8`, `satellite-render-trim-9`, `satellite-render-trim-10`.

## Why

Operator, 2026-12-05 (cut-rule re-opened round): "I want to trim as much as possible, and keep only the important deterministic stuff inside. ... we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can  think about and decide." and "we still need to be thorough and delete all of the redundancies." The earlier per-case audits deleted 292 of 3,294 cases (8.9%) in about 30 hours; this leaf applies the 2026-12-05 keep rule in the smaller leaf shape the akrogon change brought (inline implement). Cut-rule 4a: an area is done when its unjudged list is empty; this is the area's named follow-up leaf, and it owns the cross-part sweep so parallel parts never edit a shared fixture or script line.

## Done-criteria

1. Each file listed under `## Required scope for satellite-render-trim-rest` in the reports of the area parts ends in one of the part states (deleted, kept with reason, kept and trimmed, gone), recorded in `implementation/report.md`, starting at the named first unjudged case for a partly judged file.
2. The area sweep: every test-data folder, fixture file, custom runner, `run-*-proof.ts` runner and `package.json` line under Area clauses and in the area's folders has a verdict under the keep rule; what no surviving tracked test reads is gone, shown by a run over every tracked test that reads the folder (each surviving reader gives the same result before and after); no owned test-data file exceeds 512 KB except one reported to `verify-collapse` with its waiting reader named.
3. Every deleted test that touches login and access, money and spend, data loss or an outside service contract has one plant record (defect planted, named catcher red). The P1-P11 protections keep every refusing and allowing case.
4. When implement wall time, counted from this leaf's first implement `visit_start` row in `issues/timings.jsonl`, reaches 60 minutes the leaf commits its finished verdicts and lists what is left under `## Required scope for a further leaf` in the report for the door; an empty list is written `none`.
5. The report gives counts of files, cases, fixtures and script lines deleted, kept and trimmed.
6. Each deleted or modified test file has one `Test-Change` line, written by script, citing its verdict.
