# Seed decision #797

## Question

Tamdoma/tamdoma-framework#797: geo_area pages take their parent page's wireframe stem, so town pages reuse the homepage or office template and render pointer copy as empty card grids and header-only tables

Heading: `## Operator decision (Ivan Juras, 2026-11-21)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-21)

- This is systemic.
- Geo pages need their own template, similar to a location page or a location-service page.

Not in scope: rebuilding Buffalo Exterminators. The fix is for future projects.

seed decision from Tamdoma/tamdoma-framework#797, taken at import on 2026-11-22, not asked, decided by ivanjuras
