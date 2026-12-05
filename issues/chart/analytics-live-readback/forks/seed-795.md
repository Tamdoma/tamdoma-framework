# Seed decision #795

## Question

Tamdoma/tamdoma-framework#795: Analytics apply arm was agent-run curl markdown with no proof step: its googtag/gaawc shapes never compiled on a real container, and the thank-you lead trigger missed the page and fired before form_name

Heading: `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

Finding, 2026-11-22 (A, B, C; non-blocking, the decision stands): a framework run on Buffalo's container GTM-WM22RG2N with Buffalo's saved import file converges to `readback-only` and publishes nothing, because live version 10 was made by byte-identical code (`apply-gtm-api.ts` `runApply` `ours`). The Done-when's "a live apply on a real container publishes and reads back clean" therefore supports two readings for the leaf: R2, the 2026-11-20 reference publish counts and the framework copy reads back clean (A's reading under autopilot, forks/live-clause.md), and R1, the framework copy itself publishes on a real container. Named for the operator.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

- The Google API path is the default for the website analytics apply (`analytics-apply-preflight` / `analytics-apply-execute`). The operator only adds three keys to the project-root `.env`: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`. The JSON container import stays as the opt-out (declined) path.
- The phase, the skill and its subroutines prove in code that the run worked: scripts do the API calls, publish, and read the live version back. No agent-written API calls from markdown.
- The GA4 config tag moves off the legacy GA4 Configuration tag (`gaawc`), and the first live run goes to the client's real container, not a scratch container.
- Buffalo Exterminators is the first live test. Its repo, Tamdoma/buffalo-exterminators, is the reference implementation: copy or read its code instead of writing it again, so the framework does not do the same work twice.

Not in scope: the Search Console connector (`connectors/gsc-api`) still reads the keys as shell variables with curl.

Done when: the framework ships the reference code below (adapted only where framework paths differ), its tests and gates pass, and a live apply on a real container publishes and reads back clean.

seed decision from Tamdoma/tamdoma-framework#795, taken at import on 2026-11-22, not asked, decided by ivanjuras

Carried 2026-12-03 into parked-needs from its first chart; the decision section on the seed is byte-equal to this copy (checked at open, pull 2026-12-03T19:01:37Z). Taken stays taken.
