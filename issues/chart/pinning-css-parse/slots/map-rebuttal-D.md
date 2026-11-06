# Rebuttal — Seat D (`pinning-css-parse`, #552)

No disagreement with the merged map; D drops all three Q3 extras and `postcss-selector-parser` as unnecessary parts without repo evidence:

1. **Pseudo-elements (`::before`, `::after`)**: `node-html-parser` (`css-select`) throws on pseudo-elements in `chromeRoot.querySelectorAll`, so the existing `try / catch { return false }` already rejects `.site-header::after { position: fixed }` without `postcss-selector-parser`.
2. **`@keyframes` skip**: Keyframe selectors (`from`, `to`, `0%`–`100%`) either throw in `querySelectorAll` or never match the resolved header element (`header`, `.site-header`, `.site-topbar`).
3. **Last `position` declaration in one rule**: Zero evidence in repo packages or tests of `position: sticky; position: static;` in the same rule block, and checking intra-rule override while ignoring cross-rule cascade is inconsistent with Q3's existence semantics. Simple `rule.walkDecls` matching `/^position$/i` and `/^(sticky|fixed)$/i` (with `rule.selectors`) is sufficient.
4. **Q2 endorsement**: Agree with C's refinement to `postcss.parse` `site.css` and each `chrome.html` `<style>` block separately so any `CssSyntaxError` violation names its exact source (`site.css` vs `chrome.html`).
