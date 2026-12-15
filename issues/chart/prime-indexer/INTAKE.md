# Intake: prime-indexer

## Scope

The satellite-network and website blueprints submit finished URLs to Prime Indexer (#1053). Split from issues/chart/url-indexing on 2026-12-10 by A. #1013 (the Monkey Indexer runner crash) comes along because replacing that runner would end it.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1013
- GitHub: Tamdoma/tamdoma-framework#1053
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1013

# dev-index-urls runner exits 1 with empty stdout when fetch itself throws (e.g. TooManyRedirects), instead of printing its one-line halted JSON result

Source: Tamdoma/tamdoma-framework#1013
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1013

Origin repo: Tamdoma/stopsol

Unverified intake.

## Observation

Stopsol `url-indexing` retry r2 (2026-12-03): the runner exited with code 1 and printed nothing to stdout. Stderr showed an uncaught `TypeError: TooManyRedirects` thrown by `fetch` at `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:212`, during the health preflight. The skill's fork had no JSON result to parse and halted `RUNNER_NO_JSON`. So the halt reported "the runner produced nothing", not the actual cause (a redirect loop at the provider, filed as Tamdoma/tamdoma-framework#1012). Because the runner printed nothing, the skill's report also had no credits, rate limit or url state.

## Location

`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:200-236` (the `request()` loop) and `.claude/skills/dev-index-urls/scripts/run-index-urls.ts:162-169`, `:171-183`, `:185-207` (the health, `/me` and submit try/catch blocks), plus `main()` at `:217-221`.

## Reproduction

Any fetch-level failure during a runner call: a redirect loop (seen), DNS failure, connection reset or TLS error (not observed, inferred from the code path). Log: `.spec/workspaces/website/logs/development/dev-index-urls/2026-12-03-stopsol-url-indexing-r2.md`.

## Expected behavior

The runner prints one JSON line with `status: "halted"` and a typed halt naming the request (method, path) and the error, as it already does for HTTP-status failures.

## Urgency

Medium. It doesn't block indexing by itself, but it hides the cause of any network-level failure and breaks the one-line stdout contract the skill relies on. Workaround: read the runner's stderr by hand.

## Suspected cause

Supported hypothesis (agent): `request()` only turns non-OK HTTP responses into `MonkeyIndexerHalt` (via `shouldRetry` / `haltCodeFor`). An exception thrown by `fetch` itself is never caught there and is not retried. Each runner block catches only `MonkeyIndexerHalt` and rethrows anything else (`throw error`). `main()` has no catch either, so the exception escapes before `console.log(JSON.stringify(result))`.

Files read: `monkey-indexer-rest.ts` (lines 196-250), `run-index-urls.ts` (lines 150-224).

Not inspected: whether other integration runners share this pattern.

Related reports: Tamdoma/tamdoma-framework#1012 (the redirect loop that exposed this). No other found. Searched Tamdoma/tamdoma-framework, all states: my reports from the last two days, plus "monkey indexer" and "dev-index-urls" (limit 10).

## Source: Tamdoma/tamdoma-framework#1053

# Feature request: add Prime Indexer to dev-index-urls and an indexing phase to satellite-network-v2; today only Monkey Indexer is supported and only in website blueprints

Source: Tamdoma/tamdoma-framework#1053
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1053

Origin repo: MDConsultingNY/michigan-foot-ankle-center

Unverified intake.

## Operator decision (Rudolf Novak, 2026-12-09)

Prime Indexer (primeindexer.com), the indexing service the operator uses today, is integrated into the framework and used by the satellite-network blueprint and the website blueprints. The local setup described below is the reference to refine and implement.

## Observation

`dev-index-urls` submits only to Monkey Indexer, and it is a phase (`url-indexing`, route `index-from-sitemap`) of the website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) but not of `satellite-network-v2`. The operator indexes through Prime Indexer, so neither blueprint can submit to it.

After network `michigan-foot-ankle-southfield-mi-2026-12` completed (10 sites), a local Bun helper was built outside the framework and submitted the network's 222 indexable URLs (the list requested in #1052) to Prime Indexer:

- Project `Michigan Foot & Ankle Southfield PBN 2026-12`, 222 URLs to Google, 222 credits charged (balance 4,947 to 4,725), all 222 "in progress" right after submit.

Prime Indexer V1 API, as documented in the logged-in account at `https://app.primeindexer.com/generation-api` (no public docs):

- Auth: header `x-api-key: <key>`. The key is regenerated in the app under API.
- `GET https://app.primeindexer.com/api/v1/balance` returns `{ balance, recentTransactions[] }`.
- `POST /api/v1/projects` with `{ name, urls[1-500], dripfeed?, dripfeedDays? (2-30), googleIndexing? (default true), bingIndexing? (default false) }`. Credits are charged per URL per enabled engine. The response shape is not documented, but the live call returned `{ projectId }`.
- `POST /api/v1/projects/{project_id}/urls` with `{ urls[] }` appends URLs and returns `{ success, projectId, message }`.
- `GET /api/v1/projects/{project_id}` returns per-URL status (`Completed`, `Scheduled`, `In Progress`, and `Cancelled` with Bing) plus `stats`.
- An MCP server exists at `https://app.primeindexer.com/api/mcp` (OAuth sign-in, no key).

Local helper design (`primeindexer/` next to the client folders, not in the framework):

- `submit <urls.csv> --name <project> [--bing] [--bing-only] [--dripfeed-days N] [--yes]` reads one URL per line, rejects invalid or duplicate URLs, and checks the balance against the cost. It previews without `--yes`. It creates one project and appends any batch beyond 500. It writes `<csv>.primeindexer.json` with the project ID and refuses to resubmit while that file exists.
- POSTs are never retried, because a lost reply may already have spent credits. Only GETs retry on 429 and 5xx.
- `balance` and `status <projectId>` commands.
- Key in `PRIMEINDEXER_API_KEY`, parsed once at startup.

## Location

`.claude/skills/dev-index-urls/` (`scripts/run-index-urls.ts`, `subroutines/phases/index-from-sitemap.md`). Blueprints: `.claude/workspaces/seo/...` satellite-network-v2 (`.spec/schema.md` copy: no indexing phase after `network-deploy`) and `.claude/workspaces/website/blueprints/*-website.md` (`url-indexing` phase).

## Reproduction

Finish any satellite network or website blueprint while using Prime Indexer as the indexing service. No phase can submit to it. Happens every time.

## Expected behavior

Not provided beyond the operator decision.

## Urgency

Every finished network or site needs its URLs indexed, and today that is a manual step outside the framework. Workaround: the local helper above.

## Suspected cause

Agent view: `dev-index-urls` was built for one provider (Monkey Indexer API v1), and satellite-network-v2 has no indexing phase.
Files read: `.claude/skills/dev-index-urls/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md` (phase `url-indexing`), `.spec/schema.md` (satellite-network-v2 phase list). These are installed consumer copies, not the framework source.
Not inspected: the framework source repository, and the `dev-index-urls` runner internals.
Related reports: Tamdoma/tamdoma-framework#1052 (the indexable-URL list this would consume). #1012, #1013 and #1014 are open Monkey Indexer bugs in `dev-index-urls`, which are a different failure. Searched all states, limit 6 each: "primeindexer", "indexer provider", "index after deploy", "dev-index-urls blueprint", "Monkey Indexer", "indexing phase".

## Agent findings

Read by A on main dbd03702d5, 2026-12-10:

- #1013 is live: `request()` in `monkey-indexer-rest.ts` does not catch a fetch error and `main()` in `run-index-urls.ts` has no catch.
- A, B and C would replace Monkey Indexer (session map point 4), which ends #1013 by removal. Removing a shipped file needs the operator.
- N1 check 2026-12-10: the akrogon presence check on a scratch readiness.yaml (holder `framework`, the registered key) reports `PRIMEINDEXER_API_KEY` missing.
- Free calls with no key, 2026-12-10: `GET https://app.primeindexer.com/api/v1/balance` answers 401 `{"error":"Unauthorized"}`; `GET /api/v1/projects/1` answers 401 `{"error":"Invalid API Key"}`. They show the host and paths answer JSON, nothing about a signed-in call.
- A web search found no public Prime Indexer documentation, as #1053 says.
- #1052's list will be `seo/satellite-network/<network_id>/indexable-urls.csv` (issues/chart/url-indexing), one URL per line, no header: the input for a satellite submit.
- No tracked file outside `.claude/skills/dev-index-urls/`, the three website blueprints, `.env.example`, `verify-secret-env-index.ts` and `package.json` names the indexer, apart from tests and recordings.

## Source: operator door message 2026-12-13 (needs answers, 2026-12-13T08:35:30Z)

n1 - done | n2 - https://tamdoma.ai | n6 - no, make it an option still. We can choose between the two | n3 yes | n4a | n4b | n7 yes |

## Source: operator door message 2026-12-14 (needs answers and continue)

a1 allow in chrome | a2 you do it yourself | a3 I put them all in the .env (both primeindexer and monkeyindexer | o2

ok, go
