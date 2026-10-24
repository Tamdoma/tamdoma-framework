# Brief: fork lanes (blind fork notes)

Reading rule: read process text by named section for the step you answer; locate the section before reading it, batch independent reads with bounded output, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code and logs you inspect as evidence may be read as needed.

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/INTAKE.md
Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/CHART.md
Current fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/forks/lanes.md
Related forks (taken): forks/capture-cost.md and forks/spawn-cost.md in the same chart folder.

Locks: same assertions and the same red/green verdicts for every check `bun run framework:verify` runs today; full suite once per leaf at merge; speed, accuracy and cost all count; operator goal "the most elegant systemic issues. Always better to remove redundancies and complicated code first before adding and stacking new code."

Operator answers, verbatim, 2026-10-19: round 1 "1a | 2a | 3b |"; round 2 "1a | 2a | 3a |".

Do not run any test, verify or browser command: seat A is running a measured `framework:verify:core` on this host now and extra load would spoil it. Read code, logs (issues/verify-runs.jsonl, `akrogon log <path>` merge logs) and chart history (issues/chart/verify-speed, issues/chart/merge-flow, issues/chart/test-cost) only.

Task: blind notes per question in the fork, your own position and not a review of anyone: the pick with reason and cost; each rejected option with reason; evidence with tier, source and date; pitfalls with what removes each; questions the fork does not ask. No paid model calls; change no repository file.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/slots/lanes-<your seat letter>.md
