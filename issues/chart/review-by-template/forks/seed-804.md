# Seed decision #804

## Question

Tamdoma/tamdoma-framework#804: All 19 build-verify gates passed, then the browser review found 347 defects on built pages, because no step checks template pages against their binding or opens them in a browser

Heading: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- Checking in a browser how the built pages look, at least one page per template, is part of the process. The defects in this walk shipped because that step did not exist.

seed decision from Tamdoma/tamdoma-framework#804, taken at import on 2026-11-22, not asked, decided by ivanjuras
