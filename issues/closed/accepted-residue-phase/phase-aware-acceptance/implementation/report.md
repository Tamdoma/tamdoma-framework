# Report: phase-aware-acceptance

## Base and head

- Base (AKROGON_BASE): 5ccdda904cb41179a619325d85014d653f77c198 — rebased onto `origin/main` at pass start; branch already up to date, no moved refresh.
- Head: efa5dab61dd53ab6854bcb4470c992f47370ecd1

## Changed files

- `.claude/hooks/infrastructure/residue-triage.ts` — `DispositionFreshness` gains optional `currentSlotPhases: ReadonlySet<string>`; `readResidueFreshness` derives it from its existing `readEffectivePhaseSnapshot()` read via `computePhaseSlots`/`getSlotForPhaseIndex`, absent whenever the slot cannot be derived (missing state, non-blueprint, unresolved resolution, null index, stale index/name tuple, absent slot); `residueDisposition` applies the entry-time void only when the set is absent or contains the problem's phase. Plan D1–D2.
- `.claude/workflow/orchestrator/residue-triage.md` — the entry-stamp line reworded to the slot-scope rule (plan D5).
- `.claude/hooks/tests/phase-aware-residue.test.ts` — new file (committed first at cb0c5fb9d): the 7 done-criterion proofs over a blueprint fixture, the real acceptance CLI, the real `decide()` and the real gate rule.

No other file changed. `advance-phase.ts`, `verification-gate-failure.ts`, `skill-completion.ts`, `effort-evidence-reconcile.ts`, `userprompt-controls.ts`, `deliverable-verification.ts`, both intake validators and `record-residue-acceptance.ts` needed no edits: the set flows through `readResidueFreshness()`, and `advance-phase`'s `{ phaseEnteredAt }` literals keep the time-only rule by decision (D3–D4).

## Done-criterion proofs

All proofs are tests in `.claude/hooks/tests/phase-aware-residue.test.ts`, run via the configured `bun:test` toolkit:

- Proof command: `akrogon run-check --name phase-aware-residue -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts`
- Red-first (pre-fix, cb0c5fb9d): exit 1 — 7 pass / 2 fail; criteria 1 and 7 red for exactly the missing behavior (`check phase-aware-residue-red: 1`, `implementation/check-phase-aware-residue-red-1792570812206-2277131.log`).
- Green (efa5dab61): exit 0 — 9 pass / 0 fail (`check phase-aware-residue: 0`, `implementation/check-phase-aware-residue-1792570915674-2293388.log`).

| Criterion | Test | Before | After |
|---|---|---|---|
| 1 (accepted A problem blocks nothing in B) | "accepted checker problem in phase A does not block Skill dispatch in phase B" | FAIL — gate rule refused `Checker complaint checker:g1:f1 is unresolved for phase a` | PASS |
| 2 (re-entry voids) | "re-entry into the accepted phase voids the acceptance again" | PASS (guard) | PASS |
| 3 (unaccepted still blocks) | "an unaccepted checker problem from phase A still blocks Skill dispatch in phase B" | PASS (guard) | PASS |
| 4 (changed bindings still void) | "an accepted phase-A problem whose bound artifact changed still blocks in phase B" | PASS (guard) | PASS |
| 5 (cohort sibling admits, re-entry voids) | "cohort slot: an acceptance on c2 admits while the snapshot names c1, then voids on re-entry" | PASS (guard) | PASS |
| 6 (underivable slot keeps time-only void) | "underivable slot keeps the time-only void" × 3 | PASS (guard) | PASS |
| 7 (--print-report omits it in B) | "record-residue-acceptance --print-report no longer lists the accepted phase-A problem in B" | FAIL — report still listed the accepted problem | PASS |

## Checks run

- `akrogon run-check --name phase-aware-residue -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts` → 0 (efa5dab61, `implementation/check-phase-aware-residue-1792570915674-2293388.log`)
- `akrogon run-check --name residue-siblings -- bun test <6 residue files>` → 1 on `residue-verdicts.test.ts` 4 tests (`implementation/check-residue-siblings-1792570923289-2294746.log`); solo rerun green (`check residue-verdicts-solo: 0`, `implementation/check-residue-verdicts-solo-1792570939779-2302786.log`) and `--isolate` over all 7 files green (`check residue-siblings-isolate: 0`, `implementation/check-residue-siblings-isolate-1792570947018-2304145.log`) — the shared-process file-ordering race, no cause in the diff (lesson 2026-09-26).
- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck` → 0 (`implementation/check-hooks-typecheck-1792570958674-2307569.log`)
- `akrogon verify` on efa5dab61 → green (`verify leaf efa5dab61...: green`, `implementation/check-cheap-1792570997692-2308163.log`)

## Known limitations

- `residue-verdicts.test.ts` reds under a shared-process multi-file `bun test` run; green solo and under `--isolate`. Pre-existing ordering artifact unrelated to this diff.
- Design's named residual risk stands: slot identity is phase-name scoped; a same-name phase in another walk is out of scope (foreclosed at charting).
- The block message ("Re-run its skill") is unchanged per the locked exclusion.
