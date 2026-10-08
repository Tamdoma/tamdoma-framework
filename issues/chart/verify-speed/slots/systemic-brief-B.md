# Fork notes brief · verify-speed · Q1 reshaped · slot B

Blind: do not read map-merged.md updates, systemic-A.md, or the other slot's systemic file. Read-only; no full suites.

## Context
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/INTAKE.md
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/forks/verify-shape.md (Question, Carries, and the operator question appended at the end). Ignore its Findings section.
- Locks that the operator may now reopen: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/../verify-gate/forks/gate-composition.md (2c full verify every merge, no subset at merge), reporting-main-run.md (2a no nightly).
- Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/../bun-spawnsync-stall/ (selftest hang, owned elsewhere).

## Operator correction, verbatim
"1 - Can we actually split that so it doesn't exist at all as a one bundle of tests? I want to take it from the systems thinking point. ight now we have the stock and flow. The flow is the incoming testing and the stock is this huge pile of tests that are done in one order. But think about it as a systems thinker. Do we actually even need to have as many tests? And can we actually split them inside of the framework? Is there a more elegant, more systemic solution to this?"

## Task
Answer the reshaped Q1 as blind notes, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md (Blind peer exchange: five parts: pick with reason and cost; each rejected option with reason; evidence with tier, source, date; pitfalls with what removes each; questions the fork does not ask). Cover:
1. The system as stocks and flows: what the real stock, inflow, outflow and bottleneck are (merge queue, verify minutes, leaves per verify), and which leverage point removes the problem class rather than tuning a parameter.
2. Can the suite be split inside the framework so there is no single bundle: e.g. per-skill/area ownership with a real dependency graph, test size tiers (small every merge, large only when their area changes), splitting framework into independently verified parts. Find concrete evidence in this repo of how coupled the areas are (shared libraries, hooks, checksums.json, package.json) and why test:changed selected everything in 59/60 commits.
3. Do we need this many tests: evidence of redundant or low-signal tests (duplicate invocations, e2e that re-prove unit-level facts, tests that never failed), and what a pruning rule would look like.
4. Practitioners who ran this at scale (e.g. Google TAP / test sizes, Uber SubmitQueue, Rust bors rollups, Fowler test pyramid, Meadows leverage points), with where they agree, disagree, and which conditions flip their advice here.

## Return
Write to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/slots/systemic-B.md in one go when finished.
