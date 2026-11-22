# Markdown Leak Walker

Shared runtime scanner for Astro-emitting skills that need to prove writer markdown syntax has been rendered before HTML ships.

## Contract

- Scan built `dist/**/*.html` files only.
- Fail closed when `dist/` is missing, is not a directory, or contains no `.html` files.
- Strip blocks before matching through `shouldStripBlock(tagName, attributes)`. The default exported predicate strips `<script>`, `<style>`, `<pre>`, and `<code>`.
- Decode named and numeric HTML entities before matching visible text or allowlisted writer-content attributes.
- Match leaked markdown syntax for bold markers, single-asterisk emphasis markers, markdown links, line-start headings, inline code spans, image syntax, and table separator rows.
- An asterisk run that is the whole content of a matched `()` or `[]` pair (`(*)`, `[*]`, `(**)`) is a literal marker, not markdown: it is blanked with equal-length spaces before the bold and italic rules match, while reported positions and snippets keep the unblanked text. Every other rule reads the unblanked text. Known limits that still report: trailing footnote pairs such as `dostava*, povrat*` and arithmetic such as `5*4*3`. Mismatched pairs (`(*]`, `[*)`) and escaped asterisks (`(\*)`) are not markers.
- Match leaked blockquote markers with `blockquote-leak`: a `>` followed by one space and an opening quote mark (`"` or `“`) in visible text or scanned writer-content attributes. Breadcrumb and comparison text (`Home > Services`, `->`, `=>`, `> 50%`) and `>` inside attributes without a following opening quote are not flagged.
- Match leaked HTML comment markers with `html-comment-leak`: ASCII openers and closers (`<!--`, `-->`) and typographic em/en-dash openers (`<!—`, `<!–`) that survive into visible text or writer-content attributes. Bare typographic closers (`—>`, `–>`) are not flagged because they collide with prose arrows. Raw `<!-- -->` comments and excluded elements are skipped whole, with boundaries as HTML tokenization sets them, so text inside them is never scanned; escaped comment text in visible text and writer-content attributes is still flagged. Every skipped span keeps its line breaks.
- Match authoring lexemes with `authoring-lexeme-leak`: whole-word matches against the fixed deny list in `_shared/constants/authoring-lexeme-denylist.json` (e.g. `citation nugget`, `placeholder`, `note to editor`, `component:`, and case-sensitive `TODO`, `FIXME`, `TBD`, `DRAFT`).
- Scan only writer-content attributes declared in `_shared/constants/writer-content-attributes.json`.
- Report diagnostics as `file:line:column reason: <pattern-name>: <snippet>`.

## Ownership

`dev-build-astro` and `dev-create-pitch` import this library through thin gate scripts. Future Astro-emitting skills should import the same walker instead of forking regexes.
