# Seed decision #809

## Question

Tamdoma/tamdoma-framework#809: Variant parity could not pass on a composed and client-reviewed site: it failed on scrollbar gutter, section order and height, runtime state classes, phone scenarios and stale footer selectors, and crashed on one failed click

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed items 1 to 7 in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#809, taken at import on 2026-11-22, not asked, decided by ivanjuras

Carried 2026-12-03 into parked-needs from its first chart; the decision section on the seed is byte-equal to this copy (checked at open, pull 2026-12-03T19:01:37Z). Taken stays taken.
