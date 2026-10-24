# Brief: body-h1-detector

## What

One small pure module exports `SATELLITE_MARKDOWN_OPTIONS` (`{ html: false, linkify: false }`, the options the satellite renderer's `createMarkdown` uses) and `findBodyH1s(markdown: string): BodyH1[]` with `type BodyH1 = { line: number; text: string }`, where `line` is the 1-based line within the markdown argument (body-relative, not a file line) (A,C). It parses with those options and returns one entry per `heading_open` token whose tag is `h1`, so ATX (`# Title`), setext (`Title` over `===`) and h1s nested in lists or blockquotes count, while `# ` lines inside code fences or indented code do not. The module reads no file at import and imports nothing outside `markdown-it`, so the frozen renderer bundle and `assemble-page.ts` can both import it.

The renderer halt (renderer-page-structure) and the assembly finding (writer-page-headings) consume this function; they are not part of this leaf.

## Why

Tamdoma/tamdoma-framework#343: 65 of 85 satellite pages showed two h1s because writers started bodies with `# <Title>` while the renderer already prints the planned title as the hero h1. The fix refuses a body h1 at two gates, and both must judge "is there an h1" the same way the renderer renders it. A regex would miss setext and nested h1s and fire inside code fences.

## Done-criteria

1. `findBodyH1s` returns exactly the h1s markdown-it renders for: an ATX `# ` line, a setext `===` heading, an h1 inside a list item and inside a blockquote, each with its 1-based line within the markdown argument and its text; and returns nothing for a `# ` line inside a fenced block, inside indented code, for `## ` and deeper headings, and for a body with no headings. Shown by the module's own tests.
2. Importing the module performs no file read and its only import is `markdown-it`, shown by its own test reading the module's import list.
