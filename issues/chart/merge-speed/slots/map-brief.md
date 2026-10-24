# Brief: opening map, merge-speed (blind)

Reading rule: read process text by named section for the step you answer; locate the section before reading it, batch independent reads with bounded output, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code and logs you inspect as evidence may be read as needed.

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-speed/INTAKE.md
Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-speed/CHART.md

Locks from earlier charts in the same repo (read their CHART.md and forks only as needed): every check `bun run framework:verify` runs keeps its assertions and red/green verdict (suite-reshape); the full suite runs at merge, and merge-time subset selection, a dependency map and a nightly run were rejected (verify-speed, Off route); `framework:verify:fast` beside core as a sixth lane was not chosen, selftest under browser load (verify-speed, Off route). Operator goal: "We're searching for the most elegant systemic issues. Always better to remove redundancies and complicated code first before adding and stacking new code."

Prior speed charts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed, suite-reshape, test-cost, merge-flow, merge-gate, merge-green-rate, leaf-speed, capture-session.

Live surfaces: framework at origin/main (/home/ivan/Work/infra/tamdoma/framework): package.json `framework:verify*` scripts, .claude/hooks/scripts/run-verify-stages.ts and run-with-root-state-guard.ts, the core members' tests; framework issues/verify-runs.jsonl, merge-attempts.jsonl, timings.jsonl, log.jsonl; verify logs through `akrogon log <path>`; akrogon (/home/ivan/Work/infra/akrogon) merge path: src/verify.ts, src/land, src/batch.ts, src/turn.ts and the merge-issue skill at /home/ivan/.claude/skills/merge-issue/SKILL.md.

Do not run `framework:verify`, `framework:verify:core` or any browser suite: A is running one timed measurement on this host now and a second run would distort it. Small reads, greps and log parsing are fine.

Task: map the territory blind, your own position and not a review of anyone. Cover: what sets a framework merge's wall time from merge start to landed (verify stages, setup, queue wait, batching, red-run retries, anything else); which parts are redundant or removable before anything is added; the material forks with options, what each could break or invite later; practitioner or primary sources where they exist; pitfalls with what removes each; questions you would ask. Run no paid model calls and change no repository file.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-speed/slots/map-<your seat letter>.md
