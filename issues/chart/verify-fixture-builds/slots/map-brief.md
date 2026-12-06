# Brief: opening map, verify-input-cache (V3) and verify-fixture-builds (V2) — slots B, C, D

Map both charts on your own. Do not read any other slot's map-*.md.

Inputs (read):
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-input-cache/INTAKE.md and forks/merge-run-shape.md (Taken: full verify stays at every merge, V3 only)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-fixture-builds/INTAKE.md
- Signposts taken (locks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-fixture-builds/forks/signposts.md `## Taken` (1a quality then CPU then wall time; 2a V3 log-only first; 3a measured paired lane runs, never repeated full verifies; 4a framework only; 5a V3 first, V2 measured after the trims)
- Plan as adopted: slots/plan-final-shape.md `## After the final check` items 5 and 6 (V2 measurement and proof instrument)
- In flight in framework (do not duplicate): issues/open/lean-tests/test-trim/ (verify-lane-split, verify-collapse, *-trim-area leaves, all not started)
- Live surfaces: framework package.json verify scripts; .claude/hooks/scripts/run-verify-stages.ts; the rerun path (`framework:rerun`); dev-build-emdash and dev-build-astro test helpers; akrogon src/verify.ts (green receipt reuse by tree and command, base compare, rerun) as the caller

Return, compact, with path or command evidence and tier for each claim:
1. V3: the forks that change the outcome. At least: what a lane's declared inputs are and who keeps that list true; where the green record lives and what keys it; how the shadow (log-only) window is judged and how long; how a skip shows in the verify log and to akrogon's rerun, slow-merge and base-compare logic; what happens on main for a lane that was skipped. Practitioners who did this at scale (Bazel, Turborepo, Nx, Gradle build cache, Google TAP, etc.), where they agree, and what flips their advice.
2. V2: where repeated setup actually sits (copy, install, convert, build), what can be shared across test files and lanes without stale reuse, and whether it is worth doing after V3 and the trims.
3. Pitfalls over the work's lifetime and what removes each.
4. Proposed split into leaves by function, with real dependencies only (including on the test-trim leaves), and each leaf's observable done-criteria under signpost 3a.
5. Anything you would ask that this brief does not.

Do not change any file other than your return file. Do not run framework:verify or whole lanes; small reads and single-file greps only.

Reading rule: read process text by named section, batch independent reads, read content you already hold at most once; reads name sections, never line ranges. A section you have not read, content that changed or content lost to compaction stays readable; the full source is allowed when it is the subject of the work.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-fixture-builds/slots/map-<your letter>.md (B, C or D).
Report step: after writing it, run `hc send t57w "done <your letter>: <return path>"`.
