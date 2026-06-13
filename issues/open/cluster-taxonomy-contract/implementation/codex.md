# Position

Codex's implementation position is that execution should not proceed directly from the current implementation brief, because `implementation/plan.md` is still a pending scaffold while the synthesized planning brief now carries the real contract. The first implementation-phase synthesis should rewrite the execution brief into a concrete work order, then implement one bounded docs-plus-runner-plus-fixtures patch.

The implementation should preserve the planning synthesis exactly: keep `analysis/anchor-cluster-keywords.md` as the sole owner of `cluster_taxonomy` precedence, preserve the three semantic states, and add one explicit input-normalization rule that maps non-object collections such as `[]` to omitted, which fires the documented fallback taxonomy. The current owner defines present non-empty object, omitted, and present `{}` states, and explicitly says an empty object is not omission. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`

The producer fix should be a contract alignment, not a new runtime system: update `prep/target-resolution.md` so the missing-vocabulary template/default no longer groups `cluster_taxonomy` with array token fields, and make the template/default point to the populated fallback object contract. The current procedure writes `cluster_taxonomy` alongside empty array fields, while the canonical verifier requires `target_site_tokens.cluster_taxonomy` to be an object and the canonical manifest already ships a populated object. `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json`

The discovery fix must include executable code, not just markdown. The markdown subroutine still says to choose the highest-frequency anchor token as `queried_keyword`, while `scripts/run-ahrefs.ts` actually chooses the top exact-match anchor by `links_to_target`, stores it as `queried_keyword`, and calls `serpOverview(cluster.queried_keyword, country)`. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

For the service phrase source, Codex recommends keeping the runner's top-anchor phrase as the service phrase, then appending the location qualifier to that phrase. Do not derive the phrase from `cluster_id`: the canonical SERP mock already proves `cluster_id` and the human query phrase can diverge (`core-service` versus `core service`). `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json`

For the location qualifier, the implementation plan must settle one deterministic rule before coding. Codex's preferred low-complexity rule is: use the first analyst-authored `target_site_tokens.location_tokens` value that the implementation contract declares query-eligible, and make that eligibility explicit in `competitor-discovery.md` before changing `run-ahrefs.ts`. The current fixture has generic entries before more specific place tokens, so silently using `location_tokens[0]` would satisfy determinism but risks lowering query quality. `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`

# Recommended Direction

Implement in this order:

1. Rewrite the implementation plan from placeholder to execution contract, carrying the three deferred planning details into explicit implementation decisions: service phrase source, query-eligible location selection, and SERP mock match behavior.
2. Update `anchor-cluster-keywords.md` first, because every consumer should cite its normalized three-state contract.
3. Update `target-resolution.md` and canonical verification so the producer/default shape is the populated object contract rather than an array-like empty value.
4. Update the consumer docs that restate behavior, especially toxicity, so `Cluster: null` follows only from explicit `{}` no-clusters. `service-page-coverage.md` already cites the owner and should remain a confirming read unless wording becomes stale. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`; `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/EVALUATION-ORDER.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md`
5. Change `competitor-discovery.md`, `run-ahrefs.ts`, and fixture expectations together so `queried_keyword` is one service phrase plus the chosen location qualifier in the keyword string.
6. Put the runner assertion in the existing Ahrefs runner test lane rather than creating a new harness, because `scripts/test/ahrefs-runner.test.ts` already drives `competitor-discovery` and records SERP request URLs, and root `package.json` already exposes `test:ahrefs-env-runner`. `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`; `package.json`
7. Keep fixture verification in the existing verifier scripts: `verify-canonical-pull-fixture.py` for canonical pull/discovery shape and `verify-toxicity-and-spam-signals-kits.py` for toxicity fixture consistency. `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py`

# Risks

- The largest implementation risk is turning the location qualifier into an implicit heuristic. If the rule is not written into `competitor-discovery.md`, the runner change becomes another markdown/code divergence.
- A naive `location_tokens[0]` implementation is deterministic but may encode a weak query (`Metro`) when a more specific place token is available in the same fixture. `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json`
- Changing toxicity from null clusters to populated clusters is an intended behavior change, so the fixture update must prove summary `by_cluster` and CSV `Cluster` values move together. `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py`
- Updating only markdown will leave live behavior wrong, because `run-ahrefs.ts` is the executable path that calls Ahrefs. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`
- Updating only runner tests will miss the canonical fixture contract, because `verify-canonical-pull-fixture.py` independently simulates discovery fixture ranking and filtering from `serp-mocks/top-clusters.json`. `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json`

# Simpler Alternative

The simplest acceptable implementation is a documentation-and-test contract patch that updates the owner, producer doc, toxicity docs, SERP fixture keywords, canonical verifier assertions, and the existing Ahrefs runner test, then makes only the minimal `run-ahrefs.ts` change needed to build the location-bearing keyword. That is preferable to adding a new vocabulary schema, a new discovery configuration object, or a separate query-planning module.

If implementation synthesis cannot settle query-eligible location selection, do not implement a private heuristic in code. Keep this phase in `I-draft` or `I-synth` and record the blocker in `implementation/plan.md`.

# Checklist

- [ ] Rewrite `implementation/plan.md` from pending scaffold to execution-grade plan before execution approval.
- [ ] In `anchor-cluster-keywords.md`, preserve the three semantic states and add `[]`/non-object collection normalization to omitted fallback.
- [ ] In `target-resolution.md`, separate `cluster_taxonomy` from array token fields and align the missing-vocabulary template/default with the populated fallback object contract.
- [ ] In `verify-canonical-pull-fixture.py`, keep the object-shape assertion and add any needed assertion that default/populated taxonomy and discovery query shape match the contract.
- [ ] In toxicity docs and fixtures, make `Cluster: null` only follow from explicit `{}` no-clusters, and verify CSV `Cluster` plus summary `by_cluster` remain consistent.
- [ ] In `competitor-discovery.md`, define service phrase source, query-eligible location selection, and the final `queried_keyword` format in one place.
- [ ] In `run-ahrefs.ts`, derive `queried_keyword` from the selected anchor phrase plus the chosen location qualifier before `serpOverview`.
- [ ] In `scripts/test/ahrefs-runner.test.ts`, assert the SERP request `keyword` parameter includes both the multi-word service phrase and the location qualifier.
- [ ] Update `serp-mocks/top-clusters.json` and canonical verifier expectations after confirming whether each assertion keys by `cluster_id`, by `queried_keyword`, or both.
- [ ] Run `bun run test:ahrefs-env-runner`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, and `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py`.

## Rebuttal Addendum

Claude's implementation position should be adopted on two corrections to my first pass.

First, the SERP mock match key is not a blocker. The canonical verifier ranks the mock clusters by `cluster_id` and `refdomains`, then iterates each cluster's embedded `serp` rows; it does not match by `queried_keyword`. The runner test mock also routes any URL containing `serp-overview`, while separately recording the request URLs for assertions. `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

Second, WS3 should not be framed as a canonical toxicity fixture null-to-populated flip. The canonical CSV already contains populated `Cluster` values for the service rows, and `toxicity-tiering-fixtures.json` already expects `by_cluster` counts for `Repair` and `Core Service (general)`. The implementation should rewrite the toxicity docs so `null` follows only from explicit `{}` no-clusters, add a lock for that `{}` state, and preserve the already-correct canonical populated fixture. `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/toxic-links.csv`; `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/toxicity-tiering-fixtures.json`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`; `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/EVALUATION-ORDER.md`

I also agree with Claude that the service phrase source should stay close to the executable's current behavior: `groupedTopClusters` already picks the top exact-match anchor by `links_to_target` with an anchor lexicographic tie-break, and those selected anchors can already be multi-word service phrases. The executable gap is that the Ahrefs `keyword` parameter is still just `cluster.queried_keyword`; the location token is only used as the separate `country` parameter. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

The remaining issue is contract naming, not the mechanics of the call. Claude's call-site composition is the lower-churn implementation if the plan explicitly distinguishes the stored service phrase from the sent SERP keyword. Today `queried_keyword` is the name used in the markdown schema, canonical SERP fixture, runner `source_clusters`, and optional discovery cohorts. If the implementation keeps stored `queried_keyword` as the service phrase and sends `${cluster.queried_keyword} ${locationToken}` only to Ahrefs, then `competitor-discovery.md` and the tests must call the location-bearing value the sent SERP keyword, and the assertion should inspect the recorded request URL's `keyword` parameter. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

I do not think the implementation plan should accept "most-specific location token" as prose without a mechanical rule. `location_tokens[0]` is weak in the canonical manifest, but "most-specific" is also ambiguous unless the plan defines how code selects it. The synthesis should either define a deterministic query-eligible location convention over `location_tokens` or add an explicit manifest field for the discovery query location; either way, `competitor-discovery.md` must own the rule before `run-ahrefs.ts` implements it. `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`

So my revised position is: adopt Claude's corrections on the SERP mock and toxicity fixtures, keep the existing top-anchor service phrase source, prefer call-site composition for the sent Ahrefs keyword to minimize churn, but require the implementation synthesis to name the stored-vs-sent keyword distinction and to lock a deterministic location-selection rule before advancing to `I-ready`.

## Addendum Log

- 2026-06-08 - Scaffold created during seed import.
- 2026-06-13 - Codex wrote the independent implementation position after planning advanced to I-draft.
- 2026-06-13 - Codex wrote the implementation rebuttal addendum against Claude's independent position.
