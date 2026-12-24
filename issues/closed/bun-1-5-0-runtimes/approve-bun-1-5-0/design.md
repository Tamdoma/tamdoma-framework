# Design: approve-bun-1-5-0

## Binding decisions, verbatim

### Operator, 2026-12-24

"approve 1.5 and make it work"

### issues/chart/bun-1-5-0-runtimes/forks/settled.md `## Taken` (A's picks under full autopilot, not operator words)

- Take the 52 `runtimes.json` files the sweep wrote, with no hand edit.
- Fix the two test helpers with a timer.
- Do not bring the sweep command back.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means: no new test. The kept tests are already red for the real failure.

## Leaf architecture

- Owned: `renderers/*/runtimes.json`, the sleep helper inside `run-with-root-state-guard.test.ts`, `fixtures/agent-ledger/lock-holder.ts`.
- `runtimes.json` is outside each renderer's `closure.json`, so no bundle hash changes.
- Exclusions: renderer bundles, recorded expectations, `render-sites.ts`, `run-verify-stages.ts`, the mise config, #1101, #1102.
- Any other red on 1.5.0 found by the full lanes is fixed here only when Bun 1.5.0 causes it.
