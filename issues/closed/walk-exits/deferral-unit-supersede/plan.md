# Plan: deferral-unit-supersede

`advance-phase.ts` stops listing a `deferred_progressions` entry once every unit of its handoff is proven complete and current by later clear dispatches of the same skill — one predicate extracted out of the replacement arm of `unitsProvenComplete`, called by both `unitsProvenComplete` and the deferred loop. Phase advance deletes the closing phase's deferrals through a sweep option on `deleteBlueprintPhaseRecords`, enabled only by the `advance-phase.ts` caller. Base 8db219ee4b, reds recorded below.

## Decisions

- **D1 — One shared predicate `unitsProvenByReplacement`.** Extracted verbatim from the replacement arm of `unitsProvenComplete` (`.claude/workflow/scripts/advance-phase.ts:656-666`): the candidate scan (records of the same skill opened after a given `opened_at`, completed, and `dispatchClear`) plus the per-unit proof (`disposition === 'complete' && current === true && replacements.has(proof.attempt_id)` over `readOutcomes(manifestDir).requests`). Signature `(state, units, skill, openedAt, records, manifestDir, fresh) => boolean`. `unitsProvenComplete` keeps its own guards (`unitStatus` completeness, the failure-evidence acceptance/rerun check, the break-blocking gate) and calls the predicate exactly where the arm sits today. No behavior change inside `unitsProvenComplete`.
- **D2 — The deferral excusal in `pendingRefusals`.** An entry of the closing phase (file-backed, `handoffPhase` match, not `signalOriginRetired`) is not listed when all of these hold: `typeof deferred.opened_at === 'number'` (legacy entries without it keep blocking); the parsed handoff file yields at least one unit and a non-empty `inputs.manifest_path`; and every handoff unit passes `unitsProvenByReplacement(state, units, deferredHandoff.skill, deferred.opened_at, records, manifestDir, fresh)` where `records` are the closing walk's live dispatch records and `manifestDir` is the deferral handoff's own manifest dir. Proof units come from the parsed handoff file (`handoffUnitIds`), never from `originUnitIds` — the origin fallback stays display-only in the refusal message. The candidate skill is the handoff file's `skill` field (the worker), matching how `viewFor` resolves worker skill. Candidates that are the deferral's own dispatch never qualify: `opened_at` equality fails the strict `>`, and the proof `attempt_id` membership fails because no replacement handoff id matches the deferred attempt.
- **D3 — `pendingRefusals` gains an optional fourth parameter `records?: PhaseRecord[]`; default builds its own.** `decide` passes its already-computed scan, so that computation moves ahead of the `pendingRefusals` call. When no fourth argument is given (the five existing test callers, unchanged), the excusal builds candidates per deferral as `handoffRecords(state, handoffBlueprint, phase)` where the blueprint is the deferral handoff's own parsed blueprint. Both paths filter candidates per deferral by `sameBlueprintIdentity(otherView.blueprint, deferralBlueprint)` before the skill/time/clear tests, so a same-phase deferral of another walk is judged against its own walk's dispatches. The exported three-argument shape stays callable.
- **D4 — The deferral sweep is an option on `deleteBlueprintPhaseRecords`, enabled only by `advance-phase.ts`.** `deleteBlueprintPhaseRecords(state, blueprint, phases, nextPhaseName, opts?: { sweepDeferred?: boolean })`: when `sweepDeferred` is true, entries of `state.deferred_progressions` are deleted where `attributed(parseHandoffFile(entry.handoff_path)?.handoff ?? null)` — the same attribution `rewindChecked` uses — with a null `handoff_path` or unparseable handoff never attributed, and the empty container key dropped as the other sweeps do. Default false; `hook-state-checkpoint.ts:650` and `posttool-core.ts:504` pass nothing. `advance-phase.ts:1244` passes `{ sweepDeferred: true }`. Resolution of the design's open question, confirmed in live source: hook callers **can** advance a phase holding an unproven deferral — `posttool-core.ts:472-504` auto-advances a plain phase on the passing completion of a second same-phase dispatch without consulting deferrals, and the checkpoint approval path at `hook-state-checkpoint.ts:603-651` likewise checks no deferral. Sweeping there would destroy a still-live effort-verification obligation, so the sweep is limited to the `advance-phase.ts` caller exactly as the design's conditional states. The limitation this leaves is preserved, not fixed (see below). Related decision, also from the design: a deferral whose handoff file is gone keeps today's behavior — `handoffPhase` returns null and the loop skips the entry; nothing added.
- **D5 — Serial-solo run.** Every surface of the change (`advance-phase.ts` predicate and loop, `hook-state-checkpoint.ts` sweep option) interlocks inside one close run, and both product files plus the test file are shared by any split, so the one wave holds one unit; A implements with no workers.

## Read-first

- `.claude/workflow/scripts/advance-phase.ts` — `unitsProvenComplete` :639-666 (the arm), `recordSupersededByRerun` :500-560, `pendingRefusals` :961-1001 (deferred loop :980-991), `handoffRecords` :248-280, `handoffUnitIds` :291-319, `dispatchClear`/`dispatchBreakBlocking` :630-648, `decide` :1104-1230 (call order :1159-1162, sweep call :1244).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `deleteBlueprintPhaseRecords` :1088-1159 (effort_failures loop :1137-1142), `closingSweep`/`attributed` :1063-1075, entry deferral sweep :1359-1366, `rewindChecked` deferral prune :1676-1683.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `DeferredProgression` :393-412 (`opened_at` legacy comment).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `putDeferredProgression` :2541-2557, `takeDeferredProgressionsForRerun` :2575-2612 (equal-path retire, unchanged), `preserveAttemptRecord` :450-497.
- `.claude/hooks/posttool/skill-completion.ts` — deferral write :480-495, unit outcome evaluation :305-312, `finalizeDispatchRecord` (completion_outcome).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `readOutcomes`/`readStoreFile`/`liveRequestIds` :160-190, `recordOutcomes` same-key rule :604-655, `evaluateAttempt` :700-718, `isUnitDispatch` :448-459.
- `.claude/hooks/infrastructure/residue-triage.ts` — `attemptEvidenceClear`/`candidateClear` :752-810 (blocked-without-evidence is never clear).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — full hook lifecycle harness (`admit`/`forkedReceipt`/`stopAgent`/`writeFactsLog`/`writeManifest`/`specRef`/`advance`); the deferral-flow reference 'effort: forked pinned dispatch defers progression until evidence verifies, then closes' :921-975; `test-adv-pin` blueprint fixture :175-190.
- `.claude/hooks/tests/manual-phase-close.test.ts:860-940` — direct `setHookField` deferral seeding shape (for the legacy `opened_at`-less entry).
- `learnings/LESSONS.md` — 2026-09-13 `bun test` path needs `./` prefix; 2026-10-18 outcome-store attempt idempotency (stale `artifact_revision` fails coverage forever — test artifacts are written once and never edited between admission and close).
- Chart evidence, already in the design: `issues/chart/walk-exits/slots/exits-final-check-C.md` check 1 (the orphan mechanism), `exits-merged.md` Q1 pitfalls (deferred dispatch's own outcome, vacuous empty units, one shared predicate).

## Interfaces

```ts
// advance-phase.ts — extracted predicate (D1), internal to the module
function unitsProvenByReplacement(
  state: HookStateData,
  units: string[],
  skill: string,
  openedAt: number,
  records: PhaseRecord[],
  manifestDir: string,
  fresh: { phaseEnteredAt: number }
): boolean;

// advance-phase.ts — extended signature (D3), existing callers unchanged
export function pendingRefusals(
  state: HookStateData,
  from: string,
  entry: { enteredAt: number },
  records?: PhaseRecord[]
): string[];

// hook-state-checkpoint.ts — extended signature (D4), hook callers pass nothing
export function deleteBlueprintPhaseRecords(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  nextPhaseName: string,
  opts?: { sweepDeferred?: boolean }
): string[];
```

## Waves

### Wave 1

- **U1 — Deferral supersede predicate and close sweep.**
  Owns: `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`.
  Implements D1-D4: the extracted predicate, the deferral excusal, the records threading in `decide`, the sweep option and its enablement at the advance-phase close site.
  Shared test resource: the fixture project root (`TEMP_ROOT`) is per-test-file and reset per test; no other unit exists.
  Prerequisite: none.

One wave, one unit → serial-solo; A implements with no workers.

Docs: no agent or human doc names deferral close semantics — checked `.claude/workflow/orchestrator/*.md`, `.claude/workflow/orchestrator.md`, `.claude/docs/*.md` for `deferred`/`deferred_progressions`/`EFFORT_UNVERIFIED` (only unrelated matches). One line: no doc is affected.

## Done-criteria verification

All proofs run `bun test` against cases appended to `.claude/hooks/tests/phase-advance-replays.test.ts` — the existing spawned-process harness that runs the real pretool/posttool/stop hooks and the real `advance-phase.ts` CLI over a temporary hook state and unit-outcome store, exactly the boundary the design names. Each criterion's proof command must observe the refusal or advance of the real close, not a helper.

| # | Criterion | Observation proving it | Proof command | Size | Rerun trigger |
|---|-----------|------------------------|---------------|------|---------------|
| 1 | One later same-skill rewrite covering all deferral units: close advances, no hook-state edit | Before: `advance --from p1 --manifest <m>` exits 1 with `deferred_progressions` in stderr. After: exit 0, stdout `p1 -> p2`, state.md phase `p2`, and no test writes `.hook-state.json` between the deferral and the close. Product failure caught: the #1010 stuck state itself. | `bun test --test-name-pattern 'deferral' ./.claude/hooks/tests/phase-advance-replays.test.ts` (case `deferral supersede: covering rewrite in one dispatch clears the close`) | minutes (hook lifecycle, ~30-90s like the existing effort case) | any edit to advance-phase.ts, hook-state-checkpoint.ts, unit-outcomes.ts |
| 2 | Units rewritten across two later dispatches | Same observation; the two rewrite dispatches each cover one of two units. | same command (case `deferral supersede: rewrite split across two dispatches clears the close`) | minutes | as above |
| 3 | Deferral keeps blocking in the five negative shapes | Each close exits 1 and stderr contains `deferred_progressions`; a wrong implementation excusing the shape turns the case green. | same command (cases `deferral negative: ...` ×5) | minutes | as above |
| 4 | After a non-final phase advances, hook state holds no same-phase deferral, and a later walk's close of the same phase is not refused by it | After walk-1 close: `readHookState(true).deferred_progressions` holds no entry whose handoff is p1's. Walk completes, re-enter, redo p1 with a fresh clean dispatch, close exits 0 — refused without the sweep because the orphaned entry is not excused in walk 2 (its walk-1 proof records were swept at entry, and candidates must be live dispatch records). | same command (case `deferral sweep: close deletes the phase deferral and the next walk's close is clean`) | minutes | as above |

### Condition trace (plan-skill per-condition cases)

Each condition a decision can reachably break, its case, and the red evidence:

| Decision | Condition | Case | Temporary violating edit (discarded before test commit) |
|----------|-----------|------|----------------------------------------------------------|
| D2 | any unproven handoff unit keeps blocking (C3 first shape) | `deferral negative: unproven unit` — deferral covers u1,u2,u3, rewrite covers u1,u2 only; close refuses | excusal uses `.some()` instead of `.every()` on the per-unit proof → u1 proven, close passes, test red |
| D2 | a later completion covering only other units never excuses (C3 second shape) | `deferral negative: unrelated rewrite` — deferral covers u1,u2, rewrite covers u3,u4, all store-complete; close refuses | excusal drops the per-unit proof entirely (existence of a later clear same-skill dispatch suffices) → close passes, test red |
| D2 | the deferred dispatch's own outcome never proves (C3 third shape) | `deferral negative: own outcome` — no rewrite at all; the deferred attempt's own complete outcomes sit in the store; close refuses | excusal reads store disposition/current without the replacement `attempt_id` membership → close passes, test red |
| D2 | a no-unit handoff never excuses vacuously (C3 fourth shape) | `deferral negative: no units` — deferred handoff carries no work items; rewrite covers the manifest; close refuses | excusal omits the `units.length === 0` guard → vacuous truth passes the close, test red |
| D2 | a legacy entry with no recorded opening time never excuses (C3 fifth shape) | `deferral negative: no opening time` — entry seeded with `opened_at` absent, rewrite proofs in place; close refuses | excusal treats a missing `opened_at` as 0 (or omits the number check) → the rewrite's `opened_at > 0` passes, close passes, test red |
| D2/D3 | a clear replacement is required (interlocks with C1/C2) | covered by the C1/C2 positive constructions themselves: the rewrite dispatches are the only proof source, and they pass because they are completed and clear | the positive reds on base (close refuses despite the rewrite) already prove the hook reads this surface |
| D4 | only the advanced phase's deferral is swept | inside the C4 case: walk-1 close leaves a second deferral entry whose handoff belongs to a *different* blueprint/phase in state; assert it survives | — (blocking shape: deleting it is never correct; the case fails red if the sweep deletes by phase name without blueprint/attribution) |
| D4 | the sweep is not applied by hook-driven advancement | traced, not cased: the option defaults false and the two hook call sites pass no argument — a one-line read, and no test can produce an unproven-deferral plain-phase advance without machinery this leaf must not build. Verified by reading `posttool-core.ts:504` and `hook-state-checkpoint.ts:650` in review. | — |

Rationale for construction details: `pendingRefusals` runs before coverage in `decide` (:1159 before :1193), so negative-case closes are refused by the deferral regardless of manifest coverage — the assert key is the `deferred_progressions` text. Positive cases make coverage pass through real `evaluateAttempt` outcomes written by the real completion path.

## Planned tests (committed before product code)

File extended in place: `.claude/hooks/tests/phase-advance-replays.test.ts` (existing harness, no new machinery). Shared seed helpers the cases add inside the file:

- `deferThroughRealFlow(skill, phase, blueprint, manifestRef, units)`: blueprintState reset → write handoff → admit pinned dispatch → write facts log (all units `done`) → forked receipt → stop with an incomplete fork transcript (`stop_reason: 'tool_use'`, no handback, per the existing effort case at :921) → assert exactly one `deferred_progressions` entry and the record completed.
- `rewriteThroughRealFlow(skill, phase, blueprint, manifestRef, units)`: new handoff id, admit → facts log `done` for its units → forked receipt → stop with the default completed transcript (`end_turn` + pin match) → assert `hookState()` shows the dispatch completed clear and its `evaluateAttempt` outcomes recorded (read `unit-outcomes.json` in the manifest dir).
- `seedLegacyDeferral(handoffRel, openedAt?)`: `setHookField` write of a `deferred_progressions` entry omitting `opened_at` (shape per `manual-phase-close.test.ts:872-880`), pointing at a real handoff file.

Cases (test names exact):

1. `deferral supersede: covering rewrite in one dispatch clears the close` — blueprint `test-adv-pin`, manifest u1,u2; deferral covers both; one rewrite covers both; assert `advance(['--from','p1','--manifest',specRef(m)])` exits 0, stdout `p1 -> p2`, state phase `p2`. **C1**
2. `deferral supersede: rewrite split across two dispatches clears the close` — manifest u1,u2; deferral covers both; rewrite A covers u1, rewrite B covers u2, both completed before the close; close exits 0. **C2**
3. `deferral negative: unproven unit keeps the close refused` — manifest u1,u2,u3; deferral covers all three; rewrite covers u1,u2; close exits 1, stderr contains `deferred_progressions`. **C3 shape 1**
4. `deferral negative: rewrite of other units keeps the close refused` — manifest u1,u2,u3,u4; deferral covers u1,u2; rewrite covers u3,u4; close exits 1 naming `deferred_progressions`. **C3 shape 2**
5. `deferral negative: the deferred dispatch's own outcome never proves` — manifest u1,u2; deferral covers both, no rewrite; close exits 1 naming `deferred_progressions`. **C3 shape 3**
6. `deferral negative: a handoff yielding no units keeps the close refused` — deferred handoff written without `work` items (no-unit deferral, lifecycle still defers since effort evidence is unverified); rewrite covers u1,u2; close exits 1 naming `deferred_progressions`. **C3 shape 4**
7. `deferral negative: a deferral with no recorded opening time keeps the close refused` — legacy entry seeded without `opened_at`; rewrite proofs for u1,u2 in place; close exits 1 naming `deferred_progressions`. **C3 shape 5**
8. `deferral sweep: close deletes the phase deferral and the next walk's close is clean` — as C1 plus: assert `deferred_progressions` empty (for p1-attributed entries) after close; seed a foreign deferral entry of a different blueprint/phase before the close and assert it survives; then close p2 (plain, auto or manual), re-enter `test-adv-pin` through `enter-blueprint.ts`, redo p1 with one fresh clean dispatch, close exits 0. **C4**

### Red evidence plan

- C1, C2, C4: red on base 8db219ee4b as written — no excusal exists, so the positive closes exit 1 with `deferred_progressions` despite the rewrite proofs (C4 additionally asserts the same-phase deferral's survival and the second-walk refusal). Recorded verbatim below after the runs.
- C3 shapes 1-5: green on base (every deferral blocks today). Each is shown red in this pass by the temporary violating edit from the condition table applied to `advance-phase.ts`, run through `akrogon run-check`, then the edit discarded (`git checkout -- .claude/workflow/scripts/advance-phase.ts`) before the test commit. Red outputs recorded verbatim below.
- Typecheck before commit: `bun run hooks:typecheck` green (test file must compile against current signatures).

## Implementation notes

(dated lines added during implementation when a named means is replaced)

## Recorded reds

All runs on base 8db219ee4b plus the test-only commit ae0a0f1dc4; command shape `bun test --timeout <t> --test-name-pattern '<pattern>' ./.claude/hooks/tests/phase-advance-replays.test.ts` through `akrogon run-check`.

**Natural reds (positives, no implementation present):**

- C1 — `check deferral-c1-red: 1` (implementation/check-deferral-c1-red-1796294351005-341300.log): rewrite completed passed, yet `advance-phase: refused: phase p1 close refused: deferred_progressions session-adv:tu-1-i9j5v6 for phase p1 (units: u1, u2)`; Expected 0, Received 1. The exact #1010 reproduction.
- C2 — `check deferral-c2-red: 1` (implementation/check-deferral-c2-red-1796294364652-342454.log): same refusal after both split rewrites completed passed; Expected 0, Received 1.
- C4 — `check deferral-c4-red: 1` (implementation/check-deferral-c4-red-1796294374679-345759.log): walk-1 close refused with the same deferral line; Expected 0, Received 1.

**Negative baseline:** `check deferral-c3-base-green: 0` (implementation/check-deferral-c3-base-green-1796294403558-347899.log) — all five C3 cases pass on base because every deferral blocks today (7-11 expect calls each, including the close assertions).

**Reds by violating edit** (each edit applied to `advance-phase.ts`, run, then discarded with `git checkout` before the test commit; the edit text carried a `TEMP-VIOLATION-<case>` comment):

- C3a — `check deferral-c3a-red: 1` (implementation/check-deferral-c3a-red-1796294484599-353208.log): excusal using `.some()` instead of `.every()` over per-unit proof → close passed with u3 unproven; `one unproven unit blocks`, Expected 1, Received 0.
- C3b — `check deferral-c3b-red: 1` (implementation/check-deferral-c3b-red-1796294534133-357570.log): excusal on existence of any later clear same-skill dispatch with no per-unit proof → close passed; `proof of other units never excuses`, Expected 1, Received 0.
- C3c — `check deferral-c3c-red: 1` (implementation/check-deferral-c3c-red-1796294550344-359119.log): excusal on store-complete/current regardless of `attempt_id` membership → close passed on the deferred attempt's own outcomes; `own outcome never supersedes`, Expected 1, Received 0.
- C3d — `check deferral-c3d-red: 1` (implementation/check-deferral-c3d-red-1796294569085-360240.log): correct excusal minus the empty-units guard → vacuous truth passed the close; `no-unit handoff never excuses vacuously`, Expected 1, Received 0.
- C3e — `check deferral-c3e-red: 1` (implementation/check-deferral-c3e-red-1796294581431-361609.log): correct excusal reading missing `opened_at` as 0 → close passed for the legacy entry; `legacy entry without opened_at blocks`, Expected 1, Received 0.

**Sweep discrimination** — `check deferral-c4-nosweep-red: 1` (implementation/check-deferral-c4-nosweep-red-1796294615555-362711.log): correct excusal with no sweep → walk-1 close advanced (proving the excusal arm discriminates), then `advanced-phase deferrals swept` failed with `Expected [] Received ["session-adv:tu-1-00ktnm"]`.

**Construction validation (not a proof)** — `check deferral-validation-fullshape: 0` (implementation/check-deferral-validation-fullshape-1796294725244-366075.log): correct excusal plus a naive unconditional sweep, both since discarded, ran all 8 cases green (C4 6.3s), validating the walk-2 re-entry leg and every helper. Implementation re-proves everything on the real product change.

Test commit: ae0a0f1dc4 `test(deferral-unit-supersede): deferral supersede and sweep close proofs (criteria 1-4)` with the `Test-Change` trailer. `bun run hooks:typecheck` green at the commit.

## Preserved open limitation

Hook-driven advancement of a plain or checkpoint phase can still carry a live unproven deferral past its phase (posttool-core auto-advance and the checkpoint approval path never consult deferrals). That deferral is not swept, remains readable by `recheck-completion.ts`/`effort-evidence-reconcile.ts`, and blocks the next walk's close of that phase until reconcile drains it or its units are rewrite-proven. The design records this trade deliberately (sweeping there would destroy a live effort-verification obligation); this leaf does not change it.

## Restart boundaries

Not a slow-run leaf: every proof is one `bun test` invocation finishing in minutes; the pass restarts freely at the test file.
