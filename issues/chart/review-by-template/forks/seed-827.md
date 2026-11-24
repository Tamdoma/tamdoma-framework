# Seed decision #827

## Question

Tamdoma/tamdoma-framework#827: Site capture reused 0 of 134 routes in every repair round, because one shared CSS change voids every route's reuse key, so each round re-opened up to 1,381 images

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#827, taken at import on 2026-11-22, not asked, decided by ivanjuras
