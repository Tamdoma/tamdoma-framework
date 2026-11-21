# Plan: finished-walk-orphan-entry

Synthesized from `brief.md` and the locked design (skip a completed walk's own unfinished records at blueprint entry, name the left phase on recheck, keep the receipt honest and prune orphan deferrals). Base: 63828a52f399bd44c004c629c3e7df91b89a3ca4.

## Read first

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `enterBlueprintChecked` (unfinished-record refusal ~L983, blueprint-mode record sweep ~L1013), `deleteBlueprintPhaseRecords` (~L780, the sweep the final advance skips), `withProgression` (~L643). Owned.
- `.claude/hooks/infrastructure/walk-receipt.ts` — `buildWalkReceipt` (the `finished` test `phase === 'completed'`, the `completed_at` cast) and the `WalkReceipt` type. Owned.
- `.claude/hooks/scripts/recheck-completion.ts` — `main` (kind dispatch ~L806), `eligibility` (~L688, the `phaseNow !== phase` left-phase reason), `replayDeferred` (~L450), `stillWaiting` (~L714), `workspacePhase` (~L146), `dispatchIdOf` (~L164). Owned.
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — `sameBlueprintIdentity` (~L361): canonical file-key identity; accepts handoff `blueprint` in bare, qualified or repo-path form. Read-only.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `putDeferredProgression` (~L2433): deferral key is `session_id + ':' + (tool_use_id ?? window_key)`. Read-only.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `runEnter`, `seedRecord` (defaults `completed_at: opened+1`, overridable via `record`), `blueprintState`, `setHookField`, `dispatches`. Proof home for criteria 1, 2, 3, 5, 6.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — `runRecheck`, `selectorArgs`, `seedDeferredRecord`, `phaseHandoff`/`dispatchKey`/`setHookField`, `blueprintState`. Proof home for criterion 4 (spawned recheck).
- `.claude/hooks/tests/walk-receipt.test.ts` — pure `buildWalkReceipt` cases (regression guard for criterion 5's entry-shape; saved-file read stays in decisions).
- `.claude/hooks/tests/lost-receipt-replay.test.ts` — the six `completion already passed` assertions (passed records mid-walk or workspace phase equals record phase). None reaches the new branch (D5).
- Grounding gaps: none found (index → Hooks AREA → infrastructure/tests). Lessons consulted: none applies (no paid run, no fixture release, no env pin).

## Decisions

- D1 Skip predicate (entry): refuse an unfinished blueprint-mode record unless its handoff `blueprint` is `sameBlueprintIdentity`-equal to `snapshot.blueprint` AND `snapshot.phase === 'completed'`. No blueprint phase-list resolution and no `phaseIsHistory` (design correction: slot order is ignored and the finished blueprint may stop resolving). A handoff naming another blueprint, a missing `blueprint` field, or a non-completed leaving walk keeps today's refusal with the same text.
- D2 Left-phase refusal (recheck) placement: in `main` after `resolveAttempt` inside the lease lock, before the `kind === 'deferred'` dispatch and before `eligibility`. One guard: `match.phase !== null && phaseNow === 'completed' && match.dispatch.completion_outcome !== 'passed'` → `refused`. This makes the inline, fork, suspended, killed and deferred routes give the one reason, leaves `replayDeferred` untouched (it is reached only after the guard, never refines a passed record), and preserves every mid-walk `eligibility` text including a current parallel-slot sibling's `completion already passed` (slot membership untouched).
- D3 Refusal text: `phase '${match.phase}' cannot be replayed: the walk completed and left it`. It contains no `completion already passed` substring, names the walk-completed cause and the left phase, and prints through the existing `refused: <reason> (step '<step>')` line.
- D4 Deferral prune (entry): while the entry sweep deletes blueprint-mode records, collect `record.session_id + ':' + (record.tool_use_id ?? record.window_key)` (the producer key `putDeferredProgression` writes), then delete those keys from `state.deferred_progressions`, dropping the map when empty. Deferrals naming kept records are untouched. A deleted record's deferral keyed by handoff-path attribute (rewind's rule) is not used: the dispatch-id key is the producer's own key.
- D5 Receipt type: `WalkReceipt.dispatches[].completed_at` becomes `completed_at?: number`; `buildWalkReceipt` emits `record.completed_at` without the `as number` cast, so an unfinished record serializes without the key. No repo code reads the saved file; the only in-memory consumer is `enterBlueprintChecked` (`opened_at` for the receipt path). Design open questions resolved: no existing test assertion reaches the new left-phase branch (the six `lost-receipt-replay` assertions run with `completion_outcome: 'passed'` or `phaseNow` equal to the record's phase); the completed-walk reason is decided once in `main` so both routes give it.
- Brief/design conflicts: none. Credentials: none (`env_names: []`, `grants: []`; no `Missing:` lines in `akrogon status`).

## Units and waves

- Wave 1 — U1 tests (planned, committed red-first before product code). Owns `.claude/hooks/tests/phase-advance-decisions.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`, `.claude/hooks/tests/walk-receipt.test.ts`. No shared test resource; no prerequisite.
- Wave 2 — U2 product. Owns `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/walk-receipt.ts`, `.claude/hooks/scripts/recheck-completion.ts`. Needs U1.
- One unit per wave: **serial-solo**; A implements the plan itself, no workers.
- Doc checklist: no agent doc and no human doc is affected — `enter-blueprint.ts`'s header already describes refusal-then-receipt-then-delete without enumerating reasons, `recheck-completion.ts`'s header names report shapes not refusal texts, and no `.claude/README` or guide cites either refusal string.

## Done-criteria → proof

Each proof command runs through `akrogon run-check --name <label> -- sh -c 'bun test --timeout=30000 --isolate ./<file> -t "<filter>"'`. Sizes: seconds (decisions/receipt), up to ~30s per spawned recheck (replays). Rerun trigger: any change to the three product files or the three test files. No model, outside stage, recording or paid call exists on this leaf; proofs replay no consumer.

1. C1 — completed-walk entry skips its own last-phase orphan: observation is the `runEnter` in-process call on a seeded completed walk holding one unfinished `a4` record and one passed `a4` record of `test-adv-basic`; asserts `entered` and both keys absent from `.hook-state.json`. Product failure it catches: the seed's exact refusal (base: `refused`, `Unfinished blueprint-mode records`). Command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t "enter: a completed walk's own"`.
2. C2 — refusal preserved: same test file's existing case `enter: refuses while unfinished blueprint-mode records stay open` (mid-walk current-slot refusal) plus new case `enter: a completed walk still refuses an unfinished record naming a different blueprint` (orphan handoff `test-adv-par`, leaving snapshot `test-adv-basic` completed → `refused`, message keeps `Unfinished blueprint-mode records`, record kept). Product failure it catches: a too-wide skip that would drop the other-blueprint guard (design B F5). Commands: `-t "enter: refuses while unfinished"` and `-t "enter: a completed walk still refuses"`.
3. C3 — blueprint gained a phase after completion: `enter: a completed walk skips its own record when the leaving blueprint gained a phase` — after seeding, `writeBlueprint` rewrites `test-adv-basic.md` appending `cleanup`; `runEnter` still `entered` (the predicate never resolves the leaving blueprint's phases). Product failure it catches: a `phaseIsHistory`-style check going false when the phase list changes (D K4). Command: `-t "enter: a completed walk skips its own record when the leaving blueprint gained"`.
4. C4 — recheck left-phase reason: spawned `recheck-completion.ts` on criterion-1's starting state (`blueprintState` completed, unfinished + passed `a4` records). Unfinished inline record (kind `completion`, claim path irrelevant — refused before route dispatch): `refused: phase 'a4' cannot be replayed: the walk completed and left it`. Unfinished record carrying a `deferred_progressions` entry (kind `deferred`): same line. Passed record: `refused: completion already passed`. Product failure it catches: today's `completion already passed` on the orphan (base output). Command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts -t "recheck completed-walk"`.
5. C5 — receipt truthfulness: C1's test reads `result.receiptPath` JSON: `finished: true`, `phase: 'completed'`, two dispatches — the orphan with no `completed_at` key, the passed one with its stamp. `bun run hooks:typecheck` (in `checks` via `framework:verify:cheap`) proves the optional type compiles the one in-memory consumer. Product failure it catches: an invented `completed_at` on an unfinished record, or a type error where the entry code assumed it present. Command: `-t "enter: a completed walk's own"` plus `akrogon run-check --name typecheck -- bun run hooks:typecheck`.
6. C6 — no orphan deferral: C1's test seeds `deferred_progressions[sid:tu-orphan]` naming the deleted record plus a keep-alive entry on a surviving direct-mode record; after entry the deleted record's key is absent and the direct-mode deferral remains. Product failure it catches: recheck's `replayKind`/`stillWaiting` resolving a deferral whose record is gone. Same command as C1.

Checked conditions per decision (each value traced to last use; condition cases shown red at planning by a temporary edit, discarded before the test commit):

- CC1 D1 identity check → C2's other-blueprint case: a break dropping the `sameBlueprintIdentity` clause skipped the `test-adv-par` orphan and entered (`cc1-identity-break` log). Edit discarded.
- CC2 D1 completed-walk gate → a break skipping own-blueprint records unconditionally turned the existing mid-walk refusal into `entered` (`cc2-gate-break` log). Edit discarded; the green case is the standing assertion.
- CC3 D2 passed-record precedence → a guard missing the `completion_outcome !== 'passed'` clause printed the new reason on the passed record (`cc3-outcome-break` log). Edit discarded; C4's third assertion is the standing check.
- CC4 D2 blueprint-phase scope → traced: `match.phase` is non-null only for blueprint-mode handoffs, so a completed-workspace direct-mode record keeps `eligibility`'s old path; the new branch cannot reach it. No case required beyond C4's shape (each seeded record is blueprint-mode).
- CC5 D4 dispatch-id key → C6's keep-alive entry: a handoff-attribute prune (rewind's rule) would leave `tu-orphan`'s deferral behind because its entry phase `a4` is not `completed`; the assertion on the surviving+deleted pair covers both directions.
- CC6 D5 optional stamp → a fabricated stamp (`?? record.opened_at`) failed the `'completed_at' in open` assertion (`cc6-stamp-break` log). Edit discarded.

## Red evidence

All runs at worktree head over base 63828a52f3, each through `akrogon run-check`; logs under `implementation/` in the leaf folder.

- Baseline `bun run hooks:typecheck` before edits: `check typecheck-base: 0 check-typecheck-base-1795206870918-3895187.log` (covers the test syntax; `tsconfig.hooks.json` includes the test files).
- C1/C5/C6 entry cases: `check c1-completed-walk-entry: 1 check-c1-completed-walk-entry-1795206831756-3882268.log` — `Expected: "entered", Received: "refused"` on both entry cases; the other-blueprint refusal case passes at base (guard intact).
- C4 recheck: `check c4-recheck-left-phase: 1 check-c4-recheck-left-phase-1795206836379-3883051.log` — `refused: completion already passed (step 'a4')` on the inline orphan: today's exact wrong reason.
- C5 receipt unit: `check c5-receipt-unfinished: 1 check-c5-receipt-unfinished-1795206836208-3883053.log` — `'completed_at' in open` is true at base (key present, value undefined).
- Post-commit sweeps: `check sweep-decisions: 0 check-sweep-decisions-1795206849825-3889315.log` (129 pass, only the two intended reds), `check sweep-receipt: 0 check-sweep-receipt-1795206849515-3889314.log` (5 pass, only the intended red). No existing expectation changed. (Sweep run-checks piped through `tail` for capture, so the wrapper exit is 0; the failing test lines are in the logs.)
- CC1 identity break (skip on `phase === 'completed'` alone): `check cc1-identity-break-1795206916521-3917369.log` — the other-blueprint orphan entered instead of refusing (`Expected: "refused", Received: "entered"`). Edit discarded.
- CC2 gate break (skip on identity alone): `check cc2-gate-break-1795206927818-3919269.log` — the existing mid-walk refusal case entered (`Expected: "refused", Received: "entered"`). Edit discarded.
- CC3 outcome break (guard without `completion_outcome !== 'passed'`): `check cc3-outcome-break-1795206935475-3921606.log` — the passed record printed the new left-phase reason instead of `completion already passed`. Edit discarded.
- CC6 stamp break (`completed_at: record.completed_at ?? record.opened_at`): `check cc6-stamp-break-1795206942075-3924088.log` — `'completed_at' in open` stayed true. Edit discarded.
- CC4 (blueprint-phase scope) traced: `match.phase` is null for direct-mode records, unreachable by the new branch; covered by C4's seeded shapes.
- CC5 (dispatch-id key) covered by the C6 pair assertion (orphan's deferral deleted, direct-mode deferral kept); a handoff-attribute prune cannot remove `session-adv:tu-orphan` while keeping `sess-other:tu-direct` only when keyed by dispatch id, and the deleted record's deferral names no surviving handoff phase.

## Regression checks

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` — whole file: existing entry/refusal/advance cases guard the unchanged refusal and sweep paths.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` — the six `completion already passed` assertions guard D2's precedence.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/walk-receipt.test.ts` — receipt shape cases guard `buildWalkReceipt`.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` — deferred/killed/suspended replay cases guard the `main` guard's placement.
- `bun run hooks:typecheck` — the `completed_at?: number` consumer sweep.
- Configured `cheap` check covers all of the above at merge; this plan adds no `merge_checks`.

## Verification

- The criterion commands above, rerun after U2 lands: all green.
- `grep -n "completion already passed" .claude/hooks/scripts/recheck-completion.ts` — the phrase stays only in `eligibility`.
- `git diff $AKROGON_BASE -- .claude/hooks/infrastructure/ .claude/hooks/scripts/` — only the three named surfaces changed.

## Implementation notes

2026-11-21 — plan.synthesis pass.

- Tests committed red-first on the leaf branch: `bd5cd0fbe5`, three `Test-Change:` trailers (one per touched test file).
- `seedDeferredRecord` in the replays file seeds `completed_at: opened+2`; the deferred-route case deletes it in place so `replayKind` still reads `deferred` while the record is unfinished.
- The C1 test asserts the direct-mode record survives the entry sweep (`enterBlueprintChecked` deletes only blueprint-mode records), which keeps the keep-alive deferral's owner honest for C6.
- `current_phase_index: 4` in `completedWalkState` mirrors `advanceFromChecked`'s final write (`phases.length`); the value is decorative for these tests since `withProgression` parses the snapshot without slot validation.

## Open limitation

- Design's standing dissent stands: a worker still writing when the next blueprint is entered is not caught, same exposure as every mid-walk advance (B F3, unanswered).
- The saved receipt file has no in-repo reader; its downstream consumers (receipt archive readers outside this repo) are unpinned by proof beyond the saved-file read and the typecheck (design D B1 records this).
