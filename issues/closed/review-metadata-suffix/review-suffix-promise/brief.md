# Brief: review-suffix-promise

## What

The website lane of the copy review, `.claude/skills/write-review-copy/subroutines/lanes/website.md`, lists in Process step 3 what a review keeps byte-identical. Its third item becomes "the single `<!-- METADATA -->` delimiter". The words "and everything the brief places after it" go. The frontmatter, section-marker and approved-span items stay as they are.

The check that runs after a review, `.claude/skills/write-review-copy/scripts/check-review-edit.ts`, accepts and refuses what it does today. The case this report asked about is stated as a result where the check's cases live: a website review edit that changes only an ordinary writer note after the delimiter is clean, and a page without its delimiter line is refused. Approved text stays protected wherever it sits, below the delimiter included.

No other instruction file changes. No recording is made or edited. No model session runs in this leaf.

## Why

Report #597: the lane says the text after the delimiter stays byte-identical, and the check only counts the delimiter line, so a changed value there passes. The text after the delimiter is the writer's `## Handoff Notes`. No later step reads it: every reader cuts the page at the delimiter. Nobody decided to freeze it. The leaf that built the review protected the frontmatter, the section markers and the delimiter. In six recorded reviews the freeze was obeyed on all 28 pages, and three times it left a note saying something the review had just made false, for example a note that says "a case of 12 pouches" under a body corrected to 24.

A comparison would add a refusal for text nothing reads and would block a reviewer who corrects such a note. Removing the promise makes the instruction and the check say the same thing with one changed line.

## Done-criteria

1. The context the real context builder produces for the website route of `write-review-copy`, and for the default route, which delivers the same lane, tells the reviewer to keep byte-identical the frontmatter block, every section marker in order, the single METADATA delimiter and every approved span, and no longer tells it to keep the text after the delimiter. The lane text in that context equals the lane's source file, and the rest of each context is the same as before this leaf.
2. The contexts the builder produces for the landing, pitch and satellite routes of `write-review-copy` are the same as before this leaf, byte for byte.
3. A website review edit that changes only an ordinary writer-note value after the delimiter, outside every approved span and with the frontmatter, the section markers and the delimiter line as recorded, passes `check-review-edit.ts check` with exit 0 and no finding line. A website page whose delimiter line is removed is refused with a `metadata_delimiter` finding.
