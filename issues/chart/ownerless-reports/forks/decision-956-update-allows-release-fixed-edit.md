# Seed decision #956: framework:update allows a local edit the release fixed differently

## Question

Tamdoma/tamdoma-framework#956, heading line: `## Operator decision (Ivan Juras, 2026-12-01)`

## Findings

Check record (by the earlier A of this door session, INTAKE.md `## Agent findings`): pull started 2026-12-01T12:46:38Z (`akrogon pull`); author and every body editor `ivanjuras`, `permission` `admin` (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); no body edit at or after the pull time (`gh api graphql` issue author, lastEditedAt, userContentEdits). Fork file written 2026-12-01 by fresh A after the handover, the account check not re-run.

## Taken

## Operator decision (Ivan Juras, 2026-12-01)

- `framework:update` has to allow for a local edit that the release already fixed in a different way. A local edit like that must not stop the update.

seed decision from Tamdoma/tamdoma-framework#956, taken at import on 2026-12-01, not asked, decided by ivanjuras
