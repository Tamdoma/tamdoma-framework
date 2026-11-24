# Seed decision #815

## Question

Tamdoma/tamdoma-framework#815: Render coverage reported 6 missing paragraphs on the home page that were in the built HTML, because the matcher keeps inline HTML tags in the data text

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#815, taken at import on 2026-11-22, not asked, decided by ivanjuras
