# Brief: astro-fence-reader

## What

`verify-href-gate.js` `frontmatterPrerendered` and `composition-checks.js` `extractRenderOrder` read frontmatter through `splitFrontmatter` in `scan-helpers.js`, which accepts a closing fence at end of file and an empty block.

## Why

Seed #654. `frontmatterPrerendered` slices at the first `---` after offset 3, so a `'---'` inside a string cuts the frontmatter and Babel throws before any link is checked.

## Done-criteria

1. A page whose frontmatter holds `'---'` inside a string is read without a parser error and its links are checked by `verify-href-gate.js` (#654).
2. A page whose file ends with the closing fence right after `export const prerender = false` is read as server-rendered.
3. An empty block (`---` then `---`) and a file with no fence are both valid for every `splitFrontmatter` caller.
4. A file that opens a fence and never closes it gets the same no-match result as today, with no thrown error.
5. Composition parity (Check 16) on a page whose frontmatter holds `'---'` inside a string followed by a decoy `<Decoy />` tag sees only the body's real component order (B).
