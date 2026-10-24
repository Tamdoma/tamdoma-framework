# Blind notes: pin-favicon (slot C, 2026-10-21)

## Q1. What decides whether favicon.png is written on an older frozen pin?

### Pick

Commit keyed on the site's favicon record plus a "bundle links the PNG" capability, replacing `rendererVersion === RENDERER_VERSION` in `renderSiteRecorded` for both `verifyFaviconRecord` and `commitFavicon`. Capability = resolved version >= 1.7.0 (the first bundle that links `/favicon.png`). Allocation stays current-only: `planFavicons` does not change, so an old pin never gains a new mark. A recorded pin at 1.7.0+ redraws its recorded recipe and ships those exact bytes. No record or pre-1.7.0: nothing is written, as today.

Reason: the record is the site's identity (favicon-identity 2a) and the bundle's link is the demand for the file. Those two facts decide the write. Version equality with today's release decides nothing; it breaks on every release that bumps `RENDERER_VERSION`, which is #350. Cost: one shared predicate and a numeric version compare in `render-sites.ts`, the stale "older pins ship no favicon" comment corrected, one e2e (recorded site pinned below current rebuilds and passes per-site audit) and one frozen-bundle table test proving the 1.7.0 floor. Recorded old pins also gain the redraw drift halt current-version sites already have. That is intended, not new risk.

### Rejected

- Commit only when a record exists: nearly identical in normal state, since records are only created on the then-current 1.7.0+ renderer. Rejected because a stray record on a pre-1.7.0 pin would write an orphan `favicon.png` into the dist tree hash that no page links, and could halt the render on recipe drift for a file the site never ships in its HTML. The capability half states why the write happens and makes that state harmless at render (the audit still surfaces the record/link mismatch).
- Refuse the run and require `renderer_upgrade`: turns a missing file write into a whole-renderer change that can restyle the site, needs operator ledger approval, and breaks the Q16 16a and migration 3c locks. Every `RENDERER_VERSION` bump would block every recorded network until upgraded. That is the bug recast as policy.
- Audit skips older pins: ships live pages linking a missing `/favicon.png`, breaks favicon-identity 1a (audit fails on record/link mismatch), and teaches the audit to hide a renderer defect. It also forces renderer-version knowledge into the audit, which today needs none.

### Evidence

- E1 (practitioner, `.claude/skills/dev-render-satellite/renderers/`, inspected 2026-10-21): bundles 1.0.0 to 1.6.3 emit `rel="icon" type="image/svg+xml"` with the hashed logo asset. Bundles 1.7.0 to 1.9.1 emit `rel="icon" type="image/png"` with `favicon: "/favicon.png"` set unconditionally for dist output in `scripts/site-dist.ts`. Git: `40bbabf3f feat(dev-render-satellite): PNG favicon link on dist pages, renderer 1.7.0`.
- E2 (practitioner, `scripts/render-sites.ts` `renderSiteRecorded`, 2026-10-21): verify and commit both gate on `input.rendererVersion === RENDERER_VERSION` (current 1.9.1). `planFavicons` in `scripts/favicon-assign.ts` only plans current-version targets, and `commitFavicon` with no plan entry writes the PNG iff a record exists, so widening only the verify+commit gate adds no allocations.
- E3 (operator, `issues/chart/satellite-favicon-pin/INTAKE.md` from #350, 2026-10-21, marked unverified intake): site-1 pinned 1.8.4 with a record, current 1.8.7, every page links `/favicon.png`, dist lacks it, audit halts `FAVICON_RECORD_MISMATCH`. Matches E2 by code reading.
- E4 (operator, `issues/chart/satellite-network-simplify/forks/process-shape.md` Q16 16a, 2026-09-26; `satellite-favicon/forks/migration.md` Q3 3c, 2026-10-13): rebuilds use the pinned renderer unless the operator upgrades; existing sites keep their frozen renderer and are not migrated.
- E5 (operator, `issues/chart/satellite-favicon/forks/favicon-identity.md` Q1 1a and Q2 2a, 2026-10-13): live sites keep their recorded mark; audit fails on missing record or record/link mismatch.

### Pitfalls

- P1. Version floor is a magic constant that rots if a future bundle changes the href. Removed by a test that walks every `renderers/*/render.js` and asserts the PNG icon link exists exactly for versions >= 1.7.0, so a new freeze that breaks the assumption fails in the suite, not in a network build.
- P2. String comparison of versions (`"1.10.0" < "1.7.0"`). Removed by comparing numeric components, reusing any existing version compare in the skill before writing one.
- P3. Widening commit without verify: `commitFavicon` throws `FAVICON_RENDER_FAILED` when a record exists but no verified bytes were passed. Removed by using one predicate for both calls, in both the frozen and dev-source branches.
- P4. A 1.7.0+ pin with no record still links a missing PNG and only halts later at network comparison (`FAVICON_RECORD_MISSING` for every held site, `audit-core.ts` `heldSitesForComparison`). This pick does not remove that. Q2's generic check moves the failure to the per-site audit with a clearer cause.

### Question the fork does not ask

X1. For a 1.7.0+ pin with no record, should a rebuild ever allocate a mark, or is `renderer_upgrade` permanently the only route? All four Q1 options leave it broken until comparison halts. My pick keeps the upgrade route per migration 3c, but the fork should say so explicitly, since that site's HTML already promises a favicon it does not ship.

X2. Should `freeze-renderer` stamp capabilities (for example the icon href) into each version's `modules.json`, so future predicates read recorded data instead of a version floor? Not needed for this fix; worth a deliberate no.

## Q2. Should the per-site audit check every site's rel=icon href resolves in dist?

### Pick

Yes. Add a record-independent check in the per-site audit: for every dist page, each `link[rel="icon"]` with a local href must resolve to a file in dist. Zero icon links passes this check; it adds no presence rule. The record check stays unchanged and stricter.

Reason: the intake destination has two halves, and "no built page links a favicon file that is missing" is false today for any recordless site whose bundle links `/favicon.png`. `verifyFavicon` returns null without a record, so the per-site audit passes a dist with a broken icon on every page. The generic check also covers the pre-1.7.0 logo-SVG href and any future href change, with no version knowledge in the audit. Cost: one pass over dist HTML in the no-record path (record sites must not be parsed twice or change halt codes), a local-href resolver, and one new halt code (for example `FAVICON_LINK_BROKEN`), since `FAVICON_RECORD_MISMATCH` is wrong when no record exists.

### Rejected

- Stay record-only: leaves the recordless 1.7.0+ case invisible at per-site audit. In the render loop it surfaces only later as `FAVICON_RECORD_MISSING` at network comparison, which names the wrong defect, and a standalone per-site audit never surfaces it at all.
- Stronger variant, require exactly one icon link on every site: invents a presence rule the intake does not ask for. Where presence matters (held network sites) the record checks already enforce it. A missing-file rule is the whole request.

### Evidence

- E6 (practitioner, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `verifyFavicon`, 2026-10-21): `if (!existsSync(recordPath)) return null;` and the comment says pre-1.7.0 pinned sites stay unaudited on favicons. With a record it proves exactly one icon link per page equal to `png_href` and the linked bytes equal to a redraw. No other check in `audit-core.ts` resolves icon hrefs.
- E7 (practitioner, `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`, 2026-10-21): the existing 1.6.3 pin test expects `rel="icon" type="image/svg+xml"` in dist HTML and no `favicon.png`. A hardcoded `/favicon.png` audit check would fail this legitimate output; a generic resolver passes it because the bundle copies the hashed logo into dist.
- E8 (practitioner, `scripts/render-sites.ts` render loop, 2026-10-21): the per-site audit runs right after each render and the network comparison after all sites, so a per-site generic check fails at the site that is broken instead of after the whole network renders.
- E9 (model-knowledge, 2026-10-21): a missing favicon target is a plain 404 on every page view and no other audit surface (link checkers that only follow anchors) reliably covers `link` element hrefs.

### Pitfalls

- P5. Href forms: root-relative, relative, external `https:`, `data:`, query or fragment suffixes, percent-encoding. Removed by checking only local hrefs, stripping `?` and `#`, decoding, resolving root-relative against dist and relative against the page directory, and failing any resolution that escapes dist. External and `data:` hrefs stay out of scope; no renderer emits them.
- P6. Double work and changed halts for record sites, which already get the stricter check. Removed by running the generic check only on the no-record path (or before the record branch returns null), leaving recorded-site codes and messages untouched.
- P7. Hardcoding `favicon.png` in the new check repeats the Q1 mistake in the audit. Removed by resolving whatever href the page carries, proven against a 1.6.3-pinned dist fixture.

### Question the fork does not ask

X3. Should this resolution rule cover all local `link` hrefs (stylesheet, preload) and not only `rel=icon`? The defect class is "page references a dist file that is not there". Icon-only is the requested scope, but if a generic local-asset check is wanted later, it belongs in its own decision; this fix should not silently widen into it.
