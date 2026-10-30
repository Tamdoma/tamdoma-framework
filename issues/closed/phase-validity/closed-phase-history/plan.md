# Plan: closed-phase-history

Source: `brief.md` done-criteria 1-6, `design.md` binding decisions (Q2 = 2a with Correction FC-B1 and Correction 2 LR-B2). Where brief and design disagree, the design wins; no conflict found — brief's "as today" readings match the Corrections.

## Read-first

- `.claude/hooks/infrastructure/residue-triage.ts` — `readResidueFreshness`, `DispositionFreshness`, `residueDisposition`, `problemBlocking`.
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot`, `computePhaseSlots`, `getSlotForPhaseIndex` (slot derivation).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `advanceFromChecked` — writes `phase: completed` + `current_phase_index: <count>` on the last advance.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — the three blocking branches.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `reconcileBlocked`.
- `.claude/workflow/scripts/advance-phase.ts` — `pendingRefusals`, `triageRefusals`, `decide`.
- `.claude/hooks/tests/phase-aware-residue.test.ts` — the leaf's test surface; tests 3 and 4 pin false expectations.
- `.claude/workflow/orchestrator/residue-triage.md` — doc with the stale entry-time/void claim.
- `issues/chart/phase-validity/forks/phase-history.md` — Taken/Correction source.

## Decisions

- **D1. Freshness carries the walk phase set and marks a completed walk with an empty slot set.** `DispositionFreshness` gains `walkPhases?: ReadonlySet<string>` (names of the effective walk's phases). `readResidueFreshness` sets `walkPhases` on every resolved return (normal slot and completed). The completed tuple is recognised after resolution succeeds when `snapshot.phase === 'completed'` and `snapshot.currentPhaseIndex === resolution.phases.length`, checked before the indexed-name check so an out-of-range index is not misread as unknown context; that return is `{ phaseEnteredAt, walkPhases: <all names>, currentSlotPhases: new Set<string>() }`. The empty set is the completed state; any other resolved return keeps a non-empty set. Unresolved/mismatched/no-slot returns keep today's `{ phaseEnteredAt }` shape with no `walkPhases`, so the predicate is false and today's every-phase behaviour stands.
- **D2. One exported predicate** `phaseIsHistory(phase: string, fresh: DispositionFreshness | undefined): boolean` in `residue-triage.ts`: `fresh?.walkPhases !== undefined && fresh.walkPhases.has(phase) && !(fresh.currentSlotPhases?.has(phase) ?? false)`. Under D1's completed shape (`currentSlotPhases` defined, empty) the expression `walkPhases.has && !currentSlotPhases.has` covers both branches in one expression — no third flag. `direct-mode`, `unknown`, empty and unlisted names return false, which is FC-B1's correction for free.
- **D3. `residueDisposition` skips the three rechecks for accepted closed-phase problems.** After the `entered_at` arm, when `phaseIsHistory(problem.phase, fresh)` is true, return `{ status: 'accepted', current: true }` without running `artifactCurrent`, the bindings-sha compare, or `bindingsCurrent`. The `entered_at` arm keeps its existing `(currentSlotPhases === undefined || has(problem.phase))` guard: history and completed-walk items already skip it via membership, so the line is untouched. Acceptance is never re-bound and never retired.
- **D4. `problemBlocking` short-circuits history items.** `phaseIsHistory(problem.phase, fresh)` → `false`, placed before the hard-break arm so a closed-phase hard-break problem blocks nothing either (criterion 6). `readBlockingProblems` inherits this, which is what drops the problems from `record-residue-acceptance.ts --print-report` (criterion 2). Retired problems and replaced hard breaks keep their existing early exits.
- **D5. `verification-gate-failure.ts` filters history in all three branches.** Pending-findings loop: findings with `phaseIsHistory(finding.phase, fresh)` never enter `remaining`/`unmatched`. Checker-problem branch: `!phaseIsHistory(problem.phase, fresh)` added to the `unmatchedProblems` filter. Effort branch: `!phaseIsHistory(failure.phase, fresh)` added to the `entries` filter, so an all-history failure set produces no block. Rerun admission (`isGateRerun`, `effortFailureRerunMatch`) is untouched: items that stay open keep today's rerun admission, including `direct-mode`/`unknown` items (criterion 3 second clause, criterion 4 second clause).
- **D6. `effort-evidence-reconcile.ts` `reconcileBlocked` skips history items.** The effort-failure arm adds `phaseIsHistory(failure.phase, fresh)`; the checker loop adds the same for `problem.phase` (matters when `target.phase` itself is history); the log-leftover loop resolves the seeded `TriageProblem` and skips when its phase is history.
- **D7. `advance-phase.ts` `pendingRefusals`/`triageRefusals` get no predicate and no slot-aware fresh.** The design's open question resolves to "no change": `decide` reaches the refusal passes only after `advanceFromChecked` returns `advanced` for `from`, which requires `from` to be a member of the current slot, and both functions already filter to `phase === from`. A history item can never be read there. The same holds for `recordSuperseded`/`recordExcusedByAcceptance`/`dispatchClear`, which pass `{ phaseEnteredAt }` with no slot fields and judge `from`-phase records. Note for review: the design listed `pendingRefusals` as a candidate; the check shows the change would be dead code.
- **D8. Other disposition readers need no predicate** (checked at plan): `deliverable-verification.ts` `openDeliverableProblems` filters `problem.phase === filter.phase` and reads only `status !== 'accepted'` — history items in that phase get D3's accepted verdict and history open problems are scoped to the current entry anyway; `posttool/skill-completion.ts` `gateExcused` resolves problems of the *current* phase, never history; `validate-photo-intake.ts`/`validate-video-intake.ts` inspect only leftovers built in the same call (phase `info-gathering`, always the intake phase, never behind the walk).
- **D9. Doc update** `.claude/workflow/orchestrator/residue-triage.md`: replace the entry-time paragraph's last-scope wording to record that residue of a named phase outside the current slot is history — it blocks nothing, accepted items keep admitting regardless of artifact/bindings changes, and `direct-mode`/`unknown`/unnamed phases keep today's rules including rerun admission.
- **D10. Test rewrite.** `.claude/hooks/tests/phase-aware-residue.test.ts` tests "an unaccepted checker problem from phase A still blocks Skill dispatch in phase B" and "an accepted phase-A problem whose bound artifact changed still blocks in phase B" pin the superseded 2026-10-21 decision ("bindings change after close still blocks"). They are rewritten with that reason; all other criteria there stand.

## Interface

```ts
export function phaseIsHistory(phase: string, fresh: DispositionFreshness | undefined): boolean;

export interface DispositionFreshness {
  phaseEnteredAt: number | null;
  walkPhases?: ReadonlySet<string>;        // names of the effective walk's phases
  currentSlotPhases?: ReadonlySet<string>; // current entry's slot; empty set = completed walk
}
```

## Waves

Every unit depends on the test rewrite landing first, and the product edit is one file-owned change; the run is **serial-solo** (each wave holds one unit).

- **U1 (wave 1): criterion tests, committed before product code.** Owns `.claude/hooks/tests/phase-aware-residue.test.ts` only. Covers criteria 1-6 below.
- **U2 (wave 2): product change + doc.** Owns `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/scripts/effort-evidence-reconcile.ts`, `.claude/workflow/orchestrator/residue-triage.md`. Must land after U1 (tests red-first).

## Criterion → observation map

| # | Criterion (brief) | Boundary + state change | Product failure it catches | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | Accepted phase-A checker problem bound to a published build, walk past A's slot, build rebuilt → unrelated Skill dispatch admitted (red-first: base blocks "Checker complaint … is unresolved for phase A") | `verification-gate-failure` rule on a Skill invocation + `residueDisposition`; before: blocks + `void`; after: `[]` + `accepted` | Closed-phase acceptance re-vetoed with no legal rerun (#492) | `akrogon run-check --name c1 -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts -t 'bound build'` | seconds | On any disposition/gate-rule change; no model or outside stage |
| 2 | Same for manifest-sha binding (#493) + `--print-report` drops those problems | Gate rule + `problemBlocking` via the real `record-residue-acceptance.ts --print-report` CLI; before: blocks + listed; after: `[]` + absent | Manifest rewrite voiding a closed-phase acceptance (#493) | `akrogon run-check --name c2 -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts -t 'manifest'` | seconds | Same |
| 3 | Unaccepted pending finding and effort mismatch outside the slot admit; `direct-mode`/`unknown` still block | Gate rule branches 1 and 3 + `reconcileBlocked`; before: blocks; after: history items admit, direct-mode/unknown items block | History still vetoing (too narrow) or non-walk items freed (too wide) | `akrogon run-check --name c3 -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts -t 'unaccepted\|direct-mode'` | seconds | Same |
| 4 | In-slot problem (incl. completed cohort member) with changed build blocks unrelated dispatch; own-skill rerun admitted | Gate rule branch on `checker` problem + `isGateRerun`; before/after: blocks + rerun admits | Same-slot veto lost (over-broad history set) | `akrogon run-check --name c4 -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts -t 'cohort'` | seconds | Same |
| 5 | Re-entry of A voids its acceptance; retained problem blocks again | `residueDisposition` `entered_at` arm + gate rule; before/after: `void` + block | Re-entry accepting stale residue | Existing test 're-entry into the accepted phase voids the acceptance again' (unchanged), run under `c5` | seconds | Same |
| 6 | Completed walk (real `advanceFromChecked` tuple) → walk-phase residue blocks nothing; unresolved resolution → changed-binding accepted problem still blocks | `readResidueFreshness` completed arm + `problemBlocking` + gate rule; before: residue blocks; after: nothing blocks; unresolved arm blocks | Completed walk treated as unknown context (B-R2), or unresolved context freed | `akrogon run-check --name c6 -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts -t 'completed'` | seconds | Same |

## Condition checks (per decision, per done-criterion condition)

| Condition | Decision that can break it | Case / traced reason |
|---|---|---|
| C1 "bound build changed *between* close and dispatch" | D3 skip applying too early | Test seeds build-binding acceptance in A, rebuilds in B, asserts `void`-free `accepted` + empty gate; on base it fails (blocks "Checker complaint … is unresolved for phase a"). The disposition-skip is the single mechanism. |
| C3 "direct-mode/unknown still block" | D2/D5 history set too wide | Case seeds `direct-mode` finding + `unknown` effort mismatch in B: gate must still block; plus an unlisted phase name (`ghost`). Red at base via a temporary predicate ignoring `walkPhases` membership; discarded before commit. |
| C4 "same-slot still blocks, rerun admitted" | D2 slot membership | Cohort test asserts c1 history *and* current-slot c1/c2 blocking; red at base via a membership check against the snapshot phase instead of the slot set; discarded. |
| C5 "re-entry voids" | D3 skip ordering | Existing test 2 stands; the entered_at arm runs before the D3 skip so re-entry still voids — traced: skip is placed after the entry-time arm, and `currentSlotPhases` membership keeps the arm live for same-slot problems. |
| C6 "walk completed → nothing blocks; unresolved → blocks" | D1 empty-set arm / D2 | Completed test fails on base (no completed arm); unresolved-context case fails at base only if implemented — red shown via temporary `fresh.walkPhases === undefined → history` edit; discarded. |
| C7 reconcile is a blocking reader | D6 | C3 test asserts `reconcileBlocked` returns null for a history effort mismatch and still returns for an open one; red on base. |

## Test edits (U1)

All in `.claude/hooks/tests/phase-aware-residue.test.ts`, extending its existing helpers:

1. **Rewrite criterion-4-shaped test 4** → criterion 1: phase-A checker problem with a `bindings.build` (project dir + `.build-published.json` + dist root, tree-hash bound), accepted in A, close A via `runDecide('a')`, rewrite dist + publish record; assert `gateBlocks('other-skill','b')` is `[]` and disposition `accepted`. Red-first assertion documented against base.
2. **New test: criterion 2** — same walk shape, `bindings.manifest` bound; manifest bytes rewritten in B; assert gate `[]` and `runAcceptCli(['--print-report'])` excludes the problem while an open B control stays listed.
3. **Rewrite criterion-3 test 3** — keep `runDecide('a')` refused; assert gate blocks unrelated skill while in A, then `gateBlocks` empty after `writeState('b', 1)` for an unaccepted pending finding and a seeded effort mismatch on a pinned fork fixture skill (`test-pr-effort`, `context: fork`, `model`/`effort` set); assert `reconcileBlocked` returns null for it. Add `direct-mode` pending finding + `unknown` effort mismatch + `ghost` unlisted-phase problem: gate must still block unrelated; matching reruns (same skill+phase) still admit.
4. **New test: criterion 4** — blueprint `test-pr-cohort`, state `c1`, checker problem on sibling `c2` with changed bound build: gate blocks unrelated; `gateBlocks(SKILL, 'c2' reruns)` admit via `isGateRerun`.
5. **Keep test 2** (criterion 5) unchanged.
6. **New test: criterion 6** — advance A then B via `runDecide` to the real `completed` tuple; seed + leave an unaccepted A problem and an accepted B problem with a changed binding; assert gate `[]` and `--print-report` empty for them. Then write a stale-tuple state (`phase: b`, index 0 mismatch → no-slot shape) and assert the changed-binding accepted problem blocks again.
7. New helper: seeded `effort_failures` entries via `setHookField`; second fixture skill dir `test-pr-effort` with `context: fork` + `model` + `effort` so `getSkillEffortPin` engages; a `direct-mode`-phased problem/finding seed.

## Affected docs

- `.claude/workflow/orchestrator/residue-triage.md` — line ~27 paragraph rewritten per D9.
- No agent docs affected (grep over `.claude/docs`, `.claude/agents`, `.claude/workflow` finds no other doc naming residue/acceptance/void semantics).

## Env

`akrogon status closed-phase-history` shows `env_names: []`; no `Missing:` lines and the design names no credentials. No blocker.

## Red evidence (plan.synthesis run on base)

`akrogon run-check --name c-tests -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts` → `check c-tests: 1` (8 pass, 4 fail); log `implementation/check-c-tests-1793265558580-3098514.log`:

- Criterion 1 (`an accepted phase-A problem whose bound build was rebuilt…`): disposition `void` where `accepted` expected; gate blocks — the base re-vetoes the closed-phase acceptance.
- Criterion 2 (`…bound manifest changed…`): same `void`/`blocks` shape.
- Criterion 3 (`unaccepted residue of a closed phase…`): `gateBlocks('other-skill','b')` returned the pending-finding block where `[]` expected.
- Criterion 6 (`a completed walk…`): disposition `void` where `accepted` expected under the completed tuple.
- Criteria 4 and 5 (unchanged guarantees) pass on base, as required: same-slot blocking, cohort membership, re-entry voids.

The condition-check temporary-edit reds (C3 history-set-too-wide, C4 snapshot-phase membership, C6 unresolved-context arm) are mechanically identical violations of the predicate the same tests already prove red on base; they run post-implementation to show the tests discriminate inside the new code.

## Notes for review

- D7 records the resolved open question: `pendingRefusals`/`triageRefusals` unchanged — `from` is always the current slot at close, so a predicate there is dead code.
- D8 records the checked readers that keep today's semantics.
- `attemptEvidenceClear`/`candidateClear`/`hardBreakReplaced` take `fresh` through unchanged; the D4 predicate inside `problemBlocking` and the D3 skip inside `residueDisposition` give them the history verdict without an edit.
