# Brief 9: transition fixtures via genesis entry (C14 remainder)

## 1. Goal

Make `transition-single.fixtures.ts` and `transition-five.fixtures.ts` pass by routing their new-runner steps through the test-only genesis entry with the fixture chain's genesis, collapsing stop-then-overwrite into single adoption runs. Plan criterion C14 and decisions D4, D5, D6 plus brief-8 notes M2/M4. This brief supersedes brief 8's no-flow-change rule for these two files only. Outcome: both files exit 0 singly.

## 2. Numbered acceptance criteria

- T1: `transition-single.fixtures.ts` exits 0 singly. The new-runner completion step runs through `test/run-with-genesis.ts` with genesis `OLD_BASE` (already a full SHA in the file), exits 0 in a single run, and all downstream asserts (marker, owned match, commit delta, forward line where applicable) hold.
- T2: `transition-five.fixtures.ts` exits 0 singly, same shape as T1 with its own `OLD_BASE`.
- T3: no old-runner step is touched (only new-runner `spawnBun(NEW_RUNNER, ...)` invocations change target and args). The abort-exception path stays covered: at least one step still exercises MERGE_HEAD abort through the new entry.
- If any overlapping consumer HEAD tuple refuses `unmatched-overlap` with the correct genesis, stop and report the refusal paths verbatim as a mismatch (the transition premise itself would contradict Q37); do not delete, relocate, or edit-around consumer state to force green. Paste both files' final ok lines.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` (full file)
- `.claude/skills/admin-factory-update/test/transition-five.fixtures.ts` (full file)
- `.claude/skills/admin-factory-update/test/run-with-genesis.ts` (usage: `--genesis <sha> [--check] [--overwrite] [<ref>]`)
- `.claude/skills/admin-factory-update/test/lifecycle-first-adoption.fixtures.ts` diverged case (the authorized stop-to-adoption rewrite pattern from brief 8)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C14, D4-D6
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Prior red evidence: `/tmp/brief8-logs/transition-single.log`, `/tmp/brief8-logs/transition-five.log` (`Release history ended ... before reaching genesis b8026b2b...`, exit 1 where exit 2 was expected). Open the index only on a gap.

## 4. Change list and needed interfaces

Two files only: `transition-single.fixtures.ts`, `transition-five.fixtures.ts`.

Mechanics: the published release R1 chains first-parent to the `OLD_BASE` main commit (`R1 -> main-tip -> OLD_BASE`, one main commit ahead at most). Passing `OLD_BASE` as `--genesis` makes the shipped walk read exactly those trees, so consumer HEAD entries with old-base blobs are recognized and the adoption completes exit 0. Concretely per file: define the genesis-entry path next to `NEW_RUNNER` (same `LIVE_ROOT`-relative form), extend or wrap the local `spawnBun` for new-runner steps to invoke `run-with-genesis.ts --genesis <OLD_BASE>`, replace each `stopped exit 2 → --overwrite` pair on a new-runner step with one exit-0 adoption run (drop seed-line asserts there), keep every downstream assert that still applies (marker names release, owned matches release, commit delta adjusted to the collapsed runs, forward line). The old updater is invoked from its materialized old checkout, never through the new entry.

## 5. Do-not, reasons and exceptions

- Do not touch U, harness, replay, package.json, SKILL.md, or any other fixture (green files must stay green; a failure caused by shared files is a mismatch with pasted evidence). Exception: a revised brief from B.
- Do not alter consumer or framework setup (overlays, old bases, publish order) to force green; only the runner invocation and its expectations change. Exception: none.
- Do not weaken downstream asserts (marker, owned-match, delta, forward line stay exact; delta counts change only by the collapsed runs). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because setup and shared files are locked and the transition premise must prove itself, not be edited into passing; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read both transition files end to end plus the red logs and the first-adoption pattern (all criteria).
2. In `transition-single`, rewire new-runner steps to the genesis entry with `OLD_BASE`, collapse stop-overwrite pairs to single adoption runs, adjust delta counts (T1, T3).
3. Run `transition-single` singly; paste ok lines or the exact refusal/failure output. On `unmatched-overlap`, stop per section 2 T3 (T1).
4. Repeat steps 2-3 for `transition-five` (T2, T3).
5. Run section 7 commands.
- Advisory: 2 files, under 12 turns (both runs are slow live-clone flows); beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/transition-single.fixtures.ts
bun .claude/skills/admin-factory-update/test/transition-five.fixtures.ts
```

## 8. Done-when, evidence and report

Done when both files exit 0 singly with pasted ok lines (or one documented T3 mismatch with verbatim refusals), T3 verified, and section 7 run. List each collapsed stop-overwrite pair and each delta-count change.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
