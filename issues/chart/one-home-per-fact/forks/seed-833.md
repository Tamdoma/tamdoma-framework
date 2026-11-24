# Seed decision #833

## Question

Tamdoma/tamdoma-framework#833: No skill can change an existing business record after an operator decision, so a removed rating and a changed review-count rule stayed in the records

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- On this site the operator edits the existing records by hand for now.

seed decision from Tamdoma/tamdoma-framework#833, taken at import on 2026-11-22, not asked, decided by ivanjuras
