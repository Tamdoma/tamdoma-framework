# Design: move-pins-to-56

## Binding decisions, verbatim

### Operator, 2026-12-24

"Now that Opus 5.6 and Sonnet 5.6 are out, let's replace the old 5.5 versions of both in the framework for skills across the board. Full autopilot mode. Direct route (should be a simple search and replace, but challenge me on that if needed)."

### Scope, issues/chart/claude-56-pins/forks/scope.md `## Taken` (A's picks under full autopilot, not operator words)

- 1a: move everything that decides what the next run uses, keep everything that says what a past run used. Foreclosed: rewriting records.
- 2a: keep each pinned effort. Foreclosed: re-tuning.
- 3a: keep the oracle bases, add one dated comment and one line in each pin record. Foreclosed: a new basis kind per row.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means: no new test. Kept tests already catch a wrong pin (`contracts:verify`, `contracts-verify.test.ts`, the slot-pin guard tests). Tests that hard-code the live pin get the new ID. Recordings are never hand-patched.

## Leaf architecture

- Owned: the 98 top-level SKILL.md files with a 5.5 pin, `batch-slot-pool.json`, the `meta-create-skill` templates, `contracts-verify.ts`, the capture, record, run and check scripts under `.claude/` that name a 5.5 ID, `bench.ts`, `provider-capabilities.json`, `record-design-step.ts`, the pin-record notes, the pin line in `satellite-network-v2.md`, and the tests whose expectation is the live pin.
- `check-variant-count-proofs.ts` replays committed 5.5 evidence and checks fresh runs with one constant. It compares the child models with the `model` the evidence itself records, which `run-variant-count-proofs.ts` writes from its launch pin.
- Evidence folder names typed as `opus-5-5-medium` or `sonnet-5-5-high` move with the pins. The `bench.ts` slug and the `capture-website.ts` label name the same folder and move together.
- Exclusions: recordings, fixtures copied from past runs, `bench/baseline.md`, `bench/results.jsonl`, pin-test rows, `issues/`, `learnings/`, tests that use a 5.5 ID only as sample data and stay green, Haiku and Fable pins, older IDs.
- State or precondition changes: `effort-guard.ts` compares worker and slot pins by exact ID, so all skills and the pool move in one commit.
