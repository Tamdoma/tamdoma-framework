# Markdown Leak Walker

Shared runtime scanner for Astro-emitting skills that need to prove writer markdown syntax has been rendered before HTML ships.

## Contract

- Scan built `dist/**/*.html` files only.
- Fail closed when `dist/` is missing, is not a directory, or contains no `.html` files.
- Strip blocks before matching through `shouldStripBlock(tagName, attributes)`. The default exported predicate strips `<script>`, `<style>`, `<pre>`, and `<code>`.
- Decode named and numeric HTML entities before matching visible text or allowlisted writer-content attributes.
- Match leaked markdown syntax for bold markers, single-asterisk emphasis markers, markdown links, line-start headings, inline code spans, image syntax, and table separator rows.
- Scan only writer-content attributes declared in `_shared/constants/writer-content-attributes.json`.
- Report diagnostics as `file:line:column reason: <pattern-name>: <snippet>`.

## Ownership

`dev-build-astro` and `dev-create-pitch` import this library through thin gate scripts. Future Astro-emitting skills should import the same walker instead of forking regexes.
