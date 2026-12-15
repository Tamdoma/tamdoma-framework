# Implementation report: url-indexing-providers (slot A, implement)

Base: 6134ca6351db8699f70eefaaf774cd9c7e3b3035 (`AKROGON_BASE`, equals origin/main at fetch; refresh before first step moved nothing, no rebase needed).
Head: 1c08c64023 (trailer-only empty commit after 2836489943, same tree; verify receipt reused, tree 8e55a9cab204b0b96b45385841efac030a7aa077).

Commits:
- 224a1123ab feat(dev-index-urls): quote/submit/resolve runner for Prime and Monkey indexers
- 5b704ccaff feat(blueprints): url-indexing-quote/url-indexing pair on websites and satellite v2
- 2836489943 test(census): reason files for url-indexing spec line growth

## Changed files and reasons

Runner and clients (224a1123ab):
- `scripts/run-index-urls.ts` rewritten: one printing entry, actions quote/submit/resolve per plan D1; approval binding by record current_quote_id (D2); balance-halt write order (D8).
- `scripts/libraries/indexer-transport.ts` (new): the one transport boundary for both providers; thrown fetch/body read becomes NETWORK_ERROR naming method, path, redacted cause; GET retries 429/5xx, POST once with redirect manual.
- `scripts/libraries/prime-indexer-rest.ts` (new): x-api-key client, GET /balance, POST /projects {name, urls, googleIndexing: true, bingIndexing: false}.
- `scripts/libraries/monkey-indexer-rest.ts` rewritten: health and submissions removed, single-URL form removed (always {urls}), POST retries removed, parseSubmit accepts the recorded reply with no errors field, rate_limit parsed from the /me body.
- `scripts/libraries/indexing-record.ts` (new): one JSON record per site/network, atomic temp+rename writes, bounded exclusive lock directory held across claim-POST-confirm (D6), unparseable record halts.
- `scripts/libraries/page-sources.ts` (new): sitemap reader with today's canonical-host guard and one-level index expansion; CSV freshness by re-deriving expected lines from ledger+config+on-disk sitemaps (D3).
- `scripts/test/index-urls-runner.test.ts` changed under plan D9 with Test-Change trailer: cases pinning removed behavior (health, POST retries, remaining_urls, header pacing, old {mode,urls} contract) deleted/changed to the new contract; mock submit fixture corrected to the recorded shape (no errors field), /me fixture gains body rate_limit.

Blueprints, skill, docs (5b704ccaff):
- The three website blueprints: url-indexing replaced by url-indexing-quote (checkpoint, approval_required, scope quote, route index-from-sitemap, record_path phase input) then url-indexing (checkpoint review, scope submit, route submit-indexing); both audit branches route to the quote (D4, D5).
- `satellite-network-v2`: same pair after network-deploy (route index-from-csv for the quote); workflow line, Human Gate and Close Branches text updated.
- `SKILL.md` rewritten for both providers (quote, approval stop, send, resolution; routes index-from-sitemap/index-from-csv/submit-indexing); `index-from-sitemap.md` rewritten (script reads sitemap, quote_id log line, no submitted-count check); new `index-from-csv.md` and `submit-indexing.md`; `whole-skill-default.md` rewritten for Direct Mode quote/approval/submit on one record.
- `docs/monkey-indexer-api-v1.md` rewritten: body rate_limit, no health endpoint, no {url} form, recorded success shape, GET-only retries.
- `.env.example` gains PRIMEINDEXER_API_KEY; secret-env index coverage row gains it.
- Kept specs updated under plan D9 with Test-Change trailers: v2-parallel fixed count replaced by the dispatch/order property, checkpoint-cadence exact sets gain url-indexing-quote, manual-phase-close C5/C6 land at url-indexing-quote (C8 stays on url-indexing), satellite walk spec asserts deploy -> quote -> submit order.

Census (2836489943): two reason files under `.claude/test-growth/` for the net test-line growth in the two census areas the kept-spec updates touch.

No Implementation notes were needed in plan.md: no locked decision changed and no model-choice reading applies (plan states every check has one right answer).

## Commands run and results

- `akrogon run-check --name criteria-green -- bun <TMPDIR>/criteria-green.ts` on head 224a1123ab (code unchanged since): exit 0, 53 pass / 0 fail. Log: implementation/check-criteria-green-1797237145917-524053.log. Three earlier red runs of the same script (521742, 522851, 523209) were script bugs fixed in the throwaway script (recorded one-URL reply used in a 3-URL batch; local-server wrapper captured the fake fetch; concurrent console capture), not product defects.
- `akrogon run-check --name blueprint-walk -- bun run test:blueprint-walk`: exit 0, 11 pass. Log: implementation/check-blueprint-walk-1797237155738-524911.log. Test-runner time 7.72s.
- `akrogon run-check --name lane-satellite-network -- bun run test:lane-satellite-network`: exit 0, 153 pass. Log: implementation/check-lane-satellite-network-1797237168044-529856.log. Test-runner time 10.70s.
- `akrogon run-check --name lane-index-urls -- bun run test:lane-index-urls`: exit 0, 8 pass. Log: implementation/check-lane-index-urls-1797237171294-531873.log.
- `akrogon verify` on 5b704ccaff: red, only check:test-census (2 violations, no reason files). Log: implementation/check-cheap-1797237184159-532243.log. Fixed by census commit; reran.
- `akrogon verify` on head 2836489943: green. Logs: implementation/check-setup-1797237201448-533964.log, implementation/check-cheap-1797237210149-533964.log. After the trailer-only commit the verify receipt was reused (same tree) and `akrogon phase url-indexing-providers check.review --slot A` moved the leaf to check.review.

## Proof by criterion

- C1 (recorded run, criteria-green script): prime quote/submit with recorded captures; counts new/already-confirmed/duplicates; Prime batches 500+1, Monkey 50/50/20; supersede on new quote; none supersedes with zero outside calls; invalid/missing indexer halts naming prime/monkey/none; balance halt (hand-written balance 1) supersedes first and leaves nothing spendable; sitemap index expands to page URLs only; wrong-host, relative and missing sitemap halt; CSV missing/empty/stale halt, fresh CSV quotes. Ran on 224a1123ab; runner/record/page-source inputs unchanged since (later commits touch blueprints, docs, specs and census files only).
- C2 (recorded run, same script): submit without/with replaced approval refused with zero POSTs; record read during the POST at the fake server proves durable sent + balance_before before the single POST; recorded Monkey success (no errors field) confirms with recorded tracking id; hand-written POST 500 sends once, batch stays sent, later batch untouched; local counting server: 302 redirect counted once and not followed, batch sent; thrown fetch on POST leaves sent with one NETWORK_ERROR line; any later quote (none included) or submit stops on the sent batch showing balance_before and current balance with no POST; resolve charged confirms operator-marked, not charged returns to quoted under the same approval, confirmed_subset splits a Monkey batch and is refused for Prime; agreeing mixed Monkey reply confirms the subset with the complement back to quoted, disagreeing counts leave the batch sent; two concurrent submits against the local server make one POST; low or missing rate_limit halts before sent with zero POSTs.
- C3 (recorded run, same script; base red recorded in plan.md criteria-red log): thrown fetch and thrown body read on Prime balance, Prime projects, Monkey /me and Monkey /submit each print exactly one parseable halted line naming method, path and cause, exit 1; GETs retry on 429 and hand-written 502 (2 requests), POST 500 sends once.
- C4 (kept specs): blueprint-walk 11 pass including all four touched blueprints (walk records show seo-audit-call advancing to url-indexing-quote, then url-indexing checkpoint-resolved; satellite order deploy -> quote -> submit asserted in the spec); lane-satellite-network 153 pass including v2-parallel dispatch property; framework:verify:cheap green inside akrogon verify on the final head. Red-before evidence: plan.md criteria-red C4-BASE line (url-indexing-quote missing in 4/4 on base) and the cadence drift failure observed during implement before the expected sets were updated.
- C5 (recorded runs + docs reading): request logs show no health call and a one-page Monkey body of {"urls": [<url>]}; pacing halts before sent on low/missing rate_limit with zero POSTs; SKILL.md, the four phase subroutines and docs/monkey-indexer-api-v1.md carry the quote/stop/send/resolution flow with no replay advice, no remaining_urls and no HEALTH_PREFLIGHT (script-asserted).

## Known limitations

- No live paid call was made (design grants none); success paths replay the 2026-12-14 recorded captures, failure and boundary replies are hand-written inputs labelled as such in the proof script. The operator's first live run after merge stays excluded by the design.
- Response headers were never captured for either provider at charting, so Monkey pacing treats a missing rate_limit field as a halt rather than a sleep (plan D7); GET retry sleep keeps the existing Retry-After/attempt backoff.
- A record lock left behind by a killed run halts later runs with LOCK_TIMEOUT naming the lock path (bounded by design D6); the operator removes the `<record_path>.lock` directory to clear it.
- Wall times: the recorded-run script and the walk/lane runs each finished within their run-check windows above (test-runner times recorded per line); no command was sized hours or unknown.
