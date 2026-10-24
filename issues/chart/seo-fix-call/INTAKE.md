# Intake: seo-fix-call

## Scope

Destination: a blueprint call whose callee shares the caller's workspace package (`local-business-website` phase `seo-fix-call` invoking `website/technical-seo-fix`) runs the callee and returns the caller to its call phase, or the call protocol states how a same-workspace callee is handled (#332). Part of the autopilot handed list (#313-#341). The chart's opening map confirms or regroups.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#332
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT


A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#332

# seo-fix-call invokes website/technical-seo-fix in the caller's own website workspace, so entering the callee overwrites the caller's blueprint state and the caller cannot be restored

Source: Tamdoma/tamdoma-framework#332
URL: https://github.com/Tamdoma/tamdoma-framework/issues/332

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

The `local-business-website` walk reached phase `seo-fix-call` (index 48, `skill: manual`, `invokes_blueprint: website/technical-seo-fix`) after the `seo/technical-seo-audit` excursion finished. The callee `technical-seo-fix` declares `workspace_package: website`, which is the same package and workspace as the caller.

Following `blueprint-call.md` steps 5-8 means activating `website/technical-seo-fix` and running `enter-blueprint.ts technical-seo-fix`. That script writes the leaving walk's receipt, deletes the previous blueprint's records, and sets the callee tuple (blueprint, phase, index 0) in the same `.spec/workspaces/website/orchestrator/state.md` that holds the caller's tuple. After the callee finishes, step 8 ("restore the caller workspace and caller phase") has no supported path. Re-entering `local-business-website` lands on index 0, because the blueprint declares no `entry_phases` for `--at seo-fix-call`, and hand edits to the progression tuple are refused.

The excursion was not started. The operator chose to apply the fixes in Direct mode instead.

## Location

- `.claude/workflow/orchestrator/blueprint-call.md` (call protocol, steps 5-8)
- `.claude/workspaces/website/blueprints/local-business-website.md:271-275` (`seo-fix-call` phase). `ecommerce-website.md` and `national-brand-website.md` also reference `technical-seo-fix`.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` (`workspace_package: website`)
- `.claude/workflow/scripts/enter-blueprint.ts`

## Reproduction

1. Run `local-business-website` through `seo-audit-call` to `seo-fix-call`.
2. Follow `blueprint-call.md` to enter `website/technical-seo-fix`.
3. The caller's tuple at index 48 is replaced, and no command restores it.

Frequency: every walk that reaches `seo-fix-call`.

## Expected behavior

A blueprint call can run its callee and return the caller to its call phase, as `blueprint-call.md` step 8 describes. Or the protocol states how a same-workspace callee is handled.

## Urgency

The documented `seo-fix-call` excursion can't run without losing the caller's progress, one phase before the walk ends. Workaround: apply the fixes in Direct mode with `dev-build-astro` and `test-verify`, then approve the caller's checkpoint. This loses the callee's own phase tracking.

## Suspected cause

Supported hypothesis (agent): the call protocol assumes the callee lives in a different workspace. Its frame example uses `caller_workspace: website` and `callee_workspace: seo`, and it relies on separate per-workspace state files to keep the caller's tuple intact. `technical-seo-fix` is packaged in `website`, so caller and callee share one state file. A contributing factor is that `enter-blueprint.ts` replaces the tuple and records, and offers no return-to-caller path. The `--at` flag works only for declared `entry_phases`, and the caller blueprint declares none.

Files read: `blueprint-call.md`, `enter-blueprint.ts` header, the `seo-fix-call` phase in `local-business-website.md`, and `technical-seo-fix.md` frontmatter. The project copies are an installed framework snapshot, not the destination source.

Not inspected: `enterBlueprintChecked` in `hook-state.ts` beyond the script header, and whether `admin-activate-workspace` has an undocumented branch for a callee in the same package. Either could disprove this.

Related reports: none found (Tamdoma/tamdoma-framework, queries "blueprint call workspace" and "technical-seo-fix", all states, limit 10).
