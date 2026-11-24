# Leaf review: walk-stop-truth (Slot C)

## Epic / `state.yaml` (`shapes.md` `## Leaf files`)

- **`sources` under multi-leaf issues:** `shapes.md` states *"every leaf beneath that [completion] owner carries its exact identity in sources."* Here `hook-misfires` and `step-outcome` put different GitHub IDs on sibling leaves (`#801` vs `#836`; `#859` vs `#854,#862` vs `#802`). Confirm `akrogon` closes per-leaf `sources` under an epic/issue, or align `sources` with the completion owner.

## `hook-misfires/gate-approval-one-rule`

1. **Contradictory Done-criterion #4 vs `## What`:** `## What` prints `bun .claude/skills/<approval_skill>/scripts/resolve-gate.ts <network_id>` *"with ... caps flags as placeholders"*, while criterion 4 requires running the printed command verbatim against a ready-domain fixture gate. At HEAD (`resolve-gate.ts:346-352`), placeholder flags like `--max-network-spend <usd>` parse to `NaN` and throw `PURCHASE_CAPS_MISSING`.
   - **Fix:** Print the bare runnable command (`bun .claude/skills/<approval_skill>/scripts/resolve-gate.ts <network_id>`) and mention optional `--max-network-spend`/`--max-account-spend` flags outside the command string.
2. **Test-file names & missing fixtures:** Criteria 1–2 name test files (`resolve-gate.test.ts`, `intent-approve.test.ts`, `body-binding-gate.test.ts`) instead of results; `design.md` omits `.claude/skills/admin-satellite-discard/test/{body-binding-gate,reject-branch}.test.ts` from fixtures to update.
   - **Fix:** Rewrite criteria 1–2 as observable results and add those two test paths to `design.md`.

## `hook-misfires/path-segment-check`

1. **Ambiguous leading-slash cases in Done-criterion #1:** Bare `/a..b` or `/credentials.astro` (without `/website/`) is still refused by `path-security.ts:91` (`must be repo-relative`).
   - **Fix:** Name `/website/src/pages/[...home].astro`, `/website/a..b`, and `/website/src/pages/credentials.astro` for the leading-slash active-workspace cases.
2. **Test-file names in criteria:** Criteria 1–2 name `path-security.test.ts`; state them as behavioral results and keep the file name in `design.md`.

## `step-outcome/halt-record`

1. **Tautological Done-criterion #4 (`leaves repairs_used unchanged`):** `verify-rendered-review.ts` never mutates `repairs_used` (`design-prep.ts` does); this passes before the fix.
   - **Fix:** Assert that a `same_design` pair involving a site in a halting convergence group writes neither `design-review-request.json` nor `homepage-design-blocked.json` (when no per-site `design` finding exists).
2. **Unprovable grep in Done-criterion #5:** `grep -rn "killed run" .claude --include='*.ts'` also hits tests (`.claude/hooks/tests/*.ts`) and comments (`verification-gates.ts:9`, `run-verification-gates.ts:13`, `recheck-completion.ts:19,44`, `skill-completion.ts:218,273,280`).
   - **Fix:** Exclude tests/comments (e.g., grep non-test code literals or assert behavior directly on no-log completion and the four readers).
3. **Minor doc typo (`design.md`):** `"rewind to the review phase"` -> rewind target is `network-photo-gate` (phase 9).

## `step-outcome/admission-reads-phase`

1. **Undefined "open record" in `## What` & Criterion #2:** Does not specify whether "open record" means `completed_at === undefined` or `completion_outcome !== 'passed'` (which `recheck-completion.ts:183` replays).
   - **Fix:** State the exact predicate (`completed_at === undefined || completion_outcome !== 'passed'`).
2. **Stale open question in `design.md`:** `schema-spine/scripts/capture.ts:439-443` already sets `batchHandoff.skipped_phases = ['technical-seo-planning']` and does not rely on the DONE-log shortcut. Drop it.
3. **Test-file names in criteria:** Criteria 1–2 name `validate-phase-sequence.test.ts`; state by result.

## `step-outcome/shell-stall-notice`

1. **False claim in `design.md`:** *"background tasks carry `id`, `type`, `status` and `description`, not a command."* At HEAD, `events-p10.jsonl:3` carries both `description` and `command: 'sleep 12 && echo BG-DONE'`. Correct the architecture note.
2. **Missing consumer & missing owned types:**
   - `posttool-skill.ts:270-279` (early-stop drain) has the same `child-not-terminal`-only notice filter as `subagentstop-skill.ts:142`; without updating it, early-stop `shell-running` stalls stay silent.
   - `hook-state-core.ts:571,592` and `hook-state-tracking.ts:1848` type `background_tasks` without `description?: string`; add them to Owned surfaces so `hooks:typecheck` passes.
3. **Mid-run wait noise (`events-p10.jsonl:3`):** At index 3 of `p10`, the worker has not handed back (`SubagentHandback` is index 6); queueing a notice when `missing-handback` is also present will fire on normal mid-run background Bash waits. Specify whether the notice queues only when `shell-running` is the sole condition (or handed back), or explicitly accept mid-run notices on `p10`.

## `step-outcome/phase-close-commit`

1. **Unbuildable `to === 'completed'` wiring (`## What` vs Criterion #3):** All three call sites (`posttool-core.ts:496`, `advance-phase.ts:1197`, `hook-state-checkpoint.ts:617`) skip `deleteBlueprintPhaseRecords` when `advancement.to === 'completed'` because `enterBlueprintChecked` (`hook-state-checkpoint.ts:1231`) needs those records to build the walk receipt. Relying on `deleteBlueprintPhaseRecords` to return swept roots either breaks walk receipts or breaks Criterion #3.
   - **Fix:** Extract root collection into a pure helper called on every `advancement.status === 'advanced'` (including `to === 'completed'`), keeping `deleteBlueprintPhaseRecords` skipped on `to === 'completed'`.
2. **Missing caller of deleted `stageDeletedDispatchFiles`:** `rewindChecked` (`hook-state-checkpoint.ts:1556`) also calls `stageDeletedDispatchFiles`; deleting it (Criterion #4) breaks compilation unless `rewindChecked` is in Owned surfaces and stops staging rewind holds.
3. **False parenthetical in `design.md`:** `foundation-init` *does* declare `outputs.deliverable_dir` (proven by its `#802` root hold on `seo/satellite-network/rejuvenations-nortonville-ky-2026-11`). Remove `(foundation-init)` from the "declares no root" open question.
