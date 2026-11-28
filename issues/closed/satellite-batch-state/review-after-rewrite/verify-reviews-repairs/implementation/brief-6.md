# Sub-brief 6: U6 live-replay driver + checker (wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u6
Creation commit: 765d831412e83f1e0dd44482fa400860e99d024b
Owned paths (edit nothing else): `.claude/workflow/scripts/run-satellite-live-replay.ts`, `.claude/workflow/scripts/check-satellite-live-replay.ts`
No prerequisite within the leaf. No shared test resource.

## 1. Goal

Implement plan decisions D12 and D13: the live-replay driver drives the repair round (halted gate-2, re-review session, accepted gate-3) and the checker asserts the re-review ordering plus exactly three receipt gates. Done-criterion 3 (the live chain shape). IMPORTANT: the driver's new steps cannot be proven live in this leaf — the recording is explicit operator debt (design gating proof). Your proof is the offline checker.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` passes fully:
   - the six positives pass against the updated builder (already committed),
   - the new negative passes: an evidence set with gate-2 as accepted and no re-review events fails the checker naming `repair-round-order` in its output,
   - the negative fixtures keep failing their own named checks.
2. The driver's round matches the design exactly: failed gate-1 → repair session → finalize rerun → gate-2 halted `VERIFY_COPY_REVIEW_DUE` with NO receipt written → write-review-copy session → gate-3 accepted with a receipt. Proof here is code review plus the checker — state it as such.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/workflow/scripts/run-satellite-live-replay.ts`: `runGatePhase` (~lines 140-190), `runSession`/`runStep` (~lines 240-285), the three-round loop (~lines 762-860), the round shape with `key`, `runRepair`, `gatePhase` — and how `writeReport` consumes `round.gateReceipt` (array filter at ~lines 880-900).
- `.claude/workflow/scripts/check-satellite-live-replay.ts` lines 250-460: `checkCompletedGateUnits` (review records excluded at line 264 — keep that), `dispatchCount`/`eventCount`/`unitsMatched`, `checkGates`, `checkRepairRoundOrder` (the stub at lines 380-383 returning []).
- The committed updated builder + fixtures: `.claude/hooks/tests/check-satellite-live-replay.test.ts` (the `positive()` builder with gate-3 accepted + sess-re-review; the new negative test; note `mutate.b` in `.claude/workflow/scripts/fixtures/satellite-live-replay/repair-round-order.json` already targets `tu-content-verify-gate-3`). Read them — they pin the exact expectations.

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/run-satellite-live-replay.ts`:
  - `runGatePhase` gains an `expectHalt` flag (or a separate function — pick the smaller diff consistent with file style): when the gate exits non-zero and stdout contains `VERIFY_COPY_REVIEW_DUE`, with `expectHalt` set this is the EXPECTED outcome — return the receipt path as null and the output; a halted gate writes NO receipt file. When `expectHalt` is not set, a `VERIFY_COPY_REVIEW_DUE`-halted gate is a driver failure (throw with output) — because the ordinary rounds must never halt (their content passes the sealed review).
  - IMPORTANT ordering detail: the gate halts only when the copy-review record is stale. The record gets sealed during the write stage's lane Exit (already part of the existing flow — verify by reading how the write stage seals, e.g. `run-satellite-write-stage.ts` or the lane Exit; if the live flow seals per the satellite lane, the gate-2 halt comes only from the fault + repair changing the body). The driver itself seals nothing.
  - The repair round (the round whose gate-1 fails from the planted fault — currently the content round; read how rounds are keyed): after `finalizeRun` (the existing rerun step), run gate-2 with `expectHalt`; assert the output contains `VERIFY_COPY_REVIEW_DUE` (a missing halt line is a driver failure — it means the seal never happened or the body didn't change); then run the re-review session: `unitId` `content-re-review`, `skill` `write-review-copy`, `runner lane`, `runnerValue` the same content-verify handoff id pattern used for the original review (read how the existing content-review session builds `runnerValue`/`handoffPath`), a handoff written into the handoffs root with `unit_ids` exactly the printed list from the halted gate output (parse the `unit_ids: …` segment), and a prompt instructing the review of those pages (read how the existing review session prompt is built — copy its shape, changing only the unit list); then gate-3 without `expectHalt` — must exit 0 and write its receipt.
  - The round report shape gains what it needs for the checker-visible facts: the driver report already records sessions/gates/receipts; the re-review session is one more session and gate-3 one more receipt gate. `writeReport` needs no change if it consumes sessions generically — verify.
  - The `tu-content-verify-gate-2` vs `tu-content-verify-gate-3` unit ids: keep the existing scheme (`<unit>-verify-gate-<n>`); the accepted content gate becomes gate-3.
- `.claude/workflow/scripts/check-satellite-live-replay.ts`:
  - `checkRepairRoundOrder` (currently a stub returning []): implement it against the events/report passed in — read what data the checker receives. Required logic, per the design: when a repair round exists (repair session for a unit whose gate-1 failed), the checker verifies: (a) a `content-verify` gate dispatch for gate-2 exists with NO completed event (it halted — represented how? read how events are recorded: the builder uses `events` lines with `dispatched`/`completed` per unit; gate-2's dispatch exists and `ev.completed` never fires for it OR fires as `failed` — read how the existing checker treats failed units and match the builder's encoding: the builder writes `'content-verify','dispatched','tu-content-verify-gate-2'` and `'content-verify','failed','tu-content-verify-gate-2'` at the same timestamp, plus the re-review dispatch), (b) the `write-review-copy` session dispatch for the re-review unit exists AFTER the gate-2 failure and BEFORE the gate-3 dispatch, (c) the accepted content gate is `tu-content-verify-gate-3`. When the ordering is violated or the re-review is absent, return a failure entry naming `repair-round-order` — match the shape of the other check functions' return entries exactly (read `checkDispatchedLanes` etc. for the `{check, detail}` shape).
  - `checkGates`: unchanged — exactly three receipt gates is already its assertion.
  - Where is `checkRepairRoundOrder` called? If the stub is never called, wire it into the main check flow alongside the other checks — read the main driver of the checker.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture json — the builder and mutate fixtures are already committed. Exception: none.
- Do not add skip seals to this driver — the live replay carries the real review session (plan D11). Exception: none.
- Do not run the live driver end-to-end — it launches real sessions (cost) and the recording is operator debt. Exception: none.
- Do not weaken any existing checker assertion to make negatives pass — the negatives must fail their own named checks. Exception: none.
- Never run any `git stash` subcommand. To set work aside, commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: 2 files, under 30 turns.

1. Read the builder test, the fixtures, and both scripts. Implement `checkRepairRoundOrder` in the checker and wire it in if unwired. Run `akrogon run-check --name u6-checker -- bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` (criterion 1). Iterate until green.
2. Implement the driver round changes (criterion 2): `expectHalt`, the re-review session, gate-3. Proof: re-read the diff against the design sequence; there is no live execution in this leaf.
3. Make the unit's single commit and return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u6-checker -- bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`

Cite the `check <label>: <exit> <path>` line. Never run `akrogon verify`, the full suite, or the live driver.

## 8. Done-when, evidence and report

Criterion 1 green with cited check line; criterion 2 evidenced by the diff itself. One commit. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
