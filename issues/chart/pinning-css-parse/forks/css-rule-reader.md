# CSS rule reader

## Question

1. How does the pinning check read rules? 1a (rec) parse with the installed postcss and use its rule, selector and declaration nodes; 1b strip comments with a regex; 1c a hand tokenizer.
2. What does unparseable CSS do? 2a (rec) a named `SITE_PACKAGE_PINNING` violation with its source; 2b crash; 2c treat as no pin.
3. Which semantics? 3a (rec) unchanged existence semantics: any matching rule with `position: sticky|fixed`, including inside conditional at-rules; 3b in-rule last declaration, keyframe and pseudo-element filters.
4. Scope? 4a (rec) `checkPackagePinning` only, live validator only.

### Carries

- Signposts (forks/signposts.md, Taken): 1a, 3a, 4a, 7a; finding: #552 stays static and adds no browser (C).
- Intake #552 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A,B,C,D) `checkPackagePinning` (site-design.ts) is the only package CSS rule reader. Its regex and comma split read comments into selectors and declarations. (D) The same flaw gives false passes: a comment before a sticky rule passes a `static` spec, and a commented-out sticky declaration passes `sticky`.
- (B,C) Installed postcss proof, 2026-11-05: clean selectors and declarations for comments, strings, `@media` and `:is(a,b)`; `CssSyntaxError` on an unclosed block.
- (B,C,D) The HTML selector matcher already throws on pseudo-elements and `0%`, and `from`/`to` match no header, so the existing per-selector catch already rejects them (local proof, 2026-11-05).
- (C) The check runs only when the spec declares pinning. (D) site-design.ts is bundled by `freeze-renderer.ts`, so the import must stay pure JS.

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. `checkPackagePinning` parses `site.css` and each chrome `<style>` block separately with postcss. It walks rules (recursing into conditional at-rules), takes each rule's selectors from postcss's own split, and reads its `position` declarations. Each selector goes to the existing `querySelectorAll` against the header resolved by `HEADER_SELECTOR_PRIORITY`, and the existing per-selector catch rejects selectors the matcher cannot read. Reason: signpost 1a (a maintained parser removes the regex class; no second rule reader exists to delete). Rejected 1b and 1c (they recreate the fragile part).
- 2a. A `CssSyntaxError` in any source becomes a `SITE_PACKAGE_PINNING` violation naming that source and the parse error position. It never counts as a pass or a crash, so it cannot prove sticky and cannot prove static. Reason: 3a (never widen what passes). B's open question is answered by the check running only when pinning is declared.
- 3a. Semantics stay existence-based: any matching rule declaring `position: sticky` or `fixed` pins. Comments and strings no longer affect selectors or declarations, so a commented-out declaration no longer counts. Rejected 3b (B,C; D conceded): no shown false result, and it duplicates the matcher's own rejection.
- 4a. Only `checkPackagePinning` changes. `checkSafety`, the font readers, `SITE_PACKAGE_RULES` text and frozen renderer bundles stay unchanged. The import stays pure JS for the bundler.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a, 2a and 4a with no new mechanism:
- 1a comments and case (D 1, C 2): postcss keeps a comment inside `rule.selector` when no whitespace borders it, and `list.comma` then splits on commas inside it. The reader therefore strips block comments from the selector text before postcss's comma split. It compares the `position` property and value lowercased, so a case-sensitive `walkDecls('position')` filter is not used as-is.
- 2a ordering (D 2, C Part 2 1, C 1): every source (`site.css` and each chrome `<style>` block) is parsed up front. If any fails, the check returns only one `SITE_PACKAGE_PINNING` parse violation per failed source, naming it and the error position, and emits no sticky or static verdict. The existing early returns (missing chrome or stylesheet, unresolved header) stay, and in them no source is parsed.
- 4a wording (B, C 3): production changes are `checkPackagePinning` and the imports it needs. Already-frozen renderer bundles stay unchanged, and future freezes bundle the new pure-JS import.
