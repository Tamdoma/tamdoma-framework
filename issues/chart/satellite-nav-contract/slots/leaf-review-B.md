# Slot B: leaf review disagreements

## F4: the dormant-binding split freezes a renderer that rejects the binding

`package-nav-links` cannot satisfy done-criterion 1 within its stated ownership. Its design explicitly excludes adding `nav_links` to `PAGE_KIND_BINDINGS.chrome`, but rendering calls `validateSitePackage` before binding expansion. That validator uses `PAGE_KIND_BINDINGS.chrome` for chrome files and rejects `{{{nav_links}}}` with `SITE_PACKAGE_BINDING`; the renderer then halts `SITE_PACKAGE_INVALID`. Adding an emitter and a count check does not get past this earlier gate.

The failure also survives the dependency: the frozen bundle includes that validator and binding set. `desktop-nav-measure` adds the binding to current source but explicitly excludes a renderer output change or another frozen version. Its new-frozen-renderer browser criteria therefore still receive a bundle that rejects the input. Its save check could accept a package that its consumed renderer refuses.

Revise the binding decision and split so the renderer's binding validator admits `nav_links` before the supporting bundle is frozen. The plan cannot treat `PAGE_KIND_BINDINGS.chrome` as a save-only gate. If design activation must remain deferred, its boundary needs an explicit workable contract, or the affected work must land together.

Evidence: **better-than-training**, inspected 2026-10-29:

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:519–534`: package validation and halt precede render checks and expansion.
- `.claude/skills/_shared/libraries/site-design.ts:428–438,590–596`: the shared binding set drives chrome validation and unknown-binding rejection.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts:131–137`: freezes the render entry point into `render.js`.
- `.claude/skills/dev-render-satellite/renderers/1.13.2/render.js:15553,15615,15998,22596`: the existing frozen bundle contains its own validator, binding set and validation halt, confirming the compilation boundary.

This contradicts the draft split and blocks both leaves' frozen-renderer criteria. It is not a held design dissent. No implementation or post-change test was run.
