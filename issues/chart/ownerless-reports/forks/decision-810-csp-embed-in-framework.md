# Seed decision #810: CSP embed fix canonical in the framework

## Question

Tamdoma/tamdoma-framework#810, heading line: `## Operator decision (Ivan Juras, 2026-11-22)`

## Findings

Check record (by the earlier A of this door session, INTAKE.md `## Agent findings`): pull started 2026-12-01T12:46:38Z (`akrogon pull`); author and every body editor `ivanjuras`, `permission` `admin` (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); no body edit at or after the pull time (`gh api graphql` issue author, lastEditedAt, userContentEdits). Fork file written 2026-12-01 by fresh A after the handover, the account check not re-run.

## Taken

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed the embed part in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results. The font part is not fixed.

seed decision from Tamdoma/tamdoma-framework#810, taken at import on 2026-12-01, not asked, decided by ivanjuras
