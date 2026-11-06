# Merged map: pinning-css-parse (#552)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (B,C,D)

- Stock: package `site.css` plus chrome `<style>` blocks, joined into one string. `checkPackagePinning` (site-design.ts) is the only rule reader (`/([^{}]+)\{([^{}]*)\}/g`, `.split(',')`, `querySelectorAll` with catch returning false); the repo-wide search found the rule regex nowhere else (C). `checkSafety` scans `url()`/`@import` across content, a different job (B,C,D).
- Loop: comments enter selectors or declarations, the gate reports a false violation, and workers edit harmless CSS; the next comment restarts it (B,C). (D) the same flaw also gives false passes: a comment before a sticky header rule passes a `static` spec, and a commented-out `position: sticky` passes `sticky`.
- (B, C) local proof 2026-11-05: installed postcss parses a comma comment before `.site-header { position: sticky }`, an `@media` block, a string holding `/*`, and `header:is(.a,.b)` into clean selectors and declarations; unclosed CSS raises `CssSyntaxError`.

## Q1 reader (agree)

- (B,C,D pick) parse with postcss (already a direct dependency, used by motion-vocabulary), `walkRules`, `walkDecls('position')`, using postcss's own selector split (`rule.selectors`), never a hand split (C pitfall). (B,D) `postcss-selector-parser` is also installed. Rejected: comment-stripping regex, hand tokenizer.

## Q2 malformed CSS (agree)

- (B,C,D) a parse error is a named `SITE_PACKAGE_PINNING` violation with its source file, never success or a crash. (C) parse the stylesheet and each chrome `<style>` separately so the violation names its source.

## Q3 semantics (mostly agree)

- (B,C,D) keep existence semantics: any matching rule with `position: sticky|fixed`, including inside `@media`/`@supports`; no cascade. Header resolution stays `HEADER_SELECTOR_PRIORITY` per `SITE_PACKAGE_RULES` (D).
- (D only) within one rule, its last `position` declaration counts; skip rules under `@keyframes`; reject selector branches that target pseudo-elements (`::before`, `::after`).
- (C, D) a commented-out sticky declaration no longer counts: a narrowing toward truth.
- (C) an unreadable selector fails sticky (safe) but passes static (unsafe): pre-existing, kept.

## Q4 scope (agree)

- (B,C,D) only `checkPackagePinning`; `checkSafety` and font readers unchanged; `SITE_PACKAGE_RULES` text unchanged; the live validator is fixed, frozen bundles untouched; the frozen prepare path still accepts packages (B). (D) site-design.ts is bundled by `freeze-renderer.ts`, so the import must stay pure JS and typecheck.

## Where slots differ

- D's last-declaration, keyframes and pseudo-element rules.
