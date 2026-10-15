# Drift check

## Question
Q3. Which declared save paths does the live reachability scan probe through the real spec-path decision, and how are placeholder-rooted declarations handled?

## Findings
- `scanLiveWriteLaneReachability` (`.claude/hooks/validation/validate-write-lane-reachability.ts:132`, live test `write-lane-reachability.test.ts:252`) reads only registry `produces`; its materializer substitutes only `[workspace]` and `[project]` (:46-56). It is green while #231 reproduces (A,B,C).
- 87 subroutine `outputs_written` paths: 26 `.spec`-rooted and statically decidable, including both blocked writers; 54 placeholder-rooted such as `[deliverable_dir]/findings.json` (C).
- Blueprints spell out some placeholder-rooted locations, e.g. `.claude/workspaces/seo/blueprints/technical-seo-audit.md:72-73` (B,C).
- B: literal prose paths may be reads or examples; keep them labelled separately from writer contracts and never make a scan a runtime allowlist.

## Taken
Operator 2026-10-13: "3a |". 3a: the live scan also probes every `.spec`-rooted subroutine `outputs_written` path and every save path a workspace blueprint names, with trailing placeholders replaced by a dummy segment, through the real `decideSpecPath`. Any block fails the blocking selftest and names the source file. Placeholder-rooted declarations are reported once as a named count, never as failures. Each probe is labelled by source (writer contract or blueprint). Read-only and example paths are not probed. No scan result becomes a runtime allowlist.

Handoff Q5, operator 2026-10-13: "5a | 6a |" (raised by leaf review B F2 and C 4). 5a amends 3a: the scan probes every literal `.spec/` path a workspace blueprint names, reads included, because the text does not mark reads from writes and a blocked read path means its writer is blocked too. Folder mentions are probed with sample files inside. `_template.md` and paths whose first segment under `.spec/` is a placeholder are counted, not probed. Measured on main 92b9f3131: 526 literal blueprint paths, 19 blocked, 14 of them the #231 class, the other 5 folder mentions (`logs/`, `browser-automation/runs/<run-id>/`) and template rows that the sample-file and count rules cover.
