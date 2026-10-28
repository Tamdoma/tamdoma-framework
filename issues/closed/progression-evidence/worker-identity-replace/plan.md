# Plan: worker-identity-replace

## Decisions

- **D1 — Worker identity is `handoff.skill`.** `hardBreakReplaced` drops `factDispatchSkill` and the `record.skill` reads entirely: the fact's worker is `parseHandoffFile(fact.dispatch)?.handoff.skill` (empty/missing keeps a cross-window break live), and each cross-window candidate's worker is `skill` of the handoff at `record.handoff_path`, parsed from the same `skill_dispatches`/`attempt_records` scan already used for phase, blueprint and units. `recordSuperseded` compares `other.handoff.skill === entry.handoff.skill` (live) and `handoff.skill === entry.handoff.skill` (attempts), as `recordSupersededByRerun` already does. `ParsedHandoff.skill` is non-optional (`types/index.ts`), so no skill fallback exists after this.
- **D2 — One eligibility predicate for every replacement/supersede candidate.** A candidate is clean iff `completed_at !== undefined`, `completion_outcome !== 'blocked'` unless `failure_evidence !== undefined`, and `attemptEvidenceClear` holds. Mechanism: `AttemptView` gains `completion_outcome?: 'passed' | 'blocked'`; `attemptEvidenceClear` returns false when `completion_outcome === 'blocked' && failure_evidence === undefined`; a small `candidateClear(state, view, fresh)` helper in `residue-triage.ts` exports `completed_at` + `attemptEvidenceClear` for `advance-phase.ts`'s supersede scans. Both `SkillDispatch` and `AttemptRecord` already carry `completion_outcome`, and `hook-state-tracking.ts` already preserves it into `attempt_records`, so no writer changes.
- **D3 — `recordSupersededByRerun` reads the same eligibility.** Its `failure_evidence === undefined` candidate check becomes `candidateClear`. Reachable widening: a rerun whose residue problems are all accepted-current now supersedes where before it did not — that is the same rule `hardBreakReplaced` already applies and the design's "otherwise `attemptEvidenceClear` decides". Answers the design's open question (yes, same eligibility; `completion_outcome` is threaded everywhere).
- **D4 — No `attempt.skill` fallback in `recordSuperseded`'s attempt scan.** Today `skill = attempt.skill || handoff.skill`; after D1 the worker name comes from the handoff file alone. A preserved attempt whose handoff file is gone no longer supersedes — consistent with `recordSupersededByRerun` and with cross-window `hardBreakReplaced`, where a missing handoff keeps the break live.
- **D5 — `completion_outcome` threading.** `collect` in `hardBreakReplaced` and the `attemptEvidenceClear` literals in `recordExcusedByAcceptance` and `dispatchClear` pass `completion_outcome` through. `dispatchClear` then excludes a blocked-no-evidence record from `unitsProvenComplete`'s replacement set and from the rerun-supersede path.
- **D6 — Unchanged readers.** `problemBlocking`, `triageRefusals`, `dispatchBreakBlocking`, `recordExcusedByAcceptance`, `recordExcusedByProof` call the changed predicate only; no signature or call-site change beyond the `fresh` argument added to `recordSuperseded` (all call sites already hold `enteredAt`).

Conflict note for review: brief and design agree; B's standing dissent (bind the origin to preserved `work_identity`) is recorded in the design and not adopted. D3's accepted-residue widening on the rerun path is a deliberate note for review.

## Read-first

- `.claude/hooks/infrastructure/residue-triage.ts` — `hardBreakReplaced`, `factDispatchSkill`, `collect`, `AttemptView`, `attemptEvidenceClear`, `attributedProblems`, `breakHandoffUnitIds`
- `.claude/workflow/scripts/advance-phase.ts` — `recordSuperseded` (226), `recordSupersededByRerun` (254), `recordExcusedByAcceptance` (219), `dispatchClear` (378), `unitsProvenComplete`, `triageRefusals`, `handoffUnitIds`
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch.completion_outcome` (438), `AttemptRecord.completion_outcome` (561), `AttemptRecord.skill`/`log_path`
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile` resolves `/.spec/` and repo-relative paths
- `.claude/hooks/tests/residue-verdicts.test.ts` — `seedDispatch`, `seedHardBreak`, `unitHandoff`, `triageRefusals` harness
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `seedRecord`, `runDecide`, `blueprintState`, `writeManifest`, the `meta-batch-slot-N` supersede block (≈2420)

## Interfaces needed

- `candidateClear(state, view, fresh): boolean` — exported from `residue-triage.ts`; view is `AttemptView` plus `completed_at?`. `advance-phase.ts` already imports siblings from this module.
- `AttemptView.completion_outcome?: 'passed' | 'blocked'`.
- `recordSuperseded(entry, records, state, fresh)` — gains `fresh` for the candidate scan.

## Checklist

### Wave 1 — U1 (serial-solo: single unit)

Owns: `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/tests/residue-verdicts.test.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts`.

Files:

- `residue-triage.ts`: delete `factDispatchSkill`; `factSkill` from `factHandoff.skill`; cross-window candidate compares `handoff.skill`; `AttemptView` + `collect` carry `completion_outcome`; `attemptEvidenceClear` blocked exclusion; new `candidateClear`.
- `advance-phase.ts`: `recordSuperseded` compares `handoff.skill`, uses `candidateClear`, gains `fresh` at 3 call sites; `recordSupersededByRerun` uses `candidateClear`; `recordExcusedByAcceptance` and `dispatchClear` pass `completion_outcome`.
- Tests: see per-criterion cases below.

Docs: none affected — no agent or human doc references `factDispatchSkill`, the launcher-name comparison, or `completion_outcome` eligibility (checked `.claude/skills/**/SKILL.md`, `docs/`).

## Criterion proofs

### Criterion 1 — pooled-slot break replaced; mismatch/partial/unfinished still refuse

Observation: `decide --from units` in `phase-advance-decisions.test.ts` with a hard-break fact on a pooled-slot dispatch (`record.skill 'meta-batch-slot-6'`, `handoff.skill 'test-pa-worker'`) and a later clean record under `'meta-batch-slot-7'` for the same `handoff.skill`, blueprint, phase and units. Before: refuses `triage hard-break <problemId>` (launcher compare). After: `status 'advanced'`. Catches: #444 — a network never closes when the break's dispatch ran through a pool slot.

Runner: `bun test .claude/hooks/tests/phase-advance-decisions.test.ts` — size seconds; rerun on any change to residue-triage/advance-phase.

Cases (decision → condition → case):

- D1 pooled-slot replace: break on `record.skill meta-batch-slot-6` / `handoff.skill test-pa-worker`, units `['u1']`; clean `meta-batch-slot-7` same worker → advanced. **Red today:** current code compares `record.skill` (6 ≠ 7) → break stays live → refused.
- D1 negative — same slot, other worker: replacement `record.skill meta-batch-slot-6`, `handoff.skill test-pa-peer` → refused, contains break problemId. Red today: launcher match (6 = 6) replaces the break → refusal missing problemId.
- D1 negative — partial units: break handoff covers `['u1','u2']`, clean same-worker run covers `['u1']` → refused (stays live). Not red-first (coverage check predates this leaf); consequential negative locked at charting.
- D1 negative — other phase: replacement handoff `phase: 'review'` same skill/blueprint → refused (blueprint-mismatch already guarded by the existing `A-F2` residue-verdicts test). Not red-first; locked negative.
- D1 negative — unfinished replacement: existing residue-verdicts test "the break blocks while the replacing attempt is unfinished, failed-unaccepted, or missing" keeps guarding; no new case.
- Deliberate-break check (standing design): restoring `record.skill` comparison turns the pooled-slot case red — the same comparison that makes it red today; recorded with the red run.

### Criterion 2 — blocked candidate without failure evidence replaces no break; blocked-with-accepted-residue still does

Observation: `triageRefusals` in `residue-verdicts.test.ts`. Before: a candidate completed with `completion_outcome: 'blocked'` and no `failure_evidence` is clean → break replaced → refusal list lacks the break problemId. After: the refusal list keeps the break problemId. Catches: a halted run silently clearing a hard break and unblocking phase close.

Runner: `bun test .claude/hooks/tests/residue-verdicts.test.ts` — seconds; rerun on residue-triage changes.

Cases:

- D2/D5 cross-window blocked: break on window W1 (`record.skill meta-batch-slot-6` both sides so today's launcher match makes the candidate eligible); W2 `handoff.skill SKILL`, `record.skill meta-batch-slot-6`, opened after, completed, `completion_outcome: 'blocked'`, no `failure_evidence` → refused contains break problemId. **Red today:** eligible today → break replaced → `toContain` fails.
- D2/D5 same-window blocked: W1's live record reopens after the break, completed, `completion_outcome: 'blocked'`, no `failure_evidence` → refused contains problemId. **Red today:** same-window path treats it as a completed clean replacement.
- D2 arm — blocked with accepted residue still replaces: W2 `completion_outcome: 'blocked'`, `failure_evidence` set, one attributed leftover problem accepted-current → refusal lacks problemId. Green today and after (guard for the "still replaces" arm).

### Criterion 3 — `recordSuperseded`/`recordSupersededByRerun` use handoff skill; blocked supersedes nothing

Observation: `decide --from p1` (plain phase) and `decide --from units --manifest` in `phase-advance-decisions.test.ts`. Before: a failed record under `meta-batch-slot-6` with a later clean completion under `meta-batch-slot-7` for the same `handoff.skill` is "neither superseded nor accepted" → refused. After: advanced. And a `completion_outcome: 'blocked'`, no-`failure_evidence` candidate supersedes nothing → refused.

Runner: `bun test .claude/hooks/tests/phase-advance-decisions.test.ts` — seconds; rerun on advance-phase changes.

Cases:

- D1/D3 plain phase: failed `meta-batch-slot-6` (`handoff.skill test-pa-worker`, phase `p1`), clean `meta-batch-slot-7` same worker opened after close → `advanced`. **Red today:** `recordSuperseded` compares `record.skill` → refused `neither superseded nor accepted`.
- D2/D5 blocked supersedes nothing (plain): candidate `completion_outcome: 'blocked'`, no `failure_evidence`, same launcher slot (so today's `record.skill` match admits it) → refused `no superseding completion`. **Red today:** `failure_evidence === undefined` passes the clean check → advanced.
- D2/D3/D5 blocked supersedes nothing (units path): failed `meta-batch-slot-6` units `['u1']`; blocked-no-evidence same-worker rerun whose `evaluateAttempt` completes `u1` → refused `not superseded` (post-fix both `recordSupersededByRerun` and `unitsProvenComplete`'s `dispatchClear` replacements exclude it). **Red today:** rerun counts as clean → `recordExcusedByProof` passes → advanced.
- D1/D4 attempt arm identity: failed live record `skill test-pa-worker` (direct dispatch); preserved `attempt_records` candidate `skill: 'test-pa-worker'` whose handoff file names `skill: 'test-pa-peer'` → refused (handoff is authoritative). **Red today:** `attempt.skill` fallback matches → advanced.

## Conditions check (per decision)

- D1 identity: a candidate can only be wrongly eligible via handoff.skill — wrong skill/blueprint/phase/missing-handoff cases keep `return`s before eligibility; cases above cover skill-mismatch (red), phase-mismatch, blueprint-mismatch (existing), partial units.
- D2 blocked exclusion: value made at completion stamp (`hook-state-tracking` writes `completion_outcome`) and read at `attemptEvidenceClear` in the same process — same-window, cross-window, plain-record and units-path candidate sites each get a red case above.
- D3 rerun eligibility: the accepted-residue widening is reachable only through `attemptEvidenceClear`'s accepted-current requirement, which the existing "completed attempt with accepted residue replaces the break" test already guards at the break reader; the units-path blocked negative covers the new exclusion.
- D5 threading: each `AttemptView` literal site that omits `completion_outcome` silently keeps blocked candidates clean — compile-checked (the literal type) and exercised by the same-window/cross-window/blocked cases.

## Verification commands

- `akrogon run-check --name residue-verdicts -- bun test .claude/hooks/tests/residue-verdicts.test.ts`
- `akrogon run-check --name phase-advance-decisions -- bun test .claude/hooks/tests/phase-advance-decisions.test.ts`
- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck`
- Configured `checks.cheap` runs at merge; no `merge_checks` addition (brief names none).

## Red runs (recorded at plan.synthesis)

Full-file runs on the unmodified product code (`check residue-verdicts-full`, `check phase-advance-decisions-full`):

residue-verdicts.test.ts — 13 pass, 2 fail (only the two new blocked cases):
- "a completion_outcome blocked candidate with no failure evidence replaces no break": `expect("").toContain(breakProblemId)` — the blocked cross-window run replaced the break because launcher equality passed.
- "a completion_outcome blocked candidate on the same window replaces no break": same shape — the same-window blocked record was treated as a clean replacement.
- Guard: "a blocked candidate whose residue is all accepted still replaces the break" passes pre-fix (blocked stamp ignored, accepted-residue path).

phase-advance-decisions.test.ts — 90 pass, 6 fail (only the new cases):
- "a hard break on a pooled-slot dispatch is replaced by a clean same-worker run under another slot": Expected "advanced", Received "refused" (`triage hard-break <id>`; `record.skill` meta-batch-slot-7 ≠ fact's meta-batch-slot-6).
- "a same-slot clean run by another worker does not replace the break": Expected "refused", Received "advanced" — launcher equality cleared a different worker's break.
- "a failed pooled-slot record is superseded by a clean same-worker completion under another slot": Expected "advanced", Received "refused" (`recordSuperseded` compares `record.skill`).
- "a completion_outcome blocked run with no failure evidence supersedes no failed record": Expected "refused", Received "advanced" — `failure_evidence === undefined` counted blocked as clean.
- "a completion_outcome blocked units rerun supersedes nothing even with its units complete": Expected "refused", Received "advanced" — same exclusion missed on the `recordSupersededByRerun`/`recordExcusedByProof` path.
- "a preserved attempt names its worker by handoff skill, not the preserved launcher name": Expected "refused", Received "advanced" — `attempt.skill` fallback matched where the handoff names another worker.

Deliberate-break equivalence (standing design): the criterion-1 red above is produced by the current `record.skill` comparison; restoring that comparison after the fix re-produces the identical refusal.

Green-today guards (locked negatives, not red-first): "part of the break units" and "another phase" refuse correctly already; fixture timing note — `recordHardBreak` stamps `recorded_at` with `Date.now()` at millisecond granularity, so tests seed `enteredAt + 50` into `fact.recorded_at` to keep the break's own record strictly earlier.

Log: `implementation/check-residue-verdicts-full-1793134601813-1636850.log`, `implementation/check-phase-advance-decisions-full-1793134604201-1637107.log`.
