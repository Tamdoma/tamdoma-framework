# Intake: legacy-leftovers

## Scope
Leaf remove-operator-bootstrap owns #95 and waits on remove-legacy-route. #87, #89, #99 have no leaf: they close by command when remove-legacy-route lands.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#95
- GitHub: Tamdoma/tamdoma-framework#87
- GitHub: Tamdoma/tamdoma-framework#89
- GitHub: Tamdoma/tamdoma-framework#99
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#95
# admin-bootstrap-operator-ds composes an upstream handoff the hooks reject and cannot write its own log

Source: Tamdoma/tamdoma-framework#95
URL: https://github.com/Tamdoma/tamdoma-framework/issues/95

Unverified intake.

## Observation
Related to #62. Once `admin-bootstrap-operator-ds` itself was dispatched (direct-mode handoff with a staging `deliverable_dir` under the workspace deliverables lane), it still could not complete as written:

1. The upstream handoff composed by `composeDesignSystemHandoff` (`scripts/admin-bootstrap-operator-ds-core.ts`) lacks the `id`, `mode` and `outputs` fields that `pretool-skill` requires, so the `design-create-design-system` spawn is rejected until they are added by hand.
2. The upstream output has to land in `.claude/shared/design-systems/_operator/`, which the handoff output validator refuses. The fork staged the files under the deliverables lane and copied them across with Write, because Bash copies naming the staging path are blocked.
3. The skill's own execution log path was refused by the orchestrator-write hook ("Cannot write to skill output path; use Skill tool"), so the run left no log apart from `_operator-bootstrap-log.json`.

## Location
`admin-bootstrap-operator-ds` (`scripts/admin-bootstrap-operator-ds-core.ts`); `pretool-skill` handoff validation.

## Reproduction
Dispatch `admin-bootstrap-operator-ds` with `force: false` on a repo without `.claude/shared/design-systems/_operator/`.

## Expected behavior
The bootstrap composes a valid upstream handoff, writes to its documented location and records its log.

## Urgency
Blocks `cast-satellite-status-report` (`OPERATOR_DS_MISSING`) on any fresh install. Worked around by hand.

## Source: Tamdoma/tamdoma-framework#87
# check-rendered-contrast measures the wrong colours on dev-build-astro output: oklab/oklch unsupported, reveal animations captured mid-fade, stroked text read as its transparent fill

Source: Tamdoma/tamdoma-framework#87
URL: https://github.com/Tamdoma/tamdoma-framework/issues/87

Unverified intake.

## Observation
`check-rendered-contrast` in `test-audit-satellite-network` measured the wrong colours on `dev-build-astro` output in three ways (satellite-network run, 10 sites):

1. **oklab/oklch unsupported.** `scripts/contrast-core.ts` `parseColor` throws `Unsupported color: oklab(...)`. Tailwind v4 (the `dev-build-astro` default) emits computed colours as `oklab()`/`oklch()` whenever an opacity modifier or `color-mix` is used, so any such text halts the check.
2. **Reveal animations measured mid-transition.** `.claude/browser-core/scripts/render.mjs` `extractTextStyleEvidence` emulates only `prefers-color-scheme`. Components with `data-animate` scroll/fade reveals are captured at partial opacity, producing contrast failures that do not exist once the animation settles (2 sites).
3. **Outlined text read as invisible.** Text styled `color: transparent; -webkit-text-stroke: 2px <ink>` (decorative ranking numerals on one site) is recorded with the transparent fill as its foreground, composited to white-on-white. The visible colour is the stroke.

Local fixes that cleared all three: oklab/oklch conversion in `parseColor`; always emulating `prefers-reduced-motion: reduce` in the extractor; using `webkitTextStrokeColor` as the foreground when the fill is transparent and the stroke width is above 0.

## Location
`test-audit-satellite-network` (`scripts/contrast-core.ts`), `browser-core` (`scripts/render.mjs`, `extractTextStyleEvidence`), satellite-network phase `per-site-audit`.

## Reproduction
Run `per-site-audit` on a `dev-build-astro` satellite build that uses Tailwind opacity modifiers, `data-animate` reveals, or stroked transparent text. Reproduced on every affected site.

## Expected behavior
The check parses every CSS colour format Chromium returns, measures the settled (non-animating) state, and measures the colour a reader actually sees.

## Urgency
Blocks the per-site audit for affected sites. Workaround: patch the two files locally.

## Source: Tamdoma/tamdoma-framework#89
# A halted per-site audit renames the whole 08-audit/ folder, sweeping earlier phases' impeccable-audit evidence into the failure folder

Source: Tamdoma/tamdoma-framework#89
URL: https://github.com/Tamdoma/tamdoma-framework/issues/89

Unverified intake.

## Observation
When a per-site `test-audit-satellite-network` run halts, the failure path renames the whole `site-N/08-audit/` directory to `08-audit.failed.event-N/`. That directory also holds outputs of earlier, unrelated phases (the `per-site-*-impeccable-audit-*` folders from the design, image, components, compositions and mockup audits) and `.gitkeep`. After a halt, git shows those tracked files as deleted, and the earlier phases' evidence sits inside a folder named as this audit's failure. It happened three times in one run and was restored by hand each time.

## Location
`test-audit-satellite-network` failure/quarantine path; satellite-network phase `per-site-audit`; `seo/satellite-network/<network>/site-N/08-audit/`.

## Reproduction
Run a per-site audit that halts (any gate) on a site whose `08-audit/` already holds impeccable-audit folders from earlier phases.

## Expected behavior
Only this audit's own outputs (`audit-report.md`, `deploy-readiness.json`, `per-site-comparison-payload.json`) are quarantined; other phases' artifacts stay in place.

## Urgency
Moves committed evidence of earlier phases on every failed audit. Workaround: move the folders back by hand.

## Source: Tamdoma/tamdoma-framework#99
# In-flight satellite-network run cannot continue after framework update: progression engine refuses adoption and only recovery resets to phase 1

Source: Tamdoma/tamdoma-framework#99
URL: https://github.com/Tamdoma/tamdoma-framework/issues/99

Unverified intake.

## Observation
After updating the framework, a satellite-network (v1) blueprint run that was mid-way through could not continue. The new progression engine refuses to adopt the existing run, and the only recovery it offers resets the run to phase 1.

Before the update, the project was on release 44612466. Network `hoboken-nj-aesthetics-2026-q3` was at phase 13 (`per-site-audit`), which was complete: 10/10 per-site audits pass, and the network comparison passes. The operator ran `bun run framework:update --overwrite` to move to release `281a0cd640b9df8510d4ef00a27d11b9dab2c395`. The reason for updating was to get the `cast-satellite-status-report` version that no longer needs the `_operator` design system, because issue 62 makes that design system impossible to bootstrap.

After the update:
1. Editing `phase` / `current_phase_index` in `.spec/workspaces/seo/orchestrator/state.md` is refused by the progression-tuple guard: "Progression tuple fields may only change through advance-phase.ts or enter-blueprint.ts".
2. Dispatching `cast-satellite-status-report` for `network-preapproval-status` is refused by phase-sequence: "Skipped 1 phase(s); expected per-site-audit".
3. `bun .claude/workflow/scripts/advance-phase.ts --from per-site-audit` refuses: "State file ... is in blueprint mode without a finite phase_entered_at; run .claude/workflow/scripts/enter-blueprint.ts to re-enter the blueprint".
4. `enter-blueprint.ts satellite-network` would write index 0 and delete the previous blueprint's phase records. `--at <phase>` requires a declared entry phase, but `.claude/workspaces/seo/blueprints/satellite-network.md` declares none.

`per-site-audit` is parallelizable, so `advance-phase` also expects `--manifest` coverage from admitted batch records. The dispatches made before the update never produced those records.

Net effect: a network that is mid-blueprint cannot continue after updating, and the operator has to roll the framework back.

## Location
- Framework update from release 44612466 to release 281a0cd64 (`admin-factory-update`, `run-factory-update.ts --overwrite`)
- `.claude/workflow/scripts/advance-phase.ts`
- `.claude/workflow/scripts/enter-blueprint.ts`
- progression-tuple and phase-sequence hook guards
- satellite-network v1 blueprint manifest

## Reproduction
1. On release 44612466, run a satellite-network v1 blueprint through to `per-site-audit` (phase 13).
2. Run `bun run framework:update --overwrite` to reach release 281a0cd64.
3. Try to dispatch `network-preapproval-status`, or run `advance-phase.ts --from per-site-audit`.

This was observed once, on 2026-09-28.

## Expected behavior
Either the updater or the progression engine should migrate in-flight state, for example by backfilling `phase_entered_at` and treating phases completed before the update as closed. Alternatively, `enter-blueprint` should allow re-entry at the currently recorded phase for an existing run.

## Urgency
Any network that is mid-blueprint cannot adopt the update without losing its progression, so the operator is blocked from the fixed status report and the other fixes in the release. Workaround: revert the update commit and continue on release 44612466, skipping the status report because issue 62 still blocks it there.

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- #95: the status-report blocker is fixed by satellite-review (commit 8169915b9, `cast-satellite-status-report/scripts/preflight.ts:11-16`). The skill's `scripts/` is empty and its core sits in `libraries/`. Its only consumer is the v1 runbook (`runbook.md:14,132`), whose pin remove-legacy-route keeps on purpose (`remove-legacy-route/implementation/brief-6.md:56-58`) (B, C, A).
- #87: v1 Astro build colours only. v2 carriers are opaque token colours (satellite-build DC6-7) (B, C).
- #89: on v2, `08-audit` holds only this audit's outputs (`render-sites.ts:535-536`), review goes to `08-review`, so the rename sweeps nothing else (C, A). B held it open because `audit-core.ts:489-492` still renames the whole folder.
- #99: v1 in-flight update. No v1 network is in flight (retirement-steps QB-B1) (B, C).
