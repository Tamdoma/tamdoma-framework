# Implementation Report — deferral-unit-supersede

## Worktree and commits

- Leaf worktree: `/home/ivan/.akrogon/worktrees/framework/deferral-unit-supersede`
- Base: `8db219ee4b6b06c4abc6b573b2a798843cde317f`
- Committed head: `126cf64723` — `fix(advance-phase): supersede deferrals whose units later rewrites prove complete, sweep them at phase close`
- Test commit (landed first, red-first): `ae0a0f1dc4`

## Wave shape

Serial-solo, one wave, one unit (plan D5); the wave rule was honored. A implemented directly, no sub-briefs, no worker worktrees.

## Changed files and reasons

- `.claude/workflow/scripts/advance-phase.ts` — D1: `unitsProvenByReplacement` extracted verbatim from the replacement arm of `unitsProvenComplete` (the arm now delegates), additionally requiring a non-empty unit list so an empty handoff excuses nothing. D2: `deferralProvenByRewrite` — a deferral entry is skipped in `pendingRefusals` only when `opened_at` is a number, the parsed handoff yields units, `inputs.manifest_path` is a non-empty string, and every handoff unit passes the shared predicate against candidates opened strictly after the deferral's opening time, filtered by `sameBlueprintIdentity` against the entry's blueprint. Proof units come from `handoffUnitIds`; `originUnitIds` stays display-only. Legacy entries without `opened_at`, vacuous or manifest-less handoffs, and missing handoff files keep exact prior behavior. D3: `pendingRefusals` gains optional `records`; `decide` scans `handoffRecords` once before the pending check and passes it through (also keeping the live read ahead of manifest coverage); the default rebuilds per-deferral so three-argument callers (hook-infrastructure test import) are unchanged. D4 enablement: `deleteBlueprintPhaseRecords` called with `{ sweepDeferred: true }` at the one close site.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — D4: `deleteBlueprintPhaseRecords(..., opts?: { sweepDeferred?: boolean })`; when enabled, deletes deferrals whose parsed handoff is `attributed(...)` to a closing scope and drops an empty `deferred_progressions` container. `posttool-core` and `enter-blueprint` pass nothing, so hook-driven advancement can never destroy a live unverified-effort obligation. The checked close refuses unproven deferrals before the sweep runs, so what the sweep deletes is always already excused or never blocking.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — fixture correction only (see below).
- Unchanged as designed: `putDeferredProgression`, `takeDeferredProgressionsForRerun`, the rewind prune. No doc file names deferral close semantics, so no doc update (plan).

## Pre-existing test corrected (fixture, not assertion)

`phase-advance-decisions.test.ts` "decide refuses a close while a deferred progression names the phase": the seeded deferral pointed at the handoff of a clean passed record with a wall-clock `opened_at` — the precise legitimate supersede shape that brief criterion 1/3 says must advance, so the first-run failure was the fixture, not the product. Corrected to the production shape: deferral `opened_at` copied from its own dispatch, which completes `blocked` as every deferral-carrying dispatch does, making self-proof impossible. Both assertions (refusal while live, advance once drained) are unchanged. Cited in the `Test-Change` trailer on `126cf64723`.

## Commands run and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test --test-name-pattern 'deferral-unit-supersede' phase-advance-replays.test.ts` (via run-check) | pre-commit | **8 pass 0 fail** — first green of all criteria on the real implementation | `implementation/check-deferral-criteria-proof-1796295115363-446704.log` |
| `bun test phase-advance-replays.test.ts` (full file) | pre-commit | 64 pass 0 fail | `implementation/check-replays-full-1796295195489-489654.log` |
| `bun test` residue/retirement/manual-close suites | pre-commit | 99 pass 0 fail | `implementation/check-close-suites-1796295206384-552259.log` |
| `bun test` unit-outcome + decisions suites | pre-commit | 217 pass 1 fail — the malformed fixture above | `implementation/check-unit-outcome-suites-1796295213099-559280.log` |
| `bun test phase-advance-decisions.test.ts` after fixture correction | pre-commit | 140 pass 0 fail | `implementation/check-decisions-rerun-1796295374671-591650.log` |
| `bun run hooks:typecheck` | pre-commit | green | — |
| `akrogon verify` | `126cf64723` | **green** — verify setup: 0; verify cheap: 0 | `implementation/check-setup-1796295624632-633768.log`, `implementation/check-cheap-1796295645059-633768.log` |

Red-first evidence is recorded in `plan.md` Red Evidence: natural reds for C1/C2/C4, base greens for C3, per-shape violating reds for C3a–C3e, the no-sweep discrimination red, and the throwaway full-shape validation run, all under `implementation/`.

## Outcome per brief criterion

1. **C1 covering rewrite in one dispatch clears the close** — pass (red-first natural red `check-deferral-c1-red-*.log`).
2. **C2 rewrite split across two dispatches clears the close** — pass (red-first natural red `check-deferral-c2-red-*.log`).
3. **C3 negative shapes keep blocking** — all five pass; base green plus per-shape violating reds recorded in planning.
4. **C4 close deletes the deferral; the next walk closes clean** — pass, including the discrimination that the proof records are swept before walk-2 (red-first natural red `check-deferral-c4-red-*.log`, discrimination red `check-deferral-c4-nosweep-red-*.log`).
5. **C5 present-tense blocking elsewhere preserved** — no blocking path in hook-driven advancement was touched; the sweep opt-in is exclusive to the checked close; the full replays file (64 pass) and the close/outcome suites cover the existing blocking shapes.

## Known limitations and unverified criteria

- Hook-driven advancement of a plain/checkpoint phase can still carry a live unproven deferral past its phase (preserved limitation, confirmed in planning). That path now cannot delete the deferral either, since it never passes `sweepDeferred`.
- No unverified criteria; no operator blockers.

## Freshness at close

`origin/main` re-fetched immediately before this report: still `8db219ee4b` = `$AKROGON_BASE`; merge-base unchanged. No rebase needed.
