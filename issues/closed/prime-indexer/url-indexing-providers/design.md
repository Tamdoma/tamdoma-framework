# Design: url-indexing-providers

## Binding decisions, verbatim

### Seed decision #1053 (forks/seed-1053.md)

#### Taken

#### Operator decision (Rudolf Novak, 2026-12-09)

Prime Indexer (primeindexer.com), the indexing service the operator uses today, is integrated into the framework and used by the satellite-network blueprint and the website blueprints. The local setup described below is the reference to refine and implement.

seed decision from Tamdoma/tamdoma-framework#1053, taken at import on 2026-12-10, not asked, decided by CastrumS

### Submit (forks/submit.md)

#### Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a. Signpost 1a decided them. Built only after N1, N2 and N6.

1a. Prime Indexer replaces Monkey Indexer. The Monkey files go once the operator says yes to N6. #1013 ends with them; the new script still prints one result naming the request and the error when the connection fails. Rejected 1b, two services.

2a. All four blueprints get `url-indexing-quote` (free, `checkpoint: true`, `approval_required: true`, `scope: quote`) and then `url-indexing` (paid, `scope: submit`). In satellite-network-v2 both follow `network-deploy`. The quote shows new pages, already paid pages, cost and balance, and stops when the balance is too low. "Don't index" is an input that gives a quote with no pages; submitting no pages ends DONE with no call. Rejected 2b, a number the agent passes on.

3a. One record per network or site holds batches in three states: quoted, sent, confirmed with the project id. The quote writes the quoted batches from the page list, deduplicated, minus confirmed pages. Submit reads only quoted batches, marks each sent before its POST and confirmed after. A POST is never retried. A sent batch found later stops the run, shows both balances, and one small command records the operator's answer, charged or not charged. Each batch of up to 500 is its own project. Direct Mode takes the operator's list as given, shows which pages were paid before, and asks in chat. Rejected 3b, refusing any second run.

Google only, no Bing, no drip. The script reads the sitemap, not the agent. One leaf.

```
2a  price ──> STOP, yes? ──> pay
2b  agent asks ──> agent passes a number ──> pay
```

A's reading of seed decision #1053: "refine" lets the Bing and drip options of the local helper go. The other reading: keep every option.

Dissent: B would split into two leaves, keep Bing and drip with the record keyed per engine, recheck cost and balance before paying, and use STOP to decline. C would let a network enter at the quote phase without a redeploy; A leaves it out, Direct Mode covers it.

Correction 2026-12-13T08:35:30Z, operator words (N6) verbatim: "n6 - no, make it an option still. We can choose between the two". Monkey Indexer is not removed; it stays an option beside Prime Indexer, and the operator chooses between the two. Any part of 1a, 2a or 3a that removes or replaces Monkey Indexer is reshaped by the next A.

Correction 2026-12-13 (A, under the N6 correction): 1a is superseded by [provider-choice.md](provider-choice.md) `#### Taken`. 2a's "don't index" input becomes `indexer: prime | monkey | none`. 3a applies to both providers; its resolution command may also record a confirmed subset of a mixed Monkey batch.

### Provider choice (forks/provider-choice.md)

#### Taken

A's picks under Full autopilot, 2026-12-13, not operator words: 1a 2a 3a 4a. The operator's N6 words decided the frame ("We can choose between the two"); standing values removing over adding and one path decided the rest. This supersedes submit.md 1a.

1a. One quote input `indexer: prime | monkey | none` replaces the "don't index" input. The quote writes the indexer on each quoted batch in the one record and shows it beside the cost and balance on the stop. The paid step reads it from the batch, never from the agent. Switching means a new quote, which replaces unsent quoted batches. Direct Mode takes the same input. No default. Rejected: a per-client default or a setting read at payment (changes after approval); a quote for both with the reply naming one (the agent carries the value, 2b); key presence deciding (no intent when both keys exist).

2a. Monkey goes through the same quote, stop and record. Each provider gives two calls: balance (Prime `GET /balance`; Monkey `GET /me` available credits) and send one batch (Prime `POST /projects`, up to 500, `projectId`; Monkey `POST /submit`, up to 50, `tracking_ids`, paced before the batch is marked sent, limits read fresh on resume). A page confirmed under either provider counts as paid. A sent batch is resolved against its own provider before any new quote. On a mixed Monkey reply, only the clearly accepted URLs are confirmed; the rest stay sent, and the existing resolution command may record a confirmed subset. Removed: POST retries (GETs keep theirs), `halt.remaining_urls`, the sitemap phase's count check, SKILL.md's advice to replay a batch, and the health call. Rejected: Monkey keeps today's runner (pays before the stop, retries POSTs, two paths).

3a. One transport boundary around `fetch` and the body read, shared by both providers, turns a throw into the same typed halt naming method, path and redacted cause, and the runner prints its one JSON line, exit 1. An interrupted POST leaves its batch sent. This ends #1013 at the cause. Rejected: a catch-all in `main()` (hides the request, calls a lost POST a crash).

4a. The brief names Monkey `GET /api/v1/me` and `POST /api/v1/submit`, both proven live with the framework key before handoff, one URL sent as a one-item array so the single-URL object form can go. N10 and N11 were supplied and both calls observed on 2026-12-14 (Charting proofs). If the operator declines N10 or N11, the handoff review cuts only the live Monkey proof under SKILL.md `#### Take`; the local Monkey changes stay. Rejected: calling the Monkey calls unchanged to skip proof.

Dropped: A's idea to settle a sent Prime batch from its transaction description (B's rebuttal, verified: the entry holds no project id).

#### Correction 2026-12-14

Operator 2026-12-14, verbatim "o2": had N10 or N11 been declined, the whole two-provider contract would stay pending (B's standing dissent adopted). Moot: both rows were supplied and proven.

### Recorded outside stage

The real replies of the 2026-12-14 paid probes, bodies verbatim with keys redacted, are kept at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/prime-indexer/direct/2026-12-14-indexer-replies.jsonl` (one line per call: label, request method, URL and body, status, time, response body), captured once by `/home/ivan/Work/infra/tamdoma/framework/issues/chart/prime-indexer/direct/2026-12-14-capture.ts` run with Bun 1.4.5 from the framework root. They are the replayed outside stage for the leaf's success paths: Prime balance, project create (201 `{ success, projectId, creditsDeducted, message }`), project read, Monkey `/me` (with `rate_limit` in the body) and a one-item `/submit` (`data` has `credit_pool` and no `errors`). Response headers were not captured. Batches of 50 or 500, rejects, 5xx, 3xx, thrown fetches and rate-limit pressure were not observed live; their replies are hand-written inputs, labelled as such in the leaf's runs, and the 500 and 50 limits come from the Prime account documentation quoted in #1053 and the Monkey API reference in the skill. No further paid call is granted.

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the outside stages (Prime and Monkey HTTP replies) replay the recorded captures above for success paths and hand-written inputs for failure and boundary cases; the leaf makes no paid call and needs no grant. Each criterion is proven first by a recorded run (throwaway script through `akrogon run-check`, importing the worktree's runner and the existing `scripts/test/_helpers/mi-rest-mock.ts` style of fake `fetch`), and a kept small test changes only under the keep rule. `index-urls-runner.test.ts` cases that pin removed behavior (POST retries at 104-166, health failure at 203, remaining URLs at 278) are false expectations after this change and are changed or deleted with their reason, never multiplied; the operator's 2026-12-12 words apply: check first whether a test was already removed before fixing or adding one. Every check the runner makes has one right answer (record state, counts against a provider limit, balance against cost, host match); nothing here is a model choice. Test files that hand-copy blueprint phase lists are updated to read the source or assert order, not extended with copied lists.

## Held disagreements

- Not a decision, the decision stands. Against submit.md 1a-3a and the one-leaf split: B (prime-indexer, submit rebuttal, seat B) would split into two leaves, keep Bing and drip with the record keyed per engine, recheck cost and balance before paying and use STOP to decline; C would let a network enter at the quote phase without a redeploy. State: decided by A under autopilot on 2026-12-10 with A's ground (signposts 1a, one path, removing over adding; Direct Mode covers C's case).
- Not a decision, the decision stands. Against provider-choice 4a on a decline: B (prime-indexer, provider-choice-rebuttal-1, seat B) would keep the whole two-provider contract pending if the Monkey key or probe were declined. State: kept by the operator on 2026-12-14 ("o2"); moot, both rows were supplied and proven.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`: becomes the quote, send and resolve entry. `--request <json>` keeps the one-line stdout contract and exit 1 on halt; the request gains an action (quote, submit, resolve), `indexer`, the page source and the record path. The exact request shape is the plan's.
- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`: keeps `me` and `submit`. Loses `health`, the single-URL `{ url }` branch and POST retries. `parseSubmit` accepts the recorded success reply (no `errors` field); the old `mi-rest-mock.ts` `submitData` default `errors: []` hid this and is corrected to the recorded shape. Pacing reads the `/me` body's `rate_limit` (`remaining_minute`, `remaining_day`), recorded live; headers were never observed, so a missing value is not treated as unlimited.
- A new Prime client beside it: `x-api-key` header, base `https://app.primeindexer.com/api/v1`, `GET /balance`, `POST /projects` with `{ name, urls, googleIndexing: true, bingIndexing: false }`. Key `PRIMEINDEXER_API_KEY`, resolved once through `_shared/libraries/secret-env` `resolveSecret`, as Monkey resolves `MONKEY_INDEXER_API_KEY`.
- One transport boundary shared by both clients wraps `fetch` and the body read. A throw becomes the existing typed halt with method, path and redacted cause. GETs retry on 429 and every 5xx (500-599). POSTs are sent with `redirect: "manual"`, never retried, and any non-2xx, 3xx or throw on a POST leaves its batch `sent`.
- The record, one JSON file per site or network:
  - Paths. Satellite: `<network_root>/indexing-record.json` beside `indexable-urls.csv`, both derived from the bound `network_id` through `lib/network-paths.ts`. Website: under the workspace's development deliverables for the project, the exact path the plan's, passed as a phase input on both phases.
  - Contents. Each batch carries an id, `indexer`, `state` (`quoted`, `sent`, `confirmed`, `superseded`), `urls`, the quote it belongs to, and once sent the balance read before its POST; on confirm the `projectId` or `tracking_ids`, or an operator-confirmed mark when the reply was lost. A URL counts as paid when it sits in any `confirmed` batch, under either indexer.
  - Writes. The record is written atomically (temp file and rename) under an exclusive lock taken before any network I/O and released after the write that follows it. A record that exists but cannot be parsed halts; it is never read as a fresh site.
- Quote rules: deduplicate the list first, then count distinct already-confirmed pages separately from duplicate occurrences. Any `sent` batch stops the quote before anything else, `none` included; that stop reads the sent batch's indexer balance, the one outside call a `none` run may make. `none` with no `sent` batch supersedes quoted batches, quotes nothing and calls nothing; the paid step then ends DONE with no call.
- Approval binding: the paid step spends only the quote the operator approved at `url-indexing-quote` and refuses a mismatched or replaced quote (provider, page set or cost changed). Open for the plan: the binding mechanism. The checkpoint gate (`hook-state-checkpoint.ts` `resolveGateTransition`) checks phase and prompt, not record contents, so the quote's identity must reach the paid step from a file the walk already writes, never from a value the agent passes (submit.md 2b rejected). Proof includes the replacement case.
- Resolution: the stop prints each `sent` batch's id, indexer, pages, balance before and current balance. The command takes a batch id and one answer: `charged`, `not charged`, or for Monkey a confirmed subset whose complement returns to `quoted`. Balance movement is shown as evidence, never used to attribute a charge. With no answer the batch stays `sent` and runs keep stopping.
- Monkey mixed replies: confirm a subset only when `invalid_urls` lists exactly the rejected pages and `submitted` and `tracking_ids` both equal the batch size minus `rejected`. Otherwise the whole batch stays `sent`, and the run stops before later batches.
- Page sources. Website: the script fetches `sitemap_url` (default `https://<canonical_domain>/sitemap.xml`), applies today's absolute and canonical-host guard, and expands a sitemap index one level to its leaf sitemaps, applying the same guard to each, so only page URLs are quoted. The reader lives in the skill. `verifyDeployedSitemap` is not reused: it returns counts, not URLs. Satellite: `indexable-urls.csv` is accepted only when written by the bound network's latest non-dry DONE deploy (`run-network.ts` `runNetworkDeploy` writes it only then and logs `INDEXABLE_URLS: <path>`; a dry run leaves an older file in place). Open for the plan: how the quote establishes that, from the ledger or deploy log the network already keeps.
- Direct Mode: the same quote, approval and send on a named record path (`record_path` input, a site's or network's existing record or a new one). Already-paid pages are listed and left out unless the operator's request sets `include_paid: true`, which quotes them again and counts them separately. This is the route for resubmitting changed pages after Technical SEO Fix, and the three website after-indexing lines say so. The skill is a fork and cannot wait for chat: a Direct Mode quote ends after printing, the orchestrator shows it, and on the operator's yes dispatches the paid action on the same record.
- `.claude/skills/dev-index-urls/SKILL.md`, `subroutines/phases/index-from-sitemap.md`, `subroutines/phases/whole-skill-default.md`, `docs/monkey-indexer-api-v1.md`: rewritten for the routes the phase pair names and for Direct Mode, with no health call, no one-URL object form and no replay advice. `routes:` gains the quote and submit entries the blueprints name; reusing the `index-from-sitemap` name for the website quote is the plan's choice.
- The four blueprints:
  - `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`: phase list, phase tables, the handoff sections that route `canonical_domain` from the audit-complete and audit-declined branches (which now reach `url-indexing-quote`), and the after-phase review lines.
  - `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: phase list, workflow line, the Human Gate sentence and the Close Branches checkpoint sentence.
  - The paid `url-indexing` keeps `checkpoint: true` as today's after-run review (results, rejects, remaining credits, the Technical SEO Fix handoff that `manual-phase-close.test.ts` C8 asserts). It is not an approval. The approval is the quote's.

Consumers relying on changed state:

- Checkpoint gate: `approval_required` refuses SKIP (`resolveGateTransition`); precedent `seo/blueprints/live-site-audit.md`. A phase on a skill with `routes:` carries `route:`, and two phases on one skill need distinct `scope:` or dispatch is refused as `checkpoint-ambiguous`.
- Tests reading or pinning the phase lists: `.claude/hooks/tests/blueprint-walk/` (four specs; `satellite-network-v2.spec.ts` orders phases around `network-deploy`), `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts`, `.claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts` (asserts `phases.length` 17, which becomes 19), `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`, `.claude/hooks/tests/manual-phase-close.test.ts`, `.claude/hooks/tests/hook-state.test.ts`, `.claude/workflow/scripts/run-satellite-update-replay.ts`, `.claude/workflow/scripts/check-satellite-live-replay.ts`. These run in `test:blueprint-walk` and the lane scripts, not in `framework:verify:cheap`. A fixed count or copied list is replaced by the property it guards (each phase dispatches, order around `network-deploy`), never bumped.
- `index-urls-runner.test.ts`: cases pinning removed behavior (POST retries, health failure, remaining URLs) are false expectations, changed or deleted with their reason.
- `.env.example` and `verify-secret-env-index.ts` list the indexer key; `PRIMEINDEXER_API_KEY` is added where they list `MONKEY_INDEXER_API_KEY`.

Red proof for #1013 (criterion 3): the base has no Prime client, no quote action and no scripted sitemap reader. The red uses the base's own entry: `main(["--request", <file with { mode: "direct", urls: [...] }>])` with a `fetch` that throws, reproducing exit 1 and zero stdout bytes, as B observed offline (Bun 1.4.5, `TooManyRedirects` on stderr). Green goes through the new printing entry for each call.

Exclusions: Bing, drip-feed and appending to an existing project (seed reading, A's); the Prime MCP server; settling a sent Prime batch from `recentTransactions` (no project id); any change to how `indexable-urls.csv` is written; the operator's first live run after merge. Prime per-URL status (`GET /projects/{id}`) is not polled: a confirmed batch is paid whatever its later status.
