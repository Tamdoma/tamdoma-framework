# Seed decision #806

## Question

Tamdoma/tamdoma-framework#806: The services grid printed all 12 pests twice, as cards and as link tiles, because page data held the list as typed items and as a link-list block

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#806, taken at import on 2026-11-22, not asked, decided by ivanjuras
