# Seed decision #808

## Question

Tamdoma/tamdoma-framework#808: write-review-copy's structure check passed a review that changed H1 cells in meta-mapping.md, a file outside its folder, and one that emptied a section to its heading

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#808, taken at import on 2026-11-22, not asked, decided by ivanjuras
