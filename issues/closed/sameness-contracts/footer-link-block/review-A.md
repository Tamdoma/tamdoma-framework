# Review A: footer-link-block

Base: `09e80803763418b4852c06ad7fbd353df3fb4a66` (origin/main at refresh)
Reviewed head: `2696ba3fe5db127a8b173867603660201efe0e62`
Diff: `afe4ca9f09` (tests) + `2696ba3fe5` (implementation) — 5 files, +139/−6.

## What was checked

- `site-design.ts`: own-block scan inside `checkPackageRender`'s chrome block — host = element whose direct text-node child matches `/\{\{\{\s*client_link\s*\}\}\}/`; block = nearest non-inline ancestor (parse root counts); violation when block `rawText` minus bindings trims non-empty, or a direct non-inline element child exists. Inline set `a, span, small, strong, em, b, i` matches design verbatim. `clientLinkInlineTags` wired through `SitePackageRuleFacts` → rule text — the `SITE_PACKAGE_` literal sweep test (`site-design.ts names every SITE_PACKAGE_ rule ...`) passes, so the new literal is published.
- Regex split correct: non-global `CLIENT_LINK_BINDING` for `.test` (no `lastIndex` statefulness; a single global regex would false-negative every other call across the `childNodes.some` loop), global `CLIENT_LINK_BINDING_ALL` for `replace`.
- `isClientLinkInline` guards `tagName ?? ''` — `node-html-parser` root `HTMLElement` returns `tagName: null` at runtime despite the `string` type (verified live); `while (isClientLinkInline(block))` terminates at root which is never inline.
- Both subroutine docs resynced verbatim — `checkSubroutines` agreement green.
- Docs check: no `AREA.md` in diff. Grep for other `SITE_PACKAGE_CLIENT_LINK` documentation: only `renderers/*/render.js` (frozen bundles — see below) and `site-package-render.ts` (code). No stale doc claims.

## Evidence

- `check client-link-block: 0` — 22/22 pass (`implementation/check-client-link-block-1793663347887-65155.log`): all three label shapes red-to-green, renders-empty home case green, `<hr>` element-leg case green, own-block pass case green.
- `check client-link-instructions: 0` — 9/9 pass (`implementation/check-client-link-instructions-1793663350128-66281.log`): verbatim agreement + own-block rule-text assertion.
- `akrogon verify` on head `2696ba3f`: green.

## Findings

### Nits

- **N1 — `a` in the inline set permits nested anchors.** `<p><a href="/x">{{{client_link}}}</a></p>` passes the own-block rule but renders `<a>` inside `<a>` (the client-link payload is an anchor); browsers close the outer anchor and reparent the inner one, losing outer styling. Source: designer-authored chrome is the real input path. Deferred: `a` is in the locked design's verbatim inline list (Q1/1a), so excluding it contradicts a locked decision; nested anchors still produce a working link on most parsers. Promotion evidence: a real saved package doing this, or a design amendment removing `a`.

### Notes (not findings)

- Frozen `renderers/1.13.x/render.js` bundles vendor the old `checkPackageRender` and old `SITE_PACKAGE_RULES` — intended snapshot semantics (`RENDERER_VERSION_FROZEN`); enforcement lives in the save check which runs live code, and packages that violate are refused on next save per design Q2/2a.
- Slots inside HTML comments or attribute values aren't element text nodes, so they don't trigger the own-block scan — consistent with "where the slot is visible"; a commented slot on a footer site still fails the rendered payload rule.
- C4's `own block`/`nearest non-inline ancestor` assertion is prose-coupled (paraphrase could false-fail); acceptable since the verbatim fenced-block check is the real gate and the criterion explicitly requires the rule text to state the rule.

## Verdict: nits
