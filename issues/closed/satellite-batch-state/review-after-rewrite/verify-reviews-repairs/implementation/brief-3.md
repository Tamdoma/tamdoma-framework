# Sub-brief 3: U3 gate close (wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u3
Creation commit: 46d6aa0cbd6c3c93e75981c5d4eae33d55cf3b1f
Owned paths (edit nothing else): `.claude/workflow/scripts/advance-phase.ts`
No prerequisite. No shared test resource.

## 1. Goal

Implement plan decision D7: `checkGateRule` refuses while a `reviews_with` record opened in this phase entry is unfinished, printing the latest-record branch's hints; `repairAcceptedByGateRerun` skips `reviews_with` records. Done-criterion 3.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` passes fully, including the two red tests:
   - `reviews_with close: an unfinished review record refuses naming the unfinished review` — refusal contains the review record's handoff path, `unfinished`, the agent id, `still running`, and `recheck-completion.ts`.
   - `reviews_with close: the failed-repair cycle closes beside the completed review record` — the cycle failed gate / failed repair (frozen-manifest envelope) / clean completed review / clean latest gate with empty repairs advances.
2. The three fence tests pass as before: plain close beside a completed review, failed review refusal, effort-failure refusal.
3. All 137 pre-existing tests in the file keep passing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/workflow/scripts/advance-phase.ts`:
  - `checkGateRule` (~line 791): the latest-record branch with its `runningWorker`/`recordPositionHint`/`recordReplayHint` composition at the `completed_at === undefined` refusal — copy that exact hint composition.
  - `repairAcceptedByGateRerun` (~line 418): the `postClose` filter and `matchesOrigin` test.
  - `decide` (~line 1178): the `checkGateRule` call; `fromPhase` is available there as `ParsedPhase` (imported type).
  - `handoffRecords`/`viewOf`/`viewFor` (~lines 192-330): the view's `skill` is the handoff's worker skill.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — the `reviews_with close` tests at the file's end and the blueprint fixture `test-adv-review` (phase `review`: skill `test-pa-gate`, `repairs_with: test-pa-repair`, `reviews_with: test-pa-reviewer`). Read them — they pin exact semantics.

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/advance-phase.ts`:
  - `checkGateRule` gains a parameter carrying the closing phase's `reviews_with` value (`string | undefined`), passed from `decide` as `fromPhase.reviews_with`. The `ParsedPhase` type will carry `reviews_with` after wave-1's U1 lands; your unit implements against it independently — if the type is not there yet in your worktree, read the field structurally (the parse does not exist yet either; the blueprint fixture in the test declares it and the close must read it). IMPORTANT: the `reviews_with` value must come from the parsed phase — check how `decide` obtains `fromPhase` and whether `parseBlueprintPhases` in the worktree's phase-actor.ts already exposes `reviews_with`. Since wave-1 lands separately, design your implementation so it reads `fromPhase.reviews_with` when present; if `ParsedPhase` lacks the field in your base commit, add the field to phase-actor.ts's type AND the normalizePhase parse as part of your unit ONLY IF NEEDED to compile — but first check: phase-actor.ts is owned by U1. The cleaner resolution: implement reading `(fromPhase as { reviews_with?: string }).reviews_with` so phase-actor.ts stays untouched by you. Types must stay strict: a single widening cast at that one read is acceptable; do not re-type the module.
  - In `checkGateRule`, after the unfinished-latest check and before or after the failure-evidence scan (same ordering class): when `reviewsWith` is defined, refuse for any record in `records` whose view skill equals `reviewsWith` (case-normalized the way views carry it — check what normalization `viewOf` applies; the handoff skill is stored verbatim, compare lowercased), opened after `enteredAt`, with `completed_at === undefined`. Refusal text: `review record <handoff_path> for phase <from> is unfinished` plus the same `${runningWorker(...)}${recordPositionHint(...)}${recordReplayHint(...)}` fragments the latest-record branch prints. Multiple unfinished reviews: join them the way the non-gate branch joins unfinished records (comma-separated mentions).
  - `repairAcceptedByGateRerun`: filter `postClose` to records whose view skill equals the origin gate's skill BEFORE the `every(matchesOrigin)` test — review records (and any other non-gate-skill record) can no longer break the `every`. Do not change the `matchesOrigin` logic itself. The attempt-records path below it needs no change.
  - The failure-evidence scan and `pendingRefusals` effort-failure scan are already skill-agnostic — no change.
- Interfaces consumed unchanged: `PhaseRecord`, `HandoffView`, hint helpers.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Red planned tests are the proof. Exception: none.
- Do not edit `phase-actor.ts` — U1 owns it. The structural read above exists precisely to keep the ownership boundary. Exception: a revised brief from A.
- Do not change the gate-close shape otherwise: repairs.json binding, retired-design logic, operator dispositions stay untouched. Exception: none.
- Do not add refusal paths for completed or no-record reviews — completed reviews never block (design L4). Exception: none.
- Never run any `git stash` subcommand. To set work aside, commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: 1 file, under 25 turns.

1. Read the tests and `advance-phase.ts` sections. Implement the unfinished-review scan in `checkGateRule` and the `postClose` filter in `repairAcceptedByGateRerun` (criteria 1).
2. Run `akrogon run-check --name u3-advance -- bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` — expect the full file green (criteria 1-3). Note: the type read may compile-fail if `ParsedPhase` has no `reviews_with` — use the structural cast described in section 4.
3. Make the unit's single commit on top of the creation commit and return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u3-advance -- bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts`

Cite the `check <label>: <exit> <path>` line. Never run `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

phase-advance-decisions.test.ts fully green with cited check line. One commit. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
