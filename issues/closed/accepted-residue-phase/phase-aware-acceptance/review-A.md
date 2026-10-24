# Review A: phase-aware-acceptance

- Slot: A (initial review, blind)
- Base: `5ccdda904cb41179a619325d85014d653f77c198`
- Reviewed head: `efa5dab61dd53ab6854bcb4470c992f47370ecd1` (commits `cb0c5fb9d` tests-first, `efa5dab61` product+doc; frozen test hash `70889fc891ce6f59ac67916098f3adacc11a07fa` matches state.yaml)

## Scope checked

- `residue-triage.ts`: `DispositionFreshness.currentSlotPhases`, `readResidueFreshness` slot derivation, `residueDisposition` void gating — against plan D1–D3 and the design's slot-identity pick.
- `phase-actor.ts`: `readEffectivePhaseSnapshot`, `EffectivePhasesResult`, `computePhaseSlots`, `getSlotForPhaseIndex` — the derivation's all-guards-fail-closed shape matches D2, including `invalid-selection`, stale index/name, and absent slot.
- Consumers: `verification-gate-failure.ts` (both loops via `readResidueFreshness`), `skill-completion.ts`, `effort-evidence-reconcile.ts`, `userprompt-controls.ts` → `deliverable-verification.ts`, both intake validators, `record-residue-acceptance.ts --print-report` — all inherit the set by signature, no call-site edits needed (D3 confirmed). `advance-phase.ts` passes `{ phaseEnteredAt }` literals at every site (lines 310, 445–725) and keeps the time-only rule as decided.
- `residue-triage.md`: the one doc naming the entry-time rule (grep over `.claude/workflow/orchestrator/` + `docs/` confirms; other `phase_entered_at` hits are unrelated state-field docs).
- Tests: `phase-aware-residue.test.ts` — real CLI acceptance, real `decide()` under `withLeaseLock(withProgression)`, real gate rule; all 7 criteria mapped; committed red-first (`check phase-aware-residue-red: 1`, 7 pass / 2 fail, criteria 1 and 7 red for exactly the missing behavior, `implementation/check-phase-aware-residue-red-1792570812206-2277131.log`); green at head (`check phase-aware-residue: 0`, 9 pass, `implementation/check-phase-aware-residue-1792570915674-2293388.log`). Sibling-suite red resolved as the known shared-process ordering race with solo + `--isolate` green evidence (`check residue-verdicts-solo: 0`, `check residue-siblings-isolate: 0`). Typecheck green (`check hooks-typecheck: 0`). `akrogon verify` receipt green at head (`implementation/check-cheap-1792570997692-2308163.log`).

## Findings

### Fix F1 — unstamped acceptances now excuse findings in other slots; the rewritten doc line claims they never do

**Where:** `.claude/hooks/infrastructure/residue-triage.ts` `residueDisposition` entry-void condition vs. `.claude/workflow/orchestrator/residue-triage.md` line 27.

**What:** The new void condition `fresh.phaseEnteredAt !== acceptance.entered_at && (fresh.currentSlotPhases === undefined || fresh.currentSlotPhases.has(problem.phase))` drops the void for *every* mismatch reason whenever the problem's phase is outside the current slot — including `acceptance.entered_at === null`. So an acceptance with no entry stamp returns `accepted` in any later slot (assuming current artifacts/bindings). The leaf's own rewritten doc line asserts the opposite: "an acceptance without an entry stamp never excuses a finding."

**Realistic source:** `record-residue-acceptance.ts` `resolveEnteredAt` stamps `entered_at: null` whenever `state.md` carries no numeric `phase_entered_at` at acceptance time. That state is documented and repaired by `reconcile-phase.ts` (orchestrator `startup.md` steps 5–6, `invoke-contract.md`), so an operator accepting a phase-A problem before the repair — or in direct mode — produces a null-stamped acceptance. After the walk regains an entry and advances to B, the null-stamped A acceptance admits indefinitely in every other slot: no re-entry trigger voids it (the problem's phase isn't in the slot), and nothing in the brief or done-criteria authorizes extending the stamp-*mismatch* relaxation to stamp-*absent* acceptances. The design's slot-identity pick fails closed for underivable slots ("the entry-time void then applies to every problem"); a stamp-less acceptance is the same underivable situation on the acceptance side and gets the opposite treatment.

**Consequence today:** a stamp-less acceptance — which carries no entry identity at all — acquires permanent cross-phase excusing force it never had, while the canonical triage doc guarantees it has none. Either the code must keep the unconditional void for `entered_at === null` (preserving today's guarantee and the design's fail-closed stance; the mismatch relaxation then applies only to mismatched *stamps*), or the doc claim must be rescoped — the former matches the doc the implementer wrote and the design's binding consequence ("stays void **for its own phase**" is ambiguous, but the doc claim is not).

**Criterion/gap:** design binding consequence on null-stamped acceptances; plan D5 (doc must state the new scope plainly — the rewritten sentence asserts a scope the code does not implement); brief scope ("an acceptance stamped at A's entry" — a null stamp is not one).

### Nit N1 — `invalid-selection` resolution shape untested under criterion 6

`readResidueFreshness` treats every non-`resolved` resolution identically, but the criterion-6 suite exercises only `unavailable` (direct mode), missing index, and stale index/name. An `invalid-selection` state (unparseable extension selection) would add a distinct union member to the coverage. Deferred: the guard is a single `status !== 'resolved'` check covering the whole union, so the gap is coverage-only with no distinct code path. Promoted if a future change branches on resolution reason.

## Verdict

`fix` — F1 blocks; the product change otherwise implements D1–D3 faithfully, all consumers match D4, test evidence is real-boundary and red-first per standing design, and the report's claims verified against kept logs.
