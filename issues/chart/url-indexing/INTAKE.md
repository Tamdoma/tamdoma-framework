# Intake: url-indexing

## Scope

A finished satellite network leaves one list of its indexable URLs (#1052). The two Monkey Indexer reports main already fixed (#1012, #1014) close here. #1013 and #1053 moved to issues/chart/prime-indexer on 2026-12-10 (A's split of handed intake: they wait on N1 and N2, the list does not).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1012
- GitHub: Tamdoma/tamdoma-framework#1014
- GitHub: Tamdoma/tamdoma-framework#1052
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1012

# dev-index-urls health preflight requests /api/v1/ with a trailing slash, which Monkey Indexer now redirect-loops, so every indexing run halts before submitting

Source: Tamdoma/tamdoma-framework#1012
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1012

Origin repo: Tamdoma/stopsol

Unverified intake.

## Observation

On 2026-12-03 the `url-indexing` phase of `website/local-business-website` (Stopsol, 31 sitemap URLs) could not submit anything. Retry r1 halted `HEALTH_PREFLIGHT_FAILED` on a Cloudflare 504 from monkeyindexer.com (transient). Retry r2 crashed during the health preflight with an uncaught `TypeError: TooManyRedirects` from `fetch` at `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:212`.

Plain curl, no auth, honest UA, around 22:39Z:

- `GET https://monkeyindexer.com/api/v1/` → `301` to `https://monkeyindexer.com/public/api/v1`
- `GET https://monkeyindexer.com/public/api/v1` → `301` to itself (self-loop)
- `GET https://monkeyindexer.com/api/v1` (no trailing slash) → `200` `{"success":true,"message":"MonkeyIndexer API v1.0 is running","data":{"version":"1.0","status":"operational"}}`
- `GET /api/v1/me` and `GET /api/v1/submissions` without auth → `401`, no redirect

With the health path changed locally from `"/"` to `""` (so the request goes to `/api/v1`), the health preflight passed. After a second local fix for a separate `/me` parse failure (reported separately), run r4 accepted 31/31 URLs with 31 tracking ids.

## Location

`dev-index-urls`, route `index-from-sitemap` (also Direct Mode, since both paths call the same health preflight). `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:84` (`baseUrl = "https://monkeyindexer.com/api/v1"`) and `:243` (`health()` requests path `"/"`).

## Reproduction

Run any `dev-index-urls` dispatch, or call `createMonkeyIndexerRestClient().health()`. With the current provider behavior the request goes to `/api/v1/` and fails every time. Logs: `.spec/workspaces/website/logs/development/dev-index-urls/2026-12-03-stopsol-url-indexing-r2.md` (crash) and `-r4.md` (success after the local fix).

## Expected behavior

The health preflight reaches the provider's API root and the run continues to `/me` and `/submit`.

## Urgency

High. Every `dev-index-urls` run in every project halts at preflight with 0 URLs submitted, so the last phase of the website blueprints cannot finish. Workaround: change the health path to `""` locally. That edit then shows up as a local framework edit at the next update. The test `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts:206` pins `pathname === "/api/v1/"` for the health-failure case and has to move to `"/api/v1"` with it. With both changes, 23/23 runner tests pass.

## Suspected cause

Supported hypothesis (agent): Monkey Indexer changed how it routes the API root with a trailing slash. The runner builds every URL as `${baseUrl}${path}`, and health is the only call whose path is `"/"`, so it is the only call that hits the looping URL. A contributing condition is that the runner has no handling for fetch-level failures, so the loop surfaces as a crash rather than a halt (reported separately).

Files read: `monkey-indexer-rest.ts` (lines 58-70, 172-250), `run-index-urls.ts` (lines 150-224), `test/index-urls-runner.test.ts:206`, `test/_helpers/mi-rest-mock.ts:70-80`. The mock already maps both `/api/v1` and `/api/v1/` to the health route.

Not inspected: Monkey Indexer API docs or changelog, to confirm whether the trailing-slash route is meant to exist. If the provider fixes its redirect, the slash form would work again, but the no-slash form works in both cases.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: my reports from the last two days, plus "monkey indexer" and "dev-index-urls" (limit 10).

## Source: Tamdoma/tamdoma-framework#1014

# dev-index-urls /me parser rejects data.token.expires_at: null (non-expiring token) and halts SERVER_ERROR on a valid 200 response

Source: Tamdoma/tamdoma-framework#1014
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1014

Origin repo: Tamdoma/stopsol

Unverified intake.

## Observation

Stopsol `url-indexing` retry r3 (2026-12-03), after the health-path fix from Tamdoma/tamdoma-framework#1012: `GET /api/v1/me` returned HTTP 200 with `data.credits.available: 397` and `data.token.expires_at: null`. The runner halted `SERVER_ERROR` with 0 URLs submitted. It also reported `credits_remaining: 0`, because it halted before reading the balance. After a local change that treats a null expiry as no token expiry, retry r4 passed `/me` and accepted 31/31 URLs, leaving 366 credits.

## Location

`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:63-65` (the type declares `token?: { expires_at: string }`) and `:184` (`parseMe` calls `requireString(token.expires_at, ...)`). The consumer is `.claude/skills/dev-index-urls/scripts/run-index-urls.ts:135-140` (`warnForExpiringToken`) and `:176`.

## Reproduction

Run `dev-index-urls` with a Monkey Indexer API key that has no expiry. Every run fails at the `/me` check. Logs: `.spec/workspaces/website/logs/development/dev-index-urls/2026-12-03-stopsol-url-indexing-r3.md` (halt) and `-r4.md` (success after the local change).

## Expected behavior

A null `expires_at` is accepted as "no expiry". The expiry warning is skipped, and the run continues to the credit check and submit.

## Urgency

High for any account whose key doesn't expire: indexing can't run at all. Workaround applied locally in Stopsol: in `parseMe`, the spread condition became `token === undefined || token.expires_at === null ? {} : { token: ... }`. That reuses the existing "no token" path, which `warnForExpiringToken` already skips. 23/23 runner tests pass, but no test covers a null expiry. The fixtures (`test/_helpers/mi-rest-mock.ts:79`, `test/index-urls-runner.test.ts:85,219,236`) all use `"2099-01-01T00:00:00.000Z"`.

## Suspected cause

Supported hypothesis (agent): the `/me` parser was written against responses where the token always has an ISO expiry string, so a valid null value is treated as a malformed response. The `/me` body shows no other schema drift. It is not known whether Monkey Indexer started sending null recently or whether keys without expiry are new.

Files read: `monkey-indexer-rest.ts` (lines 58-70, 172-195), `run-index-urls.ts` (lines 135-140, 150-224), the test fixtures listed above.

Not inspected: Monkey Indexer API docs on token fields.

Related reports: Tamdoma/tamdoma-framework#1012 (same runner, health path; this failure showed up only once that was fixed). Tamdoma/tamdoma-framework#1013 (same runner, fetch errors escape). Searched Tamdoma/tamdoma-framework, all states: my reports from the last two days, plus "monkey indexer" and "dev-index-urls" (limit 10).

## Source: Tamdoma/tamdoma-framework#1052

# Feature request: satellite-network-v2 writes no indexable-URL list at completion, so the operator builds one by hand from each site's sitemap

Source: Tamdoma/tamdoma-framework#1052
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1052

Origin repo: MDConsultingNY/michigan-foot-ankle-center

Unverified intake.

## Operator decision (Rudolf Novak, 2026-12-09)

Every time a satellite network finishes (network-deploy completes), the framework writes one CSV file listing every indexable URL of the network, one URL per line, so the operator can submit it to an indexing service.

## Observation

A satellite-network-v2 run (network `michigan-foot-ankle-southfield-mi-2026-12`, 10 sites) reached `phase: completed` after network-deploy. The operator then needed the network's indexable URLs to submit for indexing. The run produced no such list. The list was built by hand from each site's `07-build/dist/sitemap.xml`: 222 URLs, all answering 200 on their live `https://<domain>/` hosts. The `noindex` pages (`404.html`, `contact/thank-you/`) are not in the sitemaps.

## Location

satellite-network-v2, phase `network-deploy` (`dev-cf-pages-deploy`, route `per-network`). The network's outputs land under `seo/satellite-network/<network_id>/` (`09-network/deploy-index.json`, `STATUS.html`). None of them is a flat URL list.

## Reproduction

Run satellite-network-v2 to `phase: completed`, then look under `seo/satellite-network/<network_id>/` for a list of the network's indexable URLs. There is none. Happens on every network.

## Expected behavior

Not provided beyond the operator decision.

## Urgency

Every finished network needs its URLs submitted for indexing, and today each list is built by hand. Workaround: concatenate the `<loc>` entries of every `site-N/07-build/dist/sitemap.xml`.

## Suspected cause

Agent view: no phase owns this output. `dev-index-urls` (Monkey Indexer, `.claude/skills/dev-index-urls/SKILL.md`) can read a sitemap per domain, but it is not a phase of satellite-network-v2 and writes no file for the operator.
Files read: `.spec/schema.md` (phase list), `.claude/skills/dev-index-urls/SKILL.md`, `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/edge-check.md`. Installed consumer copies, not the framework source.
Not inspected: the framework source repository.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, limit 5 each: "indexable URLs", "index urls csv", "sitemap csv indexing", "indexing", "submit urls indexer", "url list deploy complete", "network complete export", "blueprint complete deliverable", "dev-index-urls". The dev-index-urls hits (#1012, #1013, #1014) cover Monkey Indexer submission bugs, not a URL list output.

## Agent findings

Read by A on main, 2026-12-10:

- #1012 and #1014 were fixed by 538f99ce31 (2026-12-02): `health()` uses an empty path and a null token expiry is accepted. Both close at the handoff review.
