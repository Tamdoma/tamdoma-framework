# Seed decision #954: hand-convert the one legacy Lens entry

## Question

Tamdoma/tamdoma-framework#954, heading line: `## Operator decision (Rudolf Novak, 2026-12-01)`

## Findings

Check record (by the earlier A of this door session, INTAKE.md `## Agent findings`): pull started 2026-12-01T12:46:38Z (`akrogon pull`); author and every body editor `CastrumS`, `permission` `write` (`gh api repos/Tamdoma/tamdoma-framework/collaborators/CastrumS/permission --jq .permission`); no body edit at or after the pull time (`gh api graphql` issue author, lastEditedAt, userContentEdits). Fork file written 2026-12-01 by fresh A after the handover, the account check not re-run.

## Taken

## Operator decision (Rudolf Novak, 2026-12-01)

- On this project, convert the one legacy entry by hand (dispatched through design-create-mockup, since the orchestrator-write hook blocks the manifest) instead of running `resolve.md#pre-upgrade-mockup-recovery`.

seed decision from Tamdoma/tamdoma-framework#954, taken at import on 2026-12-01, not asked, decided by CastrumS
