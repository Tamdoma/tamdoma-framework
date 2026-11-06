# Plan: passed-outcome-verdict

Scope: implement the locked design verdict. A finished attempt's `completion_outcome` decides
`attemptEvidenceClear`; every verdict reader (`hardBreakReplaced`, `unitsProvenComplete`,
`stillWaiting`) reads the same verdict. No state edits, no new commands, no evidence deletion.

## Read-first

- `/home/ivan/.akrogon/worktrees/framework/passed-outcome-verdict/.claude/hooks/infrastructure/residue-triage.ts` — `attemptEvidenceClear` (:675), `candidateClear` (:707), `hardBreakReplaced` (:755), `readResidueFreshness` (:95), `AttemptView` (:649).
- `/home/ivan/.akrogon/worktrees/framework/passed-outcome-verdict/.claude/workflow/scripts/advance-phase.ts` — `recordExcusedByAcceptance` (:225), `recordSupersededByRerun` (:258), `dispatchClear` (:398), `unitsProvenComplete` (:402), `supersededWindows` (:621), `triageRefusals` (:726), `checkManifestRule` (:463), failed-record loop in `decide` (:855).
- `/home/ivan/.akrogon/worktrees/framework/passed-outcome-verdict/.claude/hooks/scripts/recheck-completion.ts` — `stillWaiting` (:787), `reportVerified` (:922), `main` (:841).
- Tests: `.claude/hooks/tests/residue-verdicts.test.ts` (describe `passed-outcome verdict`), `.claude/hooks/tests/phase-advance-decisions.test.ts` (`passed-outcome:` block), `.claude/hooks/tests/phase-advance-replays.test.ts` (`passed-outcome:` replay cases). All committed in `0e126a9e` on this branch.
- `design.md` leaf architecture and corrections (1a, 3a verbatim lines).

## Interfaces

- `AttemptView { key, log_path, opened_at?, completed_at?, failure_evidence?, completion_outcome? }` — unchanged shape; `stillWaiting` passes a partial view without `completed_at` (per design: `dispatchClear`/`recordExcusedByAcceptance` pass views without `completed_at`, and `attemptEvidenceClear` gains no `completed_at` test).
- `readResidueFreshness(): DispositionFreshness` — imported into `recheck-completion.ts` from `../infrastructure/residue-triage`; `SkillDispatch.log_path: string` fits `AttemptView.log_path: string | null`.
- `recordExcusedByAcceptance(state, record, key, fresh)` — existing; reused verbatim inside `unitsProvenComplete` (same `fresh` object, `{ phaseEnteredAt }`).

## Decisions

- **D1** — `attemptEvidenceClear`: after `carriesBreak`, when no live attributed non-break problem exists (`evidence.length === 0`), the verdict is `attempt.completion_outcome === 'passed'` instead of `false`. Blocked-without-evidence rule, `carriesBreak`, accepted-current `every`, and no-`completed_at`-test all unchanged. `failure_evidence` never deleted, never wording-matched. (Design 1a.)
- **D2** — `unitsProvenComplete`: own-record line becomes
  `if (entry.record.failure_evidence !== undefined && !recordExcusedByAcceptance(state, entry.record, entry.key, fresh) && !recordSupersededByRerun(entry, records, state, fresh)) return false;`
  Verbatim from the design correction. Effect: a passed record's own evidence no longer forces a rerun proof; a blocked-without-evidence record keeps today's unit-proof path; carried breaks still fail the hub verdict first. Readers: `supersededWindows` → `triageRefusals`/`isStaleLeftover`; `recordExcusedByProof` → `checkManifestRule`. (Design 3a `unitsProvenComplete`.)
- **D3** — `stillWaiting` (recheck-completion.ts): read `const fresh = readResidueFreshness()` once before the `skill_dispatches` loop; a sibling record waits only when
  `record.completed_at === undefined || (record.failure_evidence !== undefined && !attemptEvidenceClear(state, { key, log_path: record.log_path, opened_at: record.opened_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome }, fresh))`.
  The rechecked record stays excluded via `exceptKey`; the change shows on a later recheck of a sibling. (Design 3a `stillWaiting`.)
- **D4** — unchanged surfaces by rule: `isKilledRecord`, `replayKind`, `supersededWindows` shape, `isStaleLeftover`, `deleteBlueprintPhaseRecords`, `preserveAttemptRecord`, `finalizeDispatch` and every `failure_evidence` writer. `problemBlocking` already routes break problems through `hardBreakReplaced`; no separate edit.
- **D5** — no operator blockers: `akrogon status` shows no `Missing:` env names; `env: []`. No `Open for the plan:` questions exist in the design.

## Waves

- **W1 (1 unit)** — `residue-triage.ts`: D1 comment + verdict line. Lands first; D2/D3 read the verdict it defines.
- **W2 (2 units, disjoint paths, both need W1)** —
  `advance-phase.ts`: D2 one-line change;
  `recheck-completion.ts`: D3 import + condition + freshness read.

## Checklist

- [ ] W1: `attemptEvidenceClear` returns `completion_outcome === 'passed'` on empty live evidence (file `.claude/hooks/infrastructure/residue-triage.ts`).
- [ ] W2: `unitsProvenComplete` three-way own-record line (`.claude/workflow/scripts/advance-phase.ts`).
- [ ] W2: `stillWaiting` verdict + once-per-call freshness (`.claude/hooks/scripts/recheck-completion.ts`).
- [ ] Docs: no agent or human doc restates the verdict rules (grep of `.claude/workflow/orchestrator/`, `docs/`, `.claude/hooks/AREA.md`, `.claude/README.md`, `.claude/guides/` for `attemptEvidenceClear`/`hardBreakReplaced`/`still waits` returns nothing); header comments stay accurate; no doc change needed.

## Criterion → observation proofs

Runner for every proof command below: `bun test --timeout=30000` (+`--isolate` for full files), executed via `akrogon run-check --name <label> -- <cmd>` (60s–5min each).

- **C1** (recheck pass replaces break; advance-phase closes): `phase-advance-replays.test.ts -t 'recheck-passed attempt replaces'` — seeded GATE_UNRUN-blocked record over an execution break → `recheck-completion` exit 0 `completed`, `completion_outcome === 'passed'`, `advance --from units --manifest` exit 0 `units ->`. Boundary: spawned CLI against seeded `.hook-state.json`. Natural red at base: `advance-phase: refused: failed record ... is not superseded for phase units: uncovered units: u1`. Rerun trigger: changes to `attemptEvidenceClear`, `hardBreakReplaced`, recheck report path. Size: minutes.
- **C2** (stored state closes on rerun): `phase-advance-decisions.test.ts -t 'stored passed outcome'` — seed passed outcome + stale GATE_UNRUN evidence + pre-open break; `runDecide` refused before the stamp, `advanced` after, no command added. Boundary: `decide()` in-process under `withLeaseLock`. Natural red at base: `Expected "advanced" Received: "refused"`. Rerun trigger: changes to the own-record close path or the verdict. Size: seconds.
- **C3a** (manifest unit proof + stale residue): same file `-t 'counts toward close'` — passed record + sibling-attributed leftover on its log → `advanced`; proves D2 excusal and the window-supersede/stale-leftover sweep. Natural red at base: refused. Size: seconds.
- **C3b** (waiting list): `phase-advance-replays.test.ts -t 'sibling recheck'` — recheck a blocked sibling → exit 0 `completed`, output does not contain the passed record's window key. Natural red at base: `verified; phase 'hp1' still waits on: dispatch .spec/...`. Boundary: spawned recheck. Size: minutes.
- **C4a** (blocked + unaccepted problems block): `-t 'blocked record whose residue'` → `refused`; red shown under violation `evidence.length===0 → return true` (check `pov-v-clear`: `Expected "refused" Received: "advanced"`). Traced: `T-pa3` and the manifest path refuse at `recordExcusedByAcceptance`.
- **C4b** (post-open break blocks): `-t 'still carries'` (hub: `attemptEvidenceClear` false + refusal lists the break) and `-t 'carrying a post-open break'` (decide: `refused`); red under violation `carriesBreak` dropped (check `pov-v-carry2`: `Expected: false Received: true` on the hub case). Trace for T-pa3's masked surface: the close-level refuse is observable only while the collect timing guard also stands; the hub case isolates `carriesBreak`.
- **C4c** (voided acceptance blocks): `-t 'voided acceptance'` → `attemptEvidenceClear` false; red under the `V-acc` violation (`every` unconditional) (check `pov-v-acc`: `Expected: false Received: true`, also reddens the unaccepted case).
- **C4d** (outside replacement timing/scope): `-t 'opened before the break'` and `-t 'another worker never replaces'` → `refused` naming the break problem id; reds under violations dropping the cross-window `opened_at` bound (`pov-v-timing2`: `Expected "refused" Received: "advanced"`) and dropping the `handoff.skill !== factSkill` guard (`pov-v-scope`: same). Condition proven in `hardBreakReplaced.collect`, where the decision's keep-set lives.
- **C5** (no outcome keeps prior verdicts): `-t 'no recorded outcome'` → `attemptEvidenceClear` false, break still refuses; red under `!== 'blocked'` verdict (`pov-v-outcome`: `Expected: false Received: true`). `completion_outcome === undefined` is asserted explicitly on the record.
- **C6** (evidence text unchanged; killed classification/replay unchanged): `-t 'stored passed outcome'` asserts `failure_evidence === 'verification gates unrun: coverage-complete'` verbatim before and (when preserved) after close; `-t 'recheck-passed attempt'` asserts the same on the live record. Killed-run replay choice is unchanged by construction (no edit to `isKilledRecord`/`replayKind`); the existing `replay: killed-run record completes again...` and `...with a HALT handback report still blocks` cases in `phase-advance-replays.test.ts` prove that path stays green under the diff.
- **Regression**: full files via `akrogon run-check`: `bun test --isolate ./.claude/hooks/tests/residue-verdicts.test.ts`, `./.claude/hooks/tests/phase-advance-decisions.test.ts`, `./.claude/hooks/tests/phase-advance-replays.test.ts` — at base each is green except the five planned reds (`pov-rv-full`, `pov-pa-full`, `pov-pr-full`).

No `merge_checks` or whole-suite requirement beyond the brief's own criteria. No new proof
machinery needed: `bun test` exists at `AKROGON_BASE`. Time-dependent expectations: none
(seeded timestamps are relative to a freshly-written `phase_entered_at` in each run).

## Red evidence recorded

- Natural base reds: `check pov-rv` (T-rv1), `check pov-pa` / `pov-pa-base2` (T-pa1, T-pa2), `check pov-pr` (T-pr1 refused close, T-pr2 still-waits).
- Violation reds: `check pov-v-acc` (unaccepted+voided), `check pov-v-carry2` (carriesBreak), `check pov-v-timing2` (opened-before), `check pov-v-scope` (worker scope), `check pov-v-outcome` (no-outcome clears), `check pov-v-clear` (blocked clears), `check pov-v-upc` (unitsProvenComplete excusal dropped).
- Green under implementation (verification-only, reverted before the test commit): `pov-impl-green`, `pov-pa-impl2`, `pov-pr-impl`.

## Notes for review

- Design wins over brief where they differ; no conflicts found.
- `deleteBlueprintPhaseRecords` deletes closing-phase records without preserving them into `attempt_records`; the C2 evidence-text check anchors the live record before close and tolerates absent preserved copies.
- The `units` phase self-advance does not fire on recheck (parallelizable closes only via `advance-phase --manifest`), so the replay proof exercises the exact incident close route.
