# Review B: reconcile-log-retry

Base: 228e92c2478fded235379c785f15a60e18e06b0d (AKROGON_BASE)
Reviewed head: 572c5435 (feat(apply-framework-update): no-mutation reconcile logs keep merge range retryable)

## Verification evidence

- `bun run test:apply-framework-update-reconcile` — 91 assertions passed (worker log `.temp/reconcile-log-retry/fixtures.log`).
- `bun run skills:typecheck` — exit 0.
- `bun run hooks:parity` — 35 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok`.
- `bun run hooks:verify` — exit 0 (run by B after the worker).
- Diff inspected in full: `run-reconcile.ts` (+25/−13 region), `run-fixtures.ts` (+154), `SKILL.md` (+2).

## Findings

### F1 — Fix: declared `log_path` contract breaks for no-mutation runs

`main` now writes the log to a derived suffixed path while the handoff still declares the mutation-form `log_path` (plan D2). The hook side keys log-consumption enforcement to the declared path:

- `posttool-skill.ts:47` — `resolveSkillLogPath` returns `handoff.outputs.log_path` whenever present, so `setPendingLogRead` records the mutation-form path.
- `pending-log-read.ts` (priority 10, active in `engine.ts:26`) — warns at 3 tool calls and blocks all Agent/Skill spawns at 5 while any entry is unread.
- `posttool-read.ts:42` — clears an entry only on a strict path match.

After a no-mutation run the declared path never exists. If the orchestrator reads the real log via the `Log:` line (which now correctly prints the suffixed path), the pending entry never clears and spawns wedge after 5 calls against a phantom path. If it reads the declared path per the NOTICE, the gate clears on the attempt but the actual log is never consumed. Either way the contract in `handoff-schema.md:277` ("hooks read `log_path` to set pending log enforcement") no longer holds for the no-mutation lane.

Reproducible defect against a live contract → Fix. Candidate repair: prefer the `Log:`-line path in `resolveSkillLogPath` when present, falling back to declared `log_path` — the gate then tracks the artifact that exists. The divergence itself is mandated by the design (the producer cannot know the outcome when declaring), so the consumer side must tolerate it.

## Nits

None.

## Verdict

fix — F1 is a broken contract introduced by this diff.
