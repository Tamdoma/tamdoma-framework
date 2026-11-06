# Design: pinning-postcss-reader

## Binding decisions, verbatim

From issues/chart/pinning-css-parse/forks/css-rule-reader.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. `checkPackagePinning` parses `site.css` and each chrome `<style>` block separately with postcss. It walks rules (recursing into conditional at-rules), takes each rule's selectors from postcss's own split, and reads its `position` declarations. Each selector goes to the existing `querySelectorAll` against the header resolved by `HEADER_SELECTOR_PRIORITY`, and the existing per-selector catch rejects selectors the matcher cannot read. Reason: signpost 1a (a maintained parser removes the regex class; no second rule reader exists to delete). Rejected 1b and 1c (they recreate the fragile part).
- 2a. A `CssSyntaxError` in any source becomes a `SITE_PACKAGE_PINNING` violation naming that source and the parse error position. It never counts as a pass or a crash, so it cannot prove sticky and cannot prove static. Reason: 3a (never widen what passes). B's open question is answered by the check running only when pinning is declared.
- 3a. Semantics stay existence-based: any matching rule declaring `position: sticky` or `fixed` pins. Comments and strings no longer affect selectors or declarations, so a commented-out declaration no longer counts. Rejected 3b (B,C; D conceded): no shown false result, and it duplicates the matcher's own rejection.
- 4a. Only `checkPackagePinning` changes. `checkSafety`, the font readers, `SITE_PACKAGE_RULES` text and frozen renderer bundles stay unchanged. The import stays pure JS for the bundler.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a, 2a and 4a with no new mechanism:
- 1a comments and case (D 1, C 2): postcss keeps a comment inside `rule.selector` when no whitespace borders it, and `list.comma` then splits on commas inside it. The reader therefore strips block comments from the selector text before postcss's comma split. It compares the `position` property and value lowercased, so a case-sensitive `walkDecls('position')` filter is not used as-is.
- 2a ordering (D 2, C Part 2 1, C 1): every source (`site.css` and each chrome `<style>` block) is parsed up front. If any fails, the check returns only one `SITE_PACKAGE_PINNING` parse violation per failed source, naming it and the error position, and emits no sticky or static verdict. The existing early returns (missing chrome or stylesheet, unresolved header) stay, and in them no source is parsed.
- 4a wording (B, C 3): production changes are `checkPackagePinning` and the imports it needs. Already-frozen renderer bundles stay unchanged, and future freezes bundle the new pure-JS import.

Signposts carried (issues/chart/pinning-css-parse/forks/signposts.md, Taken): 1a remove the fragile reader; 3a never widen what passes; 4a framework code and fixtures only, frozen bundles untouched; 7a existing packages pass on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the bug is shown failing on the base first; proofs run the real `checkPackagePinning` and `check-site-design.ts` on framework fixtures; no external operation.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/site-design.ts` (`checkPackagePinning` and the imports it needs);
- the existing site-design and check-site-design pinning tests where proof cases land, chosen by the plan.

Consumers of the changed state: `check-site-design.ts` (calls the check when pinning is declared); `freeze-renderer.ts` bundling of site-design.ts for future versions (pure JS import); every importer of site-design.ts.

Exclusions: `checkSafety`, font readers, `SITE_PACKAGE_RULES` text, `page-measure.mjs`, frozen renderer bundles, client networks.
