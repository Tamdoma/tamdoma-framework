# Merged notes: pin-favicon

Inspected at main bdf91be0b, 2026-10-21. Slots: A (door), B (codex), C (pi).

## Q1 · What decides whether favicon.png is written on an older pin

- **Record-keyed (A).** Drop `rendererVersion === RENDERER_VERSION` from both `verifyFaviconRecord` and `commitFavicon` calls in `renderSiteRecorded` (frozen and dev-source branches). A record means: redraw its recipe, check its hashes, write its bytes before `treeHash`. No record and no plan entry: nothing written, as today. Reason: the audit's `verifyFavicon` already keys on the record, so writer and checker share one rule; no version constant. A stray record on a pre-1.7.0 pin writes a PNG no page links, and the audit then halts it loudly (record present, page links the SVG logo, `FAVICON_RECORD_MISMATCH`). Cost: that state halts instead of being ignored.
- **Record plus capability floor ≥1.7.0 (B,C).** Same, plus a numeric version compare so only bundles that link `/favicon.png` get the write. Reason: states why the write happens; a stray record on an SVG bundle stays harmless at render. Cost: a version-floor constant, numeric compare, and a test walking every `renderers/*/render.js` to prove the floor (C).
- **Refuse at run start with upgrade remedy:** rejected (A,B,C). Every `RENDERER_VERSION` bump blocks every recorded network; upgrade can restyle sites; breaks Q16 16a and migration 3c.
- **Audit skips older pins:** rejected (A,B,C). Ships live pages linking a missing file; breaks favicon-identity 1a.
- **Keep exact-version equality:** rejected (A,B,C). It is #350.
- Allocation unchanged (A,B,C): `planFavicons` still plans fresh marks only for current-version targets, so no pinned site gains a new mark (migration 3c). A first leaned to planning marks for recordless ≥1.7.0 pins; dropped as migration under 3c.

Evidence (better-than-training, inspected 2026-10-21):
- Bundles 1.0.0–1.6.3 link the hashed logo SVG as icon; 1.7.0–1.9.1 set `favicon: "/favicon.png"` unconditionally in dist output and link it (A,B,C). First PNG bundle: commit `40bbabf3f` (A,C).
- `render-sites.ts` `renderSiteRecorded` gates verify and both commits on exact version (A,B,C). `commitFavicon` with no plan writes iff a record exists, so widening the gate adds no allocation (B,C).
- `verifyFavicon` returns null with no record; with one, checks one icon link per page equal to `png_href` and file bytes equal to the redraw (A,B,C).
- `test/favicon-e2e.test.ts` covers a 1.6.3 pin without assignment artifacts (B,C).
- Operator locks: Q16 16a, migration 3c, favicon-identity 1a/2a (A,B,C).

Pitfalls and what removes them:
- Verify and commit on different predicates: `commitFavicon` throws `FAVICON_RENDER_FAILED` with a record but no verified bytes. One predicate for both calls in both branches (C).
- Commit after `treeHash` makes the build record stale. Commit stays before `treeHash` (B).
- Redrawing from current tokens changes a live identity. Reuse the recorded recipe and its hashes, which `verifyFaviconRecord` already does (B).
- Recorded pins now get the redraw drift halt that current sites already have; intended (C).
- Stale comment "older pins ship no favicon" corrected (C).

## Q2 · Record-independent icon-link check in the per-site audit

- **Yes (A,B,C).** For every dist HTML page, each `link[rel="icon"]` with a local href must resolve to a file inside dist. Zero icon links passes (no new presence rule) (B,C). Record sites keep today's stricter checks, codes and messages (A,B,C). New halt code distinct from `FAVICON_RECORD_MISMATCH`, since no record exists (C).
- **Stay record-only:** rejected (A,B,C). A recordless page linking a missing `/favicon.png` passes per-site audit today and surfaces later at network comparison as `FAVICON_RECORD_MISSING`, the wrong cause, or never in a standalone audit.
- **Require exactly one icon on every site:** rejected (B,C). Invents a presence rule; breaks nothing today but is not asked.

Pitfalls and what removes them:
- Href forms: resolve root-relative against dist and relative against the page's directory, strip `?`/`#`, decode, fail an escape from dist, skip external and `data:` (B,C).
- Hardcoding `favicon.png` repeats the Q1 mistake; resolve whatever the page links, proven on a 1.6.3 SVG dist (B,C).
- Check every HTML page, not only home or 404 (B).

## Open questions

- Recordless ≥1.7.0 pin (reachable via upgrade to a non-current version or a deleted record): B would halt before dist changes with a missing-record diagnosis; A and C leave allocation unchanged and let Q2's per-site check fail it at that site, with `renderer_upgrade` the operator's route (migration 3c).
- Capability stamps in `freeze-renderer` modules.json: not needed (C).
- Generic local-asset check beyond `rel=icon`: separate decision, not this fix (C).

## Where slots differ

- Q1 capability floor: A record-only; B,C record plus ≥1.7.0 floor.
- Recordless PNG pin: B pre-render halt; A,C per-site audit via Q2.
