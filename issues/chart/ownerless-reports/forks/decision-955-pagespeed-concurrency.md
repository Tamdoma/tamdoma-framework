# Seed decision #955: PageSpeed speed changes integrated now

## Question

Tamdoma/tamdoma-framework#955, heading line: `## Operator decision (Ivan Juras, 2026-12-01)`

## Findings

Check record (by the earlier A of this door session, INTAKE.md `## Agent findings`): pull started 2026-12-01T12:46:38Z (`akrogon pull`); author and every body editor `ivanjuras`, `permission` `admin` (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); no body edit at or after the pull time (`gh api graphql` issue author, lastEditedAt, userContentEdits). Fork file written 2026-12-01 by fresh A after the handover, the account check not re-run.

## Taken

## Operator decision (Ivan Juras, 2026-12-01)

1. File one report that holds every finding and proposal from the speed review.
2. Integrate now only the changes that cut time immediately. Integrated in consumer commit `be742d9ba` and ported uncommitted to the framework working tree (`integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md`, `integrations/tests/pagespeed.test.ts`):
   - The PSI lab pass runs six URLs at a time. A URL's mobile and desktop calls stay in turn, never at the same time.
   - The CrUX field pass runs alongside the lab pass instead of after it.

Not in scope: the other proposals below. They are background for a later decision.

seed decision from Tamdoma/tamdoma-framework#955, taken at import on 2026-12-01, not asked, decided by ivanjuras
