# Implementation Brief

Imported from seed: `issues/open/cluster-taxonomy-contract.md`

## Inherited Intent Snapshot

**Requested change** — Make `cluster_taxonomy` carry one deterministic, documented meaning across every precedence consumer, align the producer default shape with the consumer/verification contract, and rebuild discovery's SERP query from multi-word service-and-location anchor intent.

**Execution outcome sought** — Edited subroutine docs and verification/fixtures such that one declared value resolves identically everywhere, the shipped default is in-contract, and discovery queries preserve multi-word intent.

**Why this implementation matters now** — A live run produced contradictory clustering and returned non-competitor reference domains; the contract and the query-derivation rule are the root cause.

**Constraints and exclusions** — Keep the precedence explicit and total; preserve discovery filtering/dedupe/ranking/cap; keep independent of the separately-seeded SERP endpoint/response defect; no per-target hand-edits; no remediation of the exposing run.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger** — Synthesized and execution-ready once the operator approves this brief to execute. State holds at `I-synth` until that approval.

## Implementation Scope

One coherent, single-owner contract patch landing green in one change: the `cluster_taxonomy` precedence owner gains an `[]`-normalization line; the producer template emits the populated fallback object by reference; the toxicity consumers resolve through the owner; and discovery's query derivation is reconciled across the markdown contract, the executable runner, and the fixtures so the SERP query carries the multi-word service phrase plus a deterministic location qualifier in the keyword string.

The three planning-deferred execution questions are resolved here (see `## Ordered Execution Structure` → "Resolved deferred questions"):

1. **Service-phrase source** — the executable's existing top-exact-match-anchor-by-`links_to_target` derivation (`run-ahrefs.ts:519-534`); reconcile markdown up to it.
2. **Location selection** — an explicit optional `discovery.query_location` manifest field (extends the existing `discovery.*` config object that already carries `discovery.country`), with `location_tokens[0]` as documented fallback, declared in `competitor-discovery.md` before code.
3. **Location placement** — bake the location qualifier into the persisted `queried_keyword` (Fork C's literal contract), not call-site composition.

SERP-mock match key is resolved as cluster-keyed (not a blocker); the canonical toxicity fixtures are already populated (no null→populated flip).

## Non-Goals

- SERP endpoint/response defect (separately seeded `serp-discovery-contract`).
- Discovery cluster selection/filtering/dedupe/ranking/cap changes (the cap is owned by `ahrefs-cost-contract`).
- One-off remediation of the exposing run; per-target vocabulary hand-edits.
- Re-litigating Forks A/B/C — they are operator-locked in `planning/plan.md`.

## Deliverables

1. `analysis/anchor-cluster-keywords.md` — three semantic states preserved verbatim (including "an empty object is not equivalent to omission", `:36-44`); one added normalization line mapping any non-object collection (`[]`) to "omitted" → fallback taxonomy.
2. `prep/target-resolution.md` (steps 7/9) — `cluster_taxonomy` lifted out of the empty-array token-field group and scaffolded as the populated Default Fallback Taxonomy object **by reference** to the owner (no third verbatim copy); step 9 "preserve analyst values" left intact; result passes `verify-canonical-pull-fixture.py`'s `dict` contract (`:619-620`).
3. `analysis/toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` — rewritten to resolve through the owner (`null` only from explicit `{}`); confirming read of `analysis/service-page-coverage.md`; confirmed inheritance in `data/csv-normalise.md` / `analysis/competitor-benchmark.md`.
4. `analysis/competitor-discovery.md` step 5 (`:143`) — query-derivation rule reconciled to the executable (top anchor by `links_to_target`) plus the location-qualifier rule and the `discovery.query_location` selection contract.
5. `scripts/run-ahrefs.ts` — the persisted `queried_keyword` carries the service phrase plus the resolved location qualifier; `serpOverview` sends that location-bearing keyword.
6. Fixtures + verification — `serp-mocks/top-clusters.json` `queried_keyword` values updated to the reconciled phrase+location form; canonical manifest authored with `discovery.query_location`; a `{}` → `Cluster: null` toxicity lock case; the cross-phase determinism guard and the sent-query service-phrase-plus-location assertion.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The one new surface — `discovery.query_location` — extends the existing `manifest.discovery` config object (the same object that already holds `country`, `declared_competitors`, `notes`); it is not a parallel path. Its justification: no existing field carries a discovery query location distinct from the country code, and `location_tokens[0]` is already claimed by the `country` fallback (`run-ahrefs.ts:544`).

## Risks

1. **HIGH — location-token degradation if the selection rule is naive.** The canonical manifest's `location_tokens[0]` is "Metro", weaker than the "Riverside"/"Northside" place names the SERP fixture titles use, and `:544` already binds `location_tokens[0]` to the `country` code fallback. Reusing `location_tokens[0]` for the query location both degrades the query and overloads the country slot. Mitigation: resolve the query location from the explicit `discovery.query_location` field; author it in the canonical fixture; document `location_tokens[0]` only as a last-resort fallback. Lock the sent token with the WS5 query assertion.
2. **MEDIUM — three-issue merge churn on `competitor-discovery.md`.** `ahrefs-cost-contract` edits the cap; `serp-discovery-contract` edits the SERP endpoint block; this issue edits step 5 query derivation — disjoint sections, expect conflicts. Merge order: cost-contract lands the cap first; cluster + serp rebase their sections onto it.
3. **LOW-MEDIUM — over-editing already-correct toxicity fixtures.** The canonical toxicity fixtures are already populated and already pass (`verify-toxicity-and-spam-signals-kits.py`); treating WS3 as a null→populated flip would corrupt correct expected values. Keep WS3 doc-only plus the new `{}`-state lock case, and diff the canonical `toxic-links.csv` Cluster values to prove no change.
4. **LOW — DRY regression in WS2.** Scaffolding a third verbatim copy of the ~40-line taxonomy in the producer template duplicates the owner (`anchor-cluster-keywords.md:46-87`) and the manifest (`manifest.json:55-105`). Reference the owner instead.
5. **LOW — markdown-only or test-only fixes miss a surface.** `run-ahrefs.ts` is the executable that actually sends the query; `verify-canonical-pull-fixture.py` independently simulates discovery ranking from `serp-mocks/top-clusters.json`. The change must land markdown + executable + both verifier lanes together.

## Ordered Execution Structure

**Resolved deferred questions (settle before WS4 code):**

- **Service-phrase source** → keep `groupedTopClusters`'s top-exact-match-anchor-by-`links_to_target` derivation with the `localeCompare` tie-break (`run-ahrefs.ts:519-534`); it already yields a deterministic multi-word phrase. Reconcile the markdown to it; do not invent a `cluster_id`-label or residual-recombination source.
- **Location selection** → add an optional `discovery.query_location` string to the manifest `discovery` object; resolve `queryLocation = manifest.discovery?.query_location ?? manifest.target_site_tokens?.location_tokens?.[0]`. Declare this rule in `competitor-discovery.md` **before** editing `run-ahrefs.ts`. Chosen over a `location_tokens`-index convention because `:544` already binds `location_tokens[0]` to the `country` fallback, so an index convention would corrupt country derivation and re-encode the weak "Metro" token.
- **Location placement** → bake the location qualifier into the persisted `queried_keyword` (`queried_keyword = "${anchor} ${queryLocation}"`), not call-site-only composition. Grounding shows no test asserts a `queried_keyword` value (it appears only as a type annotation at `ahrefs-runner.test.ts:508,547`), it is not a SERP-mock match key, and the cohort `toEqual` assertions cover shapes that carry no `queried_keyword` — so baking churns no assertion, matches Fork C's literal wording, and records the actual sent query for auditability. This avoids introducing a stored-vs-sent keyword distinction the call-site approach would require documenting and maintaining.
- **SERP-mock match key** → confirmed cluster-keyed: `assert_discovery_fixture` ranks `fixture["clusters"]` by `(-refdomains, cluster_id)` and iterates each cluster's `serp` rows, never reading `queried_keyword`; the runner test fetch mock keys on the `serp-overview` URL substring and asserts request count only. Rewriting `queried_keyword` values is safe; the planning WS5 "blocker" is closed.

**WS1 — Owner contract (`analysis/anchor-cluster-keywords.md`).**

- [x] Preserve the three semantic states and the "an empty object is not equivalent to omission" assertion verbatim (`:36-44`).
- [x] Add one normalization line to the precedence list: any non-object collection (notably `[]`) normalizes to "omitted" → fallback taxonomy.
- [x] Confirm the procedure (step 3) and the Verification block stay consistent with three states.

**WS2 — Producer template (`prep/target-resolution.md` steps 7/9).**

- [x] Lift `cluster_taxonomy` out of the empty-array-grouped token-field list in step 7's template write.
- [x] Scaffold it as the populated Default Fallback Taxonomy object **by reference** to the WS1 owner — do not paste a third verbatim copy.
- [x] Leave step 9 ("preserve analyst-provided values") intact.
- [x] Confirm the resulting manifest value is a `dict` per `verify-canonical-pull-fixture.py:619-620` and produces clusters out of the box.

**WS3 — Consumer reconciliation (single owner).**

- [x] Rewrite `toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` from their own "if empty, emit `null`" phrasing to "resolve through the canonical owner; `null` follows only from explicit `{}` no-clusters."
- [x] Confirming read only of `service-page-coverage.md` (already cites the owner) and of the inheritance path in `data/csv-normalise.md:163` / `competitor-benchmark.md:36-40`.
- [x] Add a `{}` → `Cluster: null` lock case to the toxicity fixtures/assertions.
- [x] Do **not** re-author the canonical toxicity fixtures (already populated, already green). Diff canonical `toxic-links.csv` Cluster values to prove no regression.

**WS4 — Discovery derivation (markdown + executable).**

- [x] Rewrite `competitor-discovery.md` step 5 (`:143`): describe the real `links_to_target` anchor derivation, the `discovery.query_location` selection rule and fallback, and the final `queried_keyword` format (service phrase + location qualifier). Retire the stale "highest-frequency single token" wording.
- [x] In `run-ahrefs.ts`: resolve `queryLocation` from `discovery.query_location` with the `location_tokens[0]` fallback (kept distinct from the `country` argument at `:544`); compose the location-bearing `queried_keyword` so the persisted cohort/`source_clusters` value (`:578`, `:634`) and the `serpOverview` keyword (`:554`) both carry it.
- [x] Keep the `country` argument derivation (`:544`) unchanged.

**WS5 — Fixtures + guard/test.**

- [x] Author `discovery.query_location` in the canonical `manifest.json` with a real place token so the canonical run is correct.
- [x] Update the five `queried_keyword` values in `serp-mocks/top-clusters.json` (`:5,15,25,35,45`) to the reconciled phrase+location form (cluster-keyed match — safe).
- [x] Add the cross-phase determinism guard: same `cluster_taxonomy` value → identical cluster assignments across `anchor-cluster-keywords`, `service-page-coverage`, `toxicity-tiering`.
- [x] Add a runner-test assertion that the **sent** SERP keyword carries both the multi-word service phrase and the location qualifier (inspect the recorded `serpOverview` keyword argument).
- [x] Wire the WS3 `{}` → null lock case into `verify-toxicity-and-spam-signals-kits.py`'s fixture set or its sibling fixture.

**WS6 — Preservation checks.**

- [x] Confirm filtering/dedupe/ranking/cap (`competitor-discovery.md:142,144,146-150`) untouched.
- [x] Confirm SERP-endpoint independence from `serp-discovery-contract`.
- [x] Confirm multi-segment-TLD handling (`:116-118`) untouched.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-13
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: I-ready (control-root state at review time)
- Merge readiness: not yet merge-ready
- Summary: Initial QA found the determinism guard too hardcoded; the guard now derives assignments from the canonical taxonomy, compares them to toxicity CSV clusters, and confirms the consumer docs cite `analysis/anchor-cluster-keywords` as owner.

#### Fix Checklist
- [x] Strengthen the cross-phase determinism guard in `verify-canonical-pull-fixture.py` so it derives or compares assignments through the actual `anchor-cluster-keywords`, `service-page-coverage`, and `toxicity-tiering` contract surfaces, rather than comparing two hardcoded maps to the existing toxicity CSV rows.

## Regression Checklist

- [x] `bun run test:ahrefs-env-runner` green (the Bun runner test exercises the `run-ahrefs.ts` edit directly; `package.json:43`). Note: `hooks:typecheck` targets the hooks project (`tsc -p tsconfig.hooks.json`, `package.json:58`) and is **not** the guard for the skill executable.
- [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` green (object-shape `dict` contract + discovery ranking).
- [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py` green (CSV `Cluster` ↔ summary `by_cluster` consistency).
- [x] Canonical `toxic-links.csv` Cluster values unchanged (no-regression diff).
- [x] Cohort `toEqual` assertions in `ahrefs-runner.test.ts` (`:513`, `:549`) still pass after baking location into `queried_keyword`.
- [x] Cross-phase determinism guard green; sent-query phrase+location assertion green.

## Rollout Notes

- **Merge coordination:** three issues edit `competitor-discovery.md` (disjoint sections). Order: `ahrefs-cost-contract` lands the cap first; this issue and `serp-discovery-contract` rebase their sections onto it.
- **Optional two-diff seam (not the default):** the contract fix (WS1–WS3 + WS5 determinism guard) is acceptance-independent from discovery (WS4 + the query assertion) and could land as two reviewable diffs if the operator prefers — the discovery half is where the residual location-regression risk concentrates. The planning brief scopes it as one coherent change, so single-diff is the default.

## Done Means

Execution is done when one coherent green change lands: the same declared `cluster_taxonomy` value resolves to identical cluster assignments across all precedence consumers; the producer default is the populated in-contract object; toxicity emits `Cluster: null` only from explicit `{}`; the discovery query carries the multi-word service phrase plus the location qualifier in the keyword string from the executable; and the three verification lanes plus the new determinism and query assertions are green with no canonical-fixture regression.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md
- .claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/EVALUATION-ORDER.md
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py
- .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/toxic-links.csv
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/toxicity-tiering-fixtures.json
- package.json

## Doc/Code Tensions

- `analysis/competitor-discovery.md:143` ("highest-frequency anchor token") diverges from the executable `groupedTopClusters` derivation (top anchor by `links_to_target`, `run-ahrefs.ts:519-534`); neither carries location in the keyword string. Resolution: reconcile markdown to the executable derivation and add the location qualifier across markdown + executable + fixtures. (diverged)
- `run-ahrefs.ts:544` binds `manifest.target_site_tokens.location_tokens[0]` to the `country` fallback, so `location_tokens[0]` cannot double as the discovery query location without corrupting the country code. Resolution: select the query location from an explicit `discovery.query_location` field (existing `discovery.*` config pattern), `location_tokens[0]` as documented fallback only. (confirmed)
- `queried_keyword` is never value-asserted in `ahrefs-runner.test.ts` (type annotation only at `:508,547`; cohort `toEqual` at `:513,549` cover shapes with no `queried_keyword`; `serp-overview` requests count-asserted at `:510`), and it is not a SERP-mock match key in `verify-canonical-pull-fixture.py`'s `assert_discovery_fixture` (cluster-keyed) or the runner fetch mock (URL-substring keyed). Resolution: baking location into `queried_keyword` is churn-free; the planning WS5 match-key "blocker" is closed as cluster-keyed. (confirmed)
- The canonical toxicity fixtures (`toxicity-tiering-fixtures.json`, `raw/toxic-links.csv`) are already populated and already pass `verify-toxicity-and-spam-signals-kits.py`; the planning brief's "fixtures flip null→populated" wording describes real-run behavior, not these canonical fixtures. Resolution: WS3 keeps them green, adds a `{}` → `Cluster: null` lock case, and diffs the canonical Cluster values to prove no regression. (confirmed)
- `prep/target-resolution.md` step 7 writes `cluster_taxonomy` grouped with empty array-typed token fields (`[]`), while `verify-canonical-pull-fixture.py:619-620` requires a `dict` and `manifest.json:55-105` already ships the populated fallback object. Resolution: restore the producer template to the populated object by reference to the owner. (diverged)
- `analysis/toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` interpret "empty `cluster_taxonomy`" with their own "emit `null`" phrasing rather than citing the canonical three-state precedence. Resolution: resolve through the owner; `null` only from `{}`. (diverged)

## Addendum Log

- 2026-06-08 — Scaffold created during seed import. Held pending planning approval.
- 2026-06-13 — Implementation synthesis: merged both implementation consultant independent positions plus both rebuttal addendums into this execution brief. Both consultants converged on owner-first ordering, populated-default producer by reference, toxicity as a doc behavior change with already-correct canonical fixtures, top-anchor service phrase, and reuse of the existing runner test + Python verifiers. Judge-resolved the one genuine fork (location placement) to bake-into-`queried_keyword` on evidence (no test asserts a `queried_keyword` value; the consultants crossed positions in rebuttal, so resolved authorship-blind). Resolved the deferred location-selection mechanism to an explicit `discovery.query_location` field after confirming `run-ahrefs.ts:544` binds `location_tokens[0]` to the `country` fallback. Closed the SERP-mock match-key item (cluster-keyed) and corrected the toxicity "flip" framing (canonical fixtures stay populated; add a `{}`→null lock case). No operator-level fork remained.
- 2026-06-13 — Review - Codex; checked by agent: Codex; checker LLM: GPT-5 Codex session; addendum authored by: Codex. QA review found the implementation mostly compliant and all listed verification commands green, but kept WS5/review open because `assert_cluster_taxonomy_determinism` compares hardcoded expected maps instead of proving identical assignments through the actual consumer paths.
- 2026-06-13 — Codex fixed the QA finding by strengthening `assert_cluster_taxonomy_determinism` and rerunning the affected verification lanes.
