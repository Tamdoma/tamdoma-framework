# Brief: template-faq-headings

## What
Template-family extraction sets an FAQ entry's `heading` from its section heading, and splits a list item of the form `**Lead-in.** body` into the bold lead-in as title and the rest as description before trying the colon or dash split.

## Why
`extract-template-family.ts` builds `faq` entries without `heading`, although the shape contract lists it, so every FAQ renders without a title. `splitTitleDescription` strips `**` before splitting on `:` or a dash, so a `**Lead-in.** body` item puts the whole text in `title` and leaves `description` empty (#252).

## Done-criteria
1. An extracted FAQ entry carries the section's heading text in `heading`.
2. A list item `**Lead-in.** body text` extracts the lead-in as `title` and `body text` as `description`.
3. A list item `Title: description` without a bold lead-in still splits on the colon, and an item with neither keeps its whole text in `title` as today.
4. No writer text is lost: the lead-in and the body each appear in the extracted entry exactly once.
5. Running the extraction script on the composition spine's recorded writer copy and composition keeps every unaffected section's content, and its output still passes the downstream consumer check (A,B).
