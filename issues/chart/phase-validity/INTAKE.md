# Intake: phase-validity

## Scope

framework, autopilot pass of 2026-10-29 over the 26 open reports, split at the opening map (A's pick 1a). This chart: #486 #492 #493.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#486
- GitHub: Tamdoma/tamdoma-framework#492
- GitHub: Tamdoma/tamdoma-framework#493
- Operator: door pane wA:pMT, 2026-10-29T07:14Z

## Source: Tamdoma/tamdoma-framework#486

# advance-phase refuses content-verify close on a contract-input hard-break from a pretool refusal of a skill not assigned to the phase; the break can never be replaced

Source: Tamdoma/tamdoma-framework#486
URL: https://github.com/Tamdoma/tamdoma-framework/issues/486

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

`bun .claude/workflow/scripts/advance-phase.ts --from content-verify --gate-handoff .spec/workspaces/seo/orchestrator/handoffs/2026-10-28T23-30-00Z__content-verify.json` refused:

```
advance-phase: refused: phase content-verify close refused: triage hard-break 0f9b6e4c82c44dcb (invalid-contract-or-input) for phase content-verify (disposition: hard-break)
```

The closing verify had already passed: verdict `pass`, 0 repairs, bound to that gate handoff. The hard-break was the only blocker, and the close check skipped all 24 leftover problems in the phase as stale.

The break did not come from a run. Earlier the same day, pretool-skill refused a `write-review-copy` dispatch (`.spec/workspaces/seo/orchestrator/handoffs/2026-10-28T09-00-00Z__content-review-f31.json`) with:

```
handoff-schema-invalid: Handoff validation failed:
  - skill-not-allowed-in-phase: phase content-verify in blueprint satellite-network-v2 is assigned to write-satellite-content (repairs_with write-satellite-batch), not write-review-copy
```

That handoff file is no longer on disk.

## Location

Blueprint satellite-network-v2, phase content-verify (index 7), workspace seo, network metro-pain-clifton-2026-q4. Framework release 7427df845. Paths involved:
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`
- `.claude/hooks/infrastructure/residue-triage.ts`
- `.claude/workflow/scripts/advance-phase.ts`

## Reproduction

1. In a blueprint phase, dispatch a skill that the phase does not assign, with a handoff whose `phase` names that phase. pretool-skill refuses it with `skill-not-allowed-in-phase`.
2. Complete the phase's assigned skill cleanly until the gate passes.
3. Run `advance-phase.ts --from <phase> --gate-handoff <passing handoff>`. It is refused on the hard-break.

Seen once. Not re-run as a deliberate repro.

## Expected behavior

A refusal that ran nothing should not block the phase close forever. Either pretool should not record it as a phase-blocking hard-break, or the break should clear once the phase's assigned skill completes cleanly.

## Urgency

The phase close is blocked permanently with no in-workflow path forward. The break category is never acceptable, and no allowed run can replace it.

Workaround used on operator authorization: set `triage_problems["0f9b6e4c82c44dcb"].retired_at` in `.spec/workspaces/seo/orchestrator/.hook-state.json`, with a backup kept. `advance-phase.ts` then closed content-verify -> network-photo-gate.

## Suspected cause

Main condition: `handoff-schema.ts` (around line 61) records every Skill refusal, `skill-not-allowed-in-phase` included, as a `contract-input` hard-break. The break carries the handoff's own `phase` field and its path as `dispatch`.

`hardBreakReplaced` (`residue-triage.ts:642`) clears a break in only two ways:
- the same dispatch completes, or
- a later completed dispatch opens whose handoff has the same `skill`, `phase` and `blueprint`.

The refused skill can never run in that phase, so neither can happen.

Contributing condition: once the refused handoff file is gone, `factSkill` is null and the break stays live under any rerun. `residue-triage.ts:225` marks hard-breaks as never acceptable, so no operator disposition path exists either. `triageRefusals` in `advance-phase.ts` (around line 740) treats the break as live.

Possibly the same pattern: an earlier `handoff-invalid` refusal (handoff not found) also recorded a break. It was recorded with phase `unknown`, so it did not block this close.

Whose view: agent.

Files read:
- `.claude/hooks/infrastructure/residue-triage.ts` (lines 640-725)
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (lines 50-85)
- `.claude/workflow/scripts/advance-phase.ts` (lines 130-320, 600-760)

These are the vendored copies in the consumer repo, so they may differ from current framework source.

Not inspected: whether current framework source already filters `skill-not-allowed-in-phase` out of the hard-break recording, and why the f31 handoff file is missing (`.spec` is gitignored, so there is no history).

Related reports:
- Tamdoma/tamdoma-framework#444 (closed): a different break kind, an execution break not replaced by a same-unit rerun. It is the same "break never replaced" family.

Searched Tamdoma/tamdoma-framework, all states: "hardBreakReplaced contract-input" (limit 8, none), "hard-break never replaced" (limit 8), plus the filing account's reports since 2026-10-26 (limit 20).

## Source: Tamdoma/tamdoma-framework#492

# Accepted checker residue binds to the dist build, so the render-verify repair lane (which must rebuild) voids every earlier phase acceptance and pretool-skill blocks all dispatches with "Checker complaint … is unresolved for phase <closed phase>", with no supported rerun path

Source: Tamdoma/tamdoma-framework#492
URL: https://github.com/Tamdoma/tamdoma-framework/issues/492

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, framework release 7427df8. Phase `development-page-assembly-finalize` closed with three operator-accepted checker complaints (`record-residue-acceptance.ts`, operator answers "good enough"): `checker:architecture-compliance:b570c7e8acb46dc2`, `checker:nav-closure:093ebdcb09384ea3`, `checker:script-execution:b0bc80fedc734e4c`. The walk advanced through `development-forms-declaration` to `development-render-verify` (`repairs_with: dev-assemble-batch`).

Render verify r2 wrote a `repairs.json`; `batch-lane.ts repair` dispatched two `dev-assemble-batch` repair batches, which changed page data and components. To verify the repairs, `website/dist` was rebuilt (`npm run build`, 2026-10-28T19:46:48Z, new `build_id`). The next `test-verify` dispatch (render verify r3, the acceptance run) was refused by PreToolUse:

```
[tamdoma][BLOCK][verification-gate] Checker complaint checker:architecture-compliance:b570c7e8acb46dc2 is unresolved for phase development-page-assembly-finalize. Re-run its skill to resolve it.; Checker complaint checker:nav-closure:093ebdcb09384ea3 is unresolved …; Checker complaint checker:script-execution:b0bc80fedc734e4c is unresolved …
```

Re-recording the same answers succeeded (`recorded: [3 ids]`) and the dispatch was refused again identically. Each problem's `bindings.build` holds the old dist (`build_id 02217885…`, `built_at 2026-10-28T16:12:23Z`, `tree_sha 6c1c83ff…`).

The suggested recovery is unavailable: the finalize phase is closed, `recheck-completion.ts` refuses a closed phase's attempt (`completion already passed` when `phaseNow !== phase`), and a fresh finalize dispatch would be out of phase.

## Location

- `.claude/hooks/infrastructure/residue-triage.ts` `residueDisposition` (lines 458-492) and `bindingsCurrent` (442-450): an acceptance is `void` when `buildCurrent(bindings.build)` is false.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (around lines 60-95): blocks any Skill dispatch while a non-retired checker problem is not accepted-current, unless the dispatch is a same-skill same-phase rerun.
- `.claude/hooks/scripts/recheck-completion.ts` `eligibility` (around line 565).

## Reproduction

Accept a dist-bound checker complaint in one phase, advance to a later phase whose repair lane changes source, rebuild dist, then dispatch any skill. Seen once on this project; deterministic from the code paths above.

## Expected behavior

Not provided beyond: an operator acceptance from a closed phase should not become a permanent block when a later blueprint phase's own repair lane legitimately rebuilds the site, or there should be a supported way to re-bind it.

## Urgency

Blocks the blueprint at `development-render-verify` with the repairs done and verified in the build. Workaround attempted: raise the `subagentstop-skill.ts` hook timeout (see #488) so a closing re-dispatch of the finalize skill can re-run its gates on the new build; whether phase enforcement admits that dispatch is untested.

## Suspected cause

Accepted residue is scoped to the artifact revision including the dist build, and later phases are designed to rebuild dist; nothing re-binds or carries forward a closed phase's acceptance when the build changes for a reason the blueprint itself prescribes, and the only re-bind path (rerun the owning phase's skill) is closed once the walk advances.
Whose view: agent.
Files read: the three files above (installed copies in the consumer repo, release 7427df8; not the destination source), `.spec/workspaces/website/orchestrator/.hook-state.json` (`triage_problems`, `residue_acceptances`), the render-verify r2 log and repairs.json.
Not inspected: whether `advance-phase.ts` or another orchestrator script can re-bind an accepted problem to a new build.
Related reports: Tamdoma/tamdoma-framework#488 (open; browser gates cut off by the 8 s SubagentStop budget, which removes the in-phase rerun option), #483, #484, #485 (open; the accepted complaints themselves). Searched Tamdoma/tamdoma-framework, states all, "acceptance void build", "accepted residue rebuild", "bindingsCurrent build", "repairs_with accepted" limit 5, and author @me created:>=2026-10-26 limit 40.

## Source: Tamdoma/tamdoma-framework#493

# development-render-verify (parallelizable + repairs_with) cannot close after a render repair that touches shared components: advance-phase needs a test-verify record naming the page manifest and current unit outcomes for every page, which only a full re-run of all page-assembly batches restores

Source: Tamdoma/tamdoma-framework#493
URL: https://github.com/Tamdoma/tamdoma-framework/issues/493

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-render-verify` (`skill: test-verify`, `parallelizable: true`, `repairs_with: dev-assemble-batch`; the only phase in this blueprint with both), framework release 7427df8.

1. Render verify r2 wrote `repairs.json` (12 units); `batch-lane.ts repair` dispatched two `dev-assemble-batch` batches that changed shared components (`SectionFreeVsPlus`, `SectionProcessSteps`, `SectionContentHubNav`, `SectionGuideBody`) and page data.
2. Render verify r3 (acceptance run) PASSED with `repairs.json` empty. `advance-phase.ts --from development-render-verify --gate-handoff <r3>` refused: `phase development-render-verify is also parallelizable: pass --manifest <path>`.
3. With `--manifest website/manifest.yaml`: `matches no admitted record's inputs.manifest_path`. With the repair batches' `manifest_path` (the r2 `repairs.json`): same refusal, because `checkManifestRule` only considers generation (non-repair) records, and no `test-verify` handoff carries `inputs.manifest_path`.
4. A further render verify r4 carrying `inputs.manifest_path: website/manifest.yaml` PASSED (empty repairs). The close then refused: `manifest coverage incomplete … missing unit outputs:` all 18 page units. `unitOutcomes().unfinishedUnits` treats each unit as unfinished because its recorded revisions no longer match disk after the shared-component repair.
5. The only path to current outcomes is a generation round of `dev-assemble-batch` over all 18 units, which is now running with no intended page changes.

Separately: running `batch-lane.ts sync website/manifest.yaml` rewrote the unit statuses to `pending`, changing the manifest hash, which voided every accepted checker complaint bound to that manifest (`bindings.manifest.sha`) and made pretool-skill block all dispatches until the file was restored (see #492).

## Location

- `.claude/workflow/scripts/advance-phase.ts` `checkManifestRule` (lines 433-475), `coverageMissingUnits`, and the parallelizable + `--gate-handoff` close path.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` / unit-outcome evaluator `unfinishedUnits` (revision-match rule, around line 125).
- `.claude/workspaces/website/blueprints/national-brand-website.md` phase `development-render-verify`.

## Reproduction

Reach `development-render-verify`, let render verify emit any repair that touches a component shared by several pages, run the repair batches, re-run render verify to an empty `repairs.json`, then try to close. Seen once on this project; deterministic from the code paths above.

## Expected behavior

Not provided beyond: a passing acceptance run with empty repairs should be able to close the phase without rebuilding every page.

## Urgency

Each render repair costs a full page-assembly re-run plus extra verify rounds; on this project the cascade also interacted with #488 and #492. Workaround in use: the full 18-page generation round.

## Suspected cause

The phase combines two close contracts: the parallelizable manifest rule (designed for the batch skill that owns the manifest) and the repairs_with gate-handoff rule. `test-verify` never produces manifest unit outcomes, and a shared-component repair invalidates every unit's recorded revision, so the manifest rule can only be satisfied by re-running all generation units.
Whose view: agent.
Files read: `advance-phase.ts` (lines 200-260, 433-475, `coverageMissingUnits`), `batch-size-fit.ts` (lines 115-140), `parallel.md` (batch scripts and repairs_with sections), the blueprint phase definition, render-verify r2-r4 logs. Installed copies in the consumer repo, release 7427df8; not the destination source.
Not inspected: whether test-verify is meant to declare `unit_execution.batching` for this phase.
Related reports: Tamdoma/tamdoma-framework#492 (open; accepted residue voided by rebuild and manifest changes), #488 (open; gates cut off by the SubagentStop budget). Searched Tamdoma/tamdoma-framework, states all, "render-verify manifest coverage" limit 5, and author @me created:>=2026-10-26 limit 40.

## Source: operator 2026-10-29T07:14Z

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

## Agent findings

Shared opening map (A, B, C, 2026-10-29, HEAD 4561e7959c): issues/chart/hook-budget/slots/map-merged.md, with map-A.md, map-B.md, map-C.md and the rebuttals map-rebuttal-B.md, map-rebuttal-C.md beside it.

Loop: false checker finding, operator acceptance bound to build and manifest bytes, a later prescribed rebuild voids it, a global dispatch veto follows, and the only recovery is an out-of-phase rerun or a hand edit of hook state. Consultant split: closed-phase acceptance as history (A,B) vs repair records re-bind with rerun (C); #493 remove parallelizable on the test-verify gate phase (A,B) vs repair records satisfy coverage (C). Refusal logging stays; only the hard-break obligation goes (B-R2).

Cross-chart record (hook-budget, forks/hook-work.md Taken Q2, 2026-10-29): historical attempt-record retention in `.hook-state.json` (append-only `attempt_records` with baselines and terminal snapshots, parsed and rewritten by every mutation) belongs to this chart, rule and implementation; its consumers are residue-triage `hardBreakReplaced`, advance-phase attempt evidence and step-commit predecessor ownership.
