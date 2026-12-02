# Seed decision #795: analytics apply through the Google API

## Question

Tamdoma/tamdoma-framework#795, heading line: `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Check record (by the earlier A of this door session, INTAKE.md `## Agent findings`): pull started 2026-12-01T12:46:38Z (`akrogon pull`); author and every body editor `ivanjuras`, `permission` `admin` (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); no body edit at or after the pull time (`gh api graphql` issue author, lastEditedAt, userContentEdits). Fork file written 2026-12-01 by fresh A after the handover, the account check not re-run.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

- The Google API path is the default for the website analytics apply (`analytics-apply-preflight` / `analytics-apply-execute`). The operator only adds three keys to the project-root `.env`: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`. The JSON container import stays as the opt-out (declined) path.
- The phase, the skill and its subroutines prove in code that the run worked: scripts do the API calls, publish, and read the live version back. No agent-written API calls from markdown.
- The GA4 config tag moves off the legacy GA4 Configuration tag (`gaawc`), and the first live run goes to the client's real container, not a scratch container.
- Buffalo Exterminators is the first live test. Its repo, Tamdoma/buffalo-exterminators, is the reference implementation: copy or read its code instead of writing it again, so the framework does not do the same work twice.

Not in scope: the Search Console connector (`connectors/gsc-api`) still reads the keys as shell variables with curl.

Done when: the framework ships the reference code below (adapted only where framework paths differ), its tests and gates pass, and a live apply on a real container publishes and reads back clean.

seed decision from Tamdoma/tamdoma-framework#795, taken at import on 2026-12-01, not asked, decided by ivanjuras
