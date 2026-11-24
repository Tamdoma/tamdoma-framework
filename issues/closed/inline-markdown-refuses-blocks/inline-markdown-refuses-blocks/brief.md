# Brief: inline-markdown-refuses-blocks

## What

Add `dev-build-astro/kit/pattern-markdown-guard.ts` exporting `inlineMarkdown(input)`: it throws, naming the text, when `marked.lexer(input)` yields a block token (blockquote, list, heading, code, table, hr), else returns `marked.parseInline(input)`. `kit/pattern-package.json` pins `marked` 18.2.1 and `sanitize-html` 2.18.2. `phases/content-rendering-helpers.md` copies the guard to `src/utils/markdown-guard.ts` and its `mdInline` code block calls `inlineMarkdown`. Delete the duplicate helper block, its install line and sanitizer choice in `whole-skill-default.md` and point to `content-rendering-helpers.md`. When `src/utils/markdown.ts` exists, `verify-astro-architecture.js` fails if `src/utils/markdown-guard.ts` is not byte-equal to the kit file or `src/utils/markdown.ts` does not import `inlineMarkdown` from it (TypeScript parser via check16-reads-imports' `typescript-resolve.js`). Add a dist rule to `_shared/libraries/markdown-leak-walker/index.js` `LEAK_PATTERNS`: `>` then a space then an opening quote mark. The framework gains `marked` 18.2.1 as a devDependency.

## Why

A built page showed a raw blockquote marker (`> "…"`) in visible text: the component rendered a block quote through `mdInline`, which flattens block markdown, and the leak walker has no blockquote rule (Tamdoma/tamdoma-framework#814). `marked.parseInline` returns lists and headings unchanged too (slot B, measured). The helper is typed per site from prose, so a site edit can drop any guard.

## Done-criteria

1. `inlineMarkdown` throws naming the text for a blockquote, list or heading string and returns `marked.parseInline` output for one-line inline markdown (unit test on the kit module).
2. `verify-astro-architecture.js` fails a project whose `src/utils/markdown-guard.ts` differs from the kit file or is absent, and one whose `src/utils/markdown.ts` does not import `inlineMarkdown`; it passes the kit-shaped fixture and a project with no `src/utils/markdown.ts`.
3. The leak walker fails a dist page whose visible text holds `> "` or `> “` and passes "Home > Services", a ` > ` text segment between two `<a>` crumbs, `->`, `=>`, `> 50%` and a `>` inside an attribute.
4. `bun run test:markdown-leak-walker`, `bun run test:sb-markdown-leak` and the architecture self-test pass.
