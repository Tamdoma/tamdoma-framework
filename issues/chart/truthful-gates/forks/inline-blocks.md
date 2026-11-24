# Block markdown flattened inline (#814)

## Question

Where does the rule live that stops a blockquote marker reaching visible page text?

### Carries

Seed decision #814 (forks/seed-814.md).

## Findings

- `LEAK_PATTERNS` has no blockquote rule; text is entity-decoded before matching (A, B, C).
- Buffalo's defect went through `mdInline` (Buffalo dev-build-astro log 2026-11-22-04f5c5ef, line 28) (B).
- `marked.parseInline` returns blockquote, list and heading markdown unchanged; `marked.lexer` types them `blockquote`, `list`, `heading` (B, measured with the site's marked). "Home > Services" lexes as a paragraph.
- Line-start `> ` and `>` plus opening quote match 0 text segments on Buffalo's 134 built pages (B, measured), so the dist net is cheap.
- mdInline is typed per site from the code block in `phases/content-rendering-helpers.md` "Required: Add `mdInline()`".
- Charting proofs: `bun run test:markdown-leak-walker` 22 pass 0 fail and `bun run test:sb-markdown-leak` "[PASS]" on main 9c9a9f63d7, 2026-11-22. Limits: existing walker behavior only.

## Taken

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X2 to X5, final-shape-C.md line 4).

1. A kit module `dev-build-astro/kit/pattern-markdown-guard.ts` exports `inlineMarkdown(input)`: it throws at build, naming the text, when `marked.lexer(input)` yields a block token (blockquote, list, heading, code, table, hr), else returns `marked.parseInline(input)`. Sites keep editing their own `src/utils/markdown.ts`; their `mdInline` calls `inlineMarkdown` in place of `marked.parseInline`.
2. `content-rendering-helpers.md` copies the module to `src/utils/markdown-guard.ts` at the step that already installs `marked` and `sanitize-html`, and its code block calls it. The duplicate helper block and sanitizer choice in `whole-skill-default.md` "Required: Create `src/utils/markdown.ts`" are deleted and point to `content-rendering-helpers.md`.
3. `verify-astro-architecture.js` fails when `src/utils/markdown-guard.ts` is not byte-equal to the kit module (the existing `helperTemplate` comparison used for `pattern-site-url.cjs`), or when `src/utils/markdown.ts` does not import `inlineMarkdown` from it (TypeScript parser, as in check16.md).
4. Dist net in `LEAK_PATTERNS`: only `>` then a space then an opening quote mark, with negatives "Home > Services", a linked crumb segment ` > ` between `<a>` tags, "->", "=>", "> 50%" and attributes. No line-start `> ` rule: it fails linked breadcrumbs (B X5).

Reason: the inline helper is the step that owns the rule and catches every block token, lists included, not only quotes (B, C); the byte-equal and import checks stop a site edit from dropping the throw, which no dist rule can catch for lists (B X3); the quote-mark net covers plain `{text}` rendering and pitch builds (C). Buffalo: 0 one-line data strings lex as a block token, 0 dist segments match the net (B, measured). Rejected: (a) alone, catches one quoted token only; (b) alone, misses plain text; one whole kit `markdown.ts` (sites carry their own exports in that file, B X2).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- `kit/pattern-package.json` pins `marked` 18.2.1 and `sanitize-html` 2.18.2 (Buffalo's versions); the install line inside the deleted `whole-skill-default.md` block goes with it (B I1). The framework gains `marked` 18.2.1 as a devDependency so the kit module is tested directly; done-criterion 1 is stated on the kit module (B I3, C).
- The architecture check runs only when `src/utils/markdown.ts` exists; fixtures without it pass unchanged. An existing site rebuilt under the new framework fails once, naming the copy and the import (B I2, C).
- No committed Buffalo dist copy: the 0-match measurement stays in the fork, the walker test uses negative and positive fixtures only (B I4).
- The import check uses check16-reads-imports' `typescript-resolve.js`; this leaf is blocked by check16-reads-imports (B I5, C).
