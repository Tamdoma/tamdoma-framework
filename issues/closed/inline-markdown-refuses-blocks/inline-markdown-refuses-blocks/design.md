# Design: inline-markdown-refuses-blocks

## Binding decisions, verbatim

### Seed decision #814 (issues/chart/truthful-gates/forks/seed-814.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#814, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Block markdown flattened inline (#814) (issues/chart/truthful-gates/forks/inline-blocks.md)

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

### Check 16 import reading (#813) (issues/chart/truthful-gates/forks/check16.md)

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X1, final-shape-C.md line 3): parse the frontmatter (existing `splitFrontmatter`) with the TypeScript parser; any import declaration whose specifier is the component file counts. typescript is resolved with `require.resolve('typescript', { paths: [__dirname, projectPath] })`, the framework's copy first so fixtures and sites parse with the same version; `pageImports` gains a `projectPath` parameter passed from its callers in `composition-checks.js`. A given composition maps path that does not exist fails instead of "skipped" (B). Reason: one right answer from the language grammar; no regex arms. Rejected: wider regex (keeps missing forms).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Local names (B K1): a default import and `{ default as X }` give local `X`; `import * as X` gives local `X.default`; `import type` declarations and type-only specifiers never count.
- Check 17 (`checkOverflowCompliance`) has the same silent skip on a given maps path that does not exist and fails the same way (C).
- The TypeScript resolve order lives in one helper, `dev-build-astro/scripts/lib/architecture/typescript-resolve.js`, which inline-markdown-refuses-blocks imports (B I5, C).

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Whether a string lexes as a block token, whether a file is byte-equal and whether a quote-mark pattern appears have one right answer each. Proven by fixtures; the content-rendering prose change alters a builder input but no done-criterion depends on model behavior, so nothing is re-recorded and no paid call is made.

## Leaf architecture

Owned:
- `dev-build-astro/kit/pattern-markdown-guard.ts` (new)
- `phases/content-rendering-helpers.md` (copy step and code block), `whole-skill-default.md` (the deleted helper block)
- `verify-astro-architecture.js` (the byte-equal and import checks, using the existing `helperTemplate` comparison)
- `kit/pattern-package.json` (two pins), root `package.json` (`marked` devDependency)
- `markdown-leak-walker/index.js` `LEAK_PATTERNS` and fixtures

Interfaces:
- The import check parses `src/utils/markdown.ts` with the TypeScript parser, resolved by check16-reads-imports' `typescript-resolve.js`.
- `dev-create-pitch/scripts/verify-markdown-leak.js` shares the walker and gains the dist rule with no change of its own.

Changed state and consumers:
- New sites carry `src/utils/markdown-guard.ts`. Existing sites are not migrated (signpost 6a); one rebuilt under the new framework fails once, naming the copy and the import.

Exclusions:
- no line-start `> ` rule (fails linked crumbs)
- `md()` block rendering unchanged

Open for the plan:
- none
