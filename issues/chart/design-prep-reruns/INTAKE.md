# Intake: design-prep-reruns

## Scope

Rerunning design-prep, in the same design cycle or a later one, dispatches every outstanding handoff under an id no DONE log holds, and keeps each redesigned site's pending renderer upgrade until network-build has built that site at the target.

Split by A under autopilot at the shared opening map (merged notes: issues/chart/design-prep-reruns/slots/map-merged.md). Six charts, one per destination: design-prep-reruns (#496, #499), satellite-answer-attribution (#501), satellite-nav-contract (#497, #498, #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504). Reason: each outcome has its own authority and can pass alone (B rebuttal B6, C rebuttal R4); #500 sits with the measures because what the measures must locate depends on the nav contract (B,C; C rebuttal R5). Rejected: A's first grouping of #501/#502/#504 into one chart by shared feedback loop (a shared detection gap is not a shared destination), and #500 with #503 by renderer-version owner (version numbering is sequencing, settled at merge). Rejected: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6, B rebuttal B1). Standing dissent: B would split client-first ranking out of archetype-templates into its own chart; A keeps it as a fork there.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#496
- GitHub: Tamdoma/tamdoma-framework#499
- Operator: door pane wA:pMT, 2026-10-29T15:24Z, /chart-issues arguments

## Source: Tamdoma/tamdoma-framework#496

# A second homepage-design cycle cannot dispatch display copy: design-prep keeps the old display-copy handoff (id ...-1) whose log is already DONE, so pretool blocks log-collision

Source: Tamdoma/tamdoma-framework#496
URL: https://github.com/Tamdoma/tamdoma-framework/issues/496

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, release 7427df845, phase network-homepage-design, second design cycle (operator-named redesign of all 10 sites after a content rewrite removed every home-display.json). design-prep put all 10 sites in `needs_display_copy`, but every `display-copy-handoffs/site-N.json` still carried the first cycle's id `display-copy-cvva-pbn-2026-q4-site-N-1`, and its log under `design-logs/` already read `result: DONE`. Every dispatch was refused:

```
[tamdoma][BLOCK][log-collision] Declared log path already holds a DONE log script=pretool-skill.ts path=.spec/workspaces/seo/satellite-network/cvva-pbn-2026-q4/design-logs/display-cop…
```

## Location

`.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: `displayCopyHandoff` hardcodes `'display-copy-' + networkId + '-' + siteId + '-1'` (~line 351), and both emit sites write the handoff only `if (!existsSync(join(displayCopyDir, siteId + '.json')))`, so a finished handoff is never replaced.

## Reproduction

Complete one design cycle with display copy, remove a site's home-display.json (e.g. content rewrite), rerun design-prep, dispatch the display-copy handoff. Every time.

## Expected behavior

Like the plan handoff (planGeneration counts past DONE logs, #433), a display-copy handoff whose log is DONE is replaced by one whose id counts past every DONE generation; an outstanding one keeps its id.

## Urgency

Blocks every later design cycle that needs display copy. Local fix applied and tested (below).

## Suspected cause

Agent view, confirmed by the local fix. Fix: `displayCopyId(siteId)` counts generations past `logIsDone(logDirRel + '/' + id + '.md')`; a shared `emitDisplayCopyHandoff(siteId)` replaces an existing handoff when `logIsDone(existing.outputs.log_path)`. Test added in design-prep.test.ts ("a finished display-copy handoff is replaced by one whose id counts past its DONE log"); design-satellite-homepage tests 60/60.

Files read: design-prep.ts (planGeneration, logIsDone, displayCopyHandoff, both emit sites), design-prep.test.ts attempt-identity tests.
Not inspected: whether record-design-step or the manifest need the generation too.
Related reports: Tamdoma/tamdoma-framework#433 (same log-collision class for plan/site handoffs, closed). Searched "display-copy handoff log-collision", all states, limit 10; none cover display copy.

## Source: Tamdoma/tamdoma-framework#499

# Re-running design-prep after design repairs return rewrites renderer-upgrade.json with an empty site_ids list, dropping the pending upgrade for the redesigned sites

Source: Tamdoma/tamdoma-framework#499
URL: https://github.com/Tamdoma/tamdoma-framework/issues/499

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, framework release 80a5b4187, renderer floor 1.13.0.

1. The first `design-prep.ts cvva-pbn-2026-q4` run had design repair requests for site-1, site-5, site-6, site-7 and site-8. It emitted 5 design handoffs, wrote `00-network/renderer-upgrade.json` as `{to_version: "1.13.0", site_ids: [site-1, site-5, site-6, site-7, site-8]}`, and migrated those sites' chrome.json to section-root `nav_routes`.
2. All 5 repair dispatches returned DONE. `record-design-step.ts --step repair` was recorded for each, and `check-site-design.ts` exited 0 for each.
3. Re-running `design-prep.ts` to confirm zero handoffs before closing the phase emitted 0 handoffs and rewrote `renderer-upgrade.json` as `{to_version: "1.13.0", site_ids: []}`.

All 5 build records still pin renderer 1.12.1. With the emptied file, network-build would render the nav_routes-migrated chrome on 1.12.1.

## Location

`.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, the renderer-upgrade selection (around lines 664-681). It is consumed by `dev-render-satellite` run/photo-gate as `--upgrade <network_root>/00-network/renderer-upgrade.json`.

## Reproduction

1. Have built sites that pin a renderer below `RENDERER_VERSION`, with pending design-review requests.
2. Run design-prep. renderer-upgrade.json lists the sites.
3. Dispatch and record the repairs.
4. Run design-prep again. renderer-upgrade.json now lists no sites.

Seen once. It is deterministic from the code.

## Expected behavior

Sites that were redesigned in this design cycle and still pin a renderer below the floor stay in renderer-upgrade.json until network-build consumes it.

## Urgency

Every design-repair cycle that re-runs prep before closing the phase silently loses its renderer upgrade. Workaround: restore renderer-upgrade.json by hand to the redesigned site ids before network-build.

## Suspected cause

`upgradeSiteIds` is built only from `designUnits` admitted in the current run (`designedSiteIds`), as the code comment says: "only an emitted design unit selects a site". It is then written with an unconditional `writeJson`. A rerun after the repairs are consumed admits no units, so an empty list overwrites the pending one. A contributing condition is that the skill's flow re-runs prep after dispatches return (SKILL.md step 3) and closes the phase on a zero-handoff prep.

Whose view: both.

Files read: design-prep.ts lines 655-695, dev-render-satellite SKILL.md input `renderer_upgrade_path`.

Not inspected: whether network-build or `resolveRendererVersion` has any other path that would pick 1.13.0 for these sites without the file.

Related reports:
- Tamdoma/tamdoma-framework#427 (closed). Same file, a different timing defect: the upgrade was written after content-verify.
- Tamdoma/tamdoma-framework#431 (closed). renderer-upgrade.json had to be written by hand after a re-plan, a different trigger.

Searched Tamdoma/tamdoma-framework, state all: author @me created since 2026-10-27 (limit 30), and "renderer-upgrade.json site_ids" (limit 8).

## Source: operator 2026-10-29T15:24Z

Look at the latest pooled issues, use consultant slot B and slot c which are already active in this herder pane. Make sure to use autopilot mode, chart them out. After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production.

## Agent findings

See the merged opening map at issues/chart/design-prep-reruns/slots/map-merged.md (A, B, C independent maps and rebuttals in the same folder). Chart-specific findings are recorded in this chart's forks.
