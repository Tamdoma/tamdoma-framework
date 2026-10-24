# Intake: satellite-favicon-pin

## Scope

Destination: A satellite site pinned to an older renderer rebuilds and passes the network-build audit without FAVICON_RECORD_MISMATCH, and no built page links a favicon file that is missing. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#350
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#350

# Satellite network-build halts FAVICON_RECORD_MISMATCH (dist/favicon.png missing) for sites pinned to an older renderer after a framework update raises RENDERER_VERSION

Source: Tamdoma/tamdoma-framework#350
URL: https://github.com/Tamdoma/tamdoma-framework/issues/350

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Blueprint `satellite-network-v2`, network `metro-pain-clifton-2026-q4`, phase network-build. Two earlier network-build runs failed for unrelated reasons on a release whose `RENDERER_VERSION` was 1.8.4. They left `site-1`..`site-3` with `07-build/build-record.json` pinned to renderer 1.8.4 plus `07-build/favicon-assignment.json`.

After updating the framework to release 28ba20054 (`RENDERER_VERSION` 1.8.7), `run-sites.ts --network metro-pain-clifton-2026-q4` rendered site-1 on the frozen 1.8.4 bundle. Every page carries `<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">`, but `site-1/07-build/dist/favicon.png` was not written. The per-site audit halted:

`FAVICON_RECORD_MISMATCH: site-1: .../07-build/dist/favicon.png missing` → `NETWORK_BUILD_FAILED site=site-1`. Sites 2-10 were never rendered.

## Location

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (~lines 290-340), reached from `run-sites.ts` during network-build
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `verifyFavicon` (~lines 664-696)
- Log: `.spec/workspaces/seo/logs/development/dev-render-satellite/2026-10-21-metro-pain-clifton-2026-q4-network-build-r3.md`
- Linux, framework release 28ba20054

## Reproduction

1. Run network-build on a release with `RENDERER_VERSION` 1.8.4 so sites get a 1.8.4 `build-record.json` and a `favicon-assignment.json` (here via failed runs that halted at a later site).
2. Update the framework to a release with `RENDERER_VERSION` 1.8.7.
3. Run `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network <id>` without `--upgrade`.
4. The audit halts `FAVICON_RECORD_MISMATCH ... favicon.png missing` on the first pinned site. Seen once, deterministic by code reading.

## Expected behavior

A site rendered on an older pinned renderer that emits the icon link either gets its `favicon.png` written, or the audit does not require it.

## Urgency

It blocks network-build for every site pinned before a release that bumps `RENDERER_VERSION`, which also appears to cover deployed sites being republished. Workaround: `run-sites.ts --upgrade <file>` with `{"to_version":"1.8.7","site_ids":[...]}`, which needs operator approval of a ledger `renderer_upgrade` request.

## Suspected cause

Supported hypothesis:
- `render-sites.ts` calls `verifyFaviconRecord` and `commitFavicon` only when `input.rendererVersion === RENDERER_VERSION`, citing the comment "older pins ship no favicon". The frozen 1.8.4 bundle already emits the `rel=icon` link to `/favicon.png`.
- `audit-core.ts` `verifyFavicon` runs whenever `07-build/favicon-assignment.json` exists, regardless of the pinned renderer version. It requires exactly one icon link per page and the linked PNG on disk.
- The exact-version gate in the renderer and the version-blind audit disagree for any pin older than current that already ships the link. The assignment record is written by `favicon-assign.ts` and persists across releases.

Agent view, based on the operator's run and agent inspection.

Files read: `render-sites.ts` (lines 285-340), `audit-core.ts` (lines 657-696), the `favicon-assign.ts` record path (grep only), site-1 `dist/index.html` (icon link present) and `build-record.json` (`renderer_version` 1.8.4).

Not inspected: which renderer version first emitted the icon link, and whether older bundles than 1.8.4 also emit it. A pinned bundle that omits the link would not hit this.

Related reports:
- #326: a different `renderer_upgrade` interaction (photo gate VARIANT_ASSIGNMENT_INVALID)
- #344: favicon design quality, not this defect

None covers this. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-19` (limit 30) and "favicon pinned renderer" plus "FAVICON_RECORD_MISMATCH" (limit 10).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
