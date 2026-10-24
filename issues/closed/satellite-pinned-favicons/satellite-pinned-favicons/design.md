# Design: satellite-pinned-favicons

## Binding decisions, verbatim

Shared opening map, settled (A,B), `issues/chart/satellite-version-pins/INTAKE.md` section "Agent findings":
- "#370: every frozen bundle from 1.7.0 onward emits `/favicon.png`, and 1.0.0-1.6.3 do not. The comment at `photo-gate.ts:510-511` is wrong. One `FAVICON_MIN_VERSION` predicate shared by `favicon-assign.ts:168-170`, `:226` and `photo-gate.ts:510-517` replaces the `=== currentVersion` checks."
- Reason: the bundle a site is pinned to decides whether its pages link the icon, so eligibility follows that version. Foreclosed: pinning such networks to the newest renderer (the reported workaround) and refusing the pin.
- Verified 2026-10-23: `grep -l favicon.png .claude/skills/dev-render-satellite/renderers/*/render.js` matches 1.7.0 through 1.10.2 and no version below 1.7.0.

Fork `issues/chart/satellite-version-pins/forks/split.md` Taken: four standalone issues, `blocked-by: []`. This leaf owns #370 only.

Excluded binding decisions: the failed `network-build` phase_log entry around `planFavicons` halts in `render-sites.ts` belongs to `satellite-upgrade-recovery`; this leaf changes favicon eligibility only and keeps `planFavicons` raising `RenderNetworkHalt` as today.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test, so every criterion is proven by the skill's own `bun:test` tests on hand-built network fixtures in temporary roots. Each bug criterion shows its test red on the base and green after. No machinery is built or extended. Tests read the frozen renderer tables and real source functions; none keeps a hand-copied list of another file's entries. Consequential negative cases are the done-criteria below, not cases added later.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` `planFavicons` (target set and reassign check), `photo-gate.ts` (the favicon branch of the per-site prepare loop and its comment), and the `planFavicons` call sites in `render-sites.ts` `renderSites` and `photo-gate.ts` only as far as an argument changes. Tests in `.claude/skills/dev-render-satellite/test/` (`favicon-e2e.test.ts`, `photo-gate.test.ts`, `favicon-marks.test.ts` as fits).

- The version comparison: `photo-gate.ts` already has a local `versionLt` used with `PHOTO_MIN_VERSION`. Open for the plan: share that one comparator (move it to an exported home both files import) rather than writing a second.
- `planFavicons`'s `currentVersion` input may become unused; remove it if so.
- State change: pinned sites now get `07-build/favicon-assignment.json` and a committed PNG. Consumers: `render-sites.ts` `renderSiteRecorded` (`verifyFaviconRecord`, `commitFavicon`; it already rebuilds a recorded mark on any pinned renderer) (A,B) and the favicon audit. Open for the plan: confirm `verifyFaviconRecord` and `commitFavicon` do not assume the current renderer.

Exclusions: renderer bundles, `variant-assignment.ts`, the audit check itself.
