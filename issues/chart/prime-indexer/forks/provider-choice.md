# Choosing between Prime Indexer and Monkey Indexer

## Question

1. Where does the operator's choice between Prime Indexer and Monkey Indexer live, and how does it reach the paid step without an agent passing a value?
2. Does a Monkey Indexer run go through the same free quote, approval stop and paid-batch record as Prime Indexer (submit.md 2a and 3a), and what does that change in the Monkey path (batches of 50 with rate pacing, POST /submit retried on 500 and 503)?
3. #1013 is no longer ended by removal. What fixes it at the cause?
4. `MONKEY_INDEXER_API_KEY` is absent from the framework `.env` (checked 2026-12-13). Every outside operation a leaf brief names needs one live observation with the key the leaf will use. Which Monkey operations must the brief name, and what is the smallest contract when no Monkey key is supplied?

### Carries

- Lock: [seed decision #1053](seed-1053.md), whole. Prime Indexer is used by the satellite-network blueprint and the website blueprints; the local setup in #1053 is the reference.
- Taken in [submit.md](submit.md), A's picks 2026-12-10: 2a (all four blueprints get `url-indexing-quote`, free, `checkpoint: true`, `approval_required: true`, `scope: quote`, then `url-indexing`, paid, `scope: submit`; in satellite-network-v2 both follow `network-deploy`; the quote shows new pages, already paid pages, cost and balance and stops when the balance is too low; "don't index" is an input giving a quote with no pages) and 3a (one record per network or site, batches quoted, sent, confirmed; a POST is never retried; a sent batch found later stops the run and one small command records the operator's answer, charged or not charged; Direct Mode takes the operator's list as given). Google only, no Bing, no drip.
- Operator correction 2026-12-13T08:35:30Z, verbatim: "n6 - no, make it an option still. We can choose between the two". Monkey Indexer is not removed; submit.md 1a (replace) is reshaped here.
- Operator, earlier door 2026-12-12, every chart: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."
- Operator, 2026-12-10 switch-on: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on."
- Signposts 1a: make it right at the step, remove guard code.
- Observed 2026-12-13 by A, free calls: Prime `GET /api/v1/balance` with the framework key answers 200 `{ balance, recentTransactions[] }`, each transaction `{ id, amount, type, description, date }` with descriptions like `API Project: <name> (222 URLs, Google)`; `GET /api/v1/projects` 405; `GET /api/v1/projects/<unknown>` 404 `{"error":"Project not found"}`; `DELETE` and `PATCH` on a project 405. Monkey `GET https://monkeyindexer.com/api/v1` answers 200 (no redirect loop); `GET /me` without a key 401.
- Done 2026-12-14: the one-URL paid Prime and Monkey proofs (N2, N10, N11), see Charting proofs.

## Findings

Batch provider-choice-notes-1 and its rebuttal, merged in ../slots/merged/provider-choice-notes-1.md (skipped relabelling, one consultant, tags A and B). Read at a3650fb276, 2026-12-13, tier better-than-training.

- Monkey's `shouldRetry` (monkey-indexer-rest.ts:167) retries every method; an offline mock with a persistent 500 makes three `POST /submit` calls (B). `index-urls-runner.test.ts:104-166` expects those retries (B).
- A thrown `fetch` on health, `/me` or `/submit` leaves zero stdout lines (B, offline probe), confirming #1013.
- `run-index-urls.ts:171-214` drops accepted details when a batch has any reject and goes on (B).
- `/me` already checks reachability, auth, credits and limits, so the health call adds nothing (B).
- Monkey sends one URL as `{ url }` and a batch as `{ urls }` (monkey-indexer-rest.ts:248-250, B).
- Prime transaction entries carry no project id or URL list (A, observed 2026-12-13), so they cannot settle a sent batch (B's rebuttal, carried).
- Standing dissent (provider-choice-rebuttal-1, B on P19): if the operator declines the Monkey key or probe, keep the whole two-provider contract pending rather than cut the live Monkey proof.

## Charting proofs

- 2026-12-13T08:36:59Z, free, framework `.env` key `PRIMEINDEXER_API_KEY` (presence true, value never printed), Bun 1.4.5: `GET https://app.primeindexer.com/api/v1/balance` → 200 `{ balance: 4725, recentTransactions[5] }`, entry keys `id, amount, type, description, date`. `GET /api/v1/projects` → 405. `GET /api/v1/projects/does-not-exist` → 404 `{"error":"Project not found"}`. `DELETE` and `PATCH` on a project → 405. Cleanup: none needed (reads). Limits: proves the key, host, auth header and the balance shape only; says nothing about project creation, its reply or per-URL status.
- 2026-12-13, free, no key: `GET https://monkeyindexer.com/api/v1` → 200 `{ success, message, data }` with no redirect; `GET /api/v1/me` → 401. `MONKEY_INDEXER_API_KEY` is absent from the framework `.env`. Limits: proves the host answers; nothing signed-in.
- 2026-12-14T08:07:51Z, paid, operator grants N2 (https://tamdoma.ai) and N10/N11 (operator 2026-12-14: "I put them all in the .env (both primeindexer and monkeyindexer"), framework `.env` keys `PRIMEINDEXER_API_KEY` and `MONKEY_INDEXER_API_KEY` (presence true, values never printed), Bun from the framework root, scratch script, each POST sent once with no retry. Prime: `GET /balance` 200 balance 4725; `POST /api/v1/projects {name, urls:[https://tamdoma.ai], googleIndexing:true, bingIndexing:false}` → 201 `{ success:true, projectId, creditsDeducted:1, message }`; `GET /api/v1/projects/{id}` → 200 `{ project: { id, name, createdAt, stats:{ total, completed, inProgress, scheduled }, urls:[{ id, url, status:"In Progress", scheduledFor, submittedAt:null, createdAt }] } }`; `GET /balance` 200 balance 4724, newest transaction `API Project: framework-probe-1053-2026-12-14 (1 URLs, Google)` with no project id. Monkey: `GET /me` 200 `credits.available` 335, `rate_limit { remaining_minute, remaining_day }`, `indexing.paused false`; `POST /submit {urls:[https://tamdoma.ai]}` (one-item array) → 200 `{ success, message, data:{ submitted:1, rejected:0, invalid_urls:[], tracking_ids[1], credit_pool, credits_remaining:334 } }`; `GET /me` 200 available 334, reserved 1. Cleanup: none possible (Prime has no delete, 405); the Prime project framework-probe-1053-2026-12-14 and the Monkey submission stay as the approved effect. Limits: per-URL completion was not awaited; the GET project reply is the per-URL status source for a sent Prime batch.

## Taken

A's picks under Full autopilot, 2026-12-13, not operator words: 1a 2a 3a 4a. The operator's N6 words decided the frame ("We can choose between the two"); standing values removing over adding and one path decided the rest. This supersedes submit.md 1a.

1a. One quote input `indexer: prime | monkey | none` replaces the "don't index" input. The quote writes the indexer on each quoted batch in the one record and shows it beside the cost and balance on the stop. The paid step reads it from the batch, never from the agent. Switching means a new quote, which replaces unsent quoted batches. Direct Mode takes the same input. No default. Rejected: a per-client default or a setting read at payment (changes after approval); a quote for both with the reply naming one (the agent carries the value, 2b); key presence deciding (no intent when both keys exist).

2a. Monkey goes through the same quote, stop and record. Each provider gives two calls: balance (Prime `GET /balance`; Monkey `GET /me` available credits) and send one batch (Prime `POST /projects`, up to 500, `projectId`; Monkey `POST /submit`, up to 50, `tracking_ids`, paced before the batch is marked sent, limits read fresh on resume). A page confirmed under either provider counts as paid. A sent batch is resolved against its own provider before any new quote. On a mixed Monkey reply, only the clearly accepted URLs are confirmed; the rest stay sent, and the existing resolution command may record a confirmed subset. Removed: POST retries (GETs keep theirs), `halt.remaining_urls`, the sitemap phase's count check, SKILL.md's advice to replay a batch, and the health call. Rejected: Monkey keeps today's runner (pays before the stop, retries POSTs, two paths).

3a. One transport boundary around `fetch` and the body read, shared by both providers, turns a throw into the same typed halt naming method, path and redacted cause, and the runner prints its one JSON line, exit 1. An interrupted POST leaves its batch sent. This ends #1013 at the cause. Rejected: a catch-all in `main()` (hides the request, calls a lost POST a crash).

4a. The brief names Monkey `GET /api/v1/me` and `POST /api/v1/submit`, both proven live with the framework key before handoff, one URL sent as a one-item array so the single-URL object form can go. N10 and N11 were supplied and both calls observed on 2026-12-14 (Charting proofs). If the operator declines N10 or N11, the handoff review cuts only the live Monkey proof under SKILL.md `## Take`; the local Monkey changes stay. Rejected: calling the Monkey calls unchanged to skip proof.

Dropped: A's idea to settle a sent Prime batch from its transaction description (B's rebuttal, verified: the entry holds no project id).

## Correction 2026-12-14

Operator 2026-12-14, verbatim "o2": had N10 or N11 been declined, the whole two-provider contract would stay pending (B's standing dissent adopted). Moot: both rows were supplied and proven.
