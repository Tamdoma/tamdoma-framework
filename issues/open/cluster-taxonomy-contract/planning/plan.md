# Planning Brief

Imported from seed: `issues/open/cluster-taxonomy-contract.md`

## User Intent Snapshot

**Requested change** — Make the `cluster_taxonomy` value carry one deterministic, documented meaning across every consumer in a backlink-audit run, align the producer's default shape with what consumers expect, and change competitor discovery to build SERP queries from the rich multi-word service-and-location intent the target's anchors already contain.

**Outcome sought** — One declared cluster-vocabulary value resolves identically in pull-time clustering, analysis-time clustering, and every other precedence consumer; the shipped default is a valid, in-contract value rather than an unspecified one; and discovery surfaces real local competitors instead of generic reference sites.

**Why this matters now** — A live audit run produced two contradictory clustering behaviors from the same manifest value and returned dictionary/social/video domains as "competitors," even though the target's exact-match anchors are rich, locally-qualified service phrases. The signal is correct upstream; the defect is entirely in the value contract and the discovery query derivation.

**Constraints and exclusions** — Keep the precedence explicit and total (do not delete a documented state to paper over the gap). Preserve the existing discovery filtering, dedupe, ranking, and cap logic. Keep this issue independent of the separately-seeded SERP endpoint/response defect that lives in the same discovery subroutine. Exclude one-off remediation of the run that exposed this. The fix must be contract-level and deterministic across targets, not a per-target vocabulary hand-edit.

**Decision trigger** — The planning forks are resolved (see `## Decision`). Approve this brief to advance to implementation planning.

## Scope

In scope (systemic, contract-level):

- The `cluster_taxonomy` precedence contract: one deterministic, documented behavior for **every** value state the system can emit, identical across all precedence consumers. The contract keeps **three semantic states** — populated object, omitted (→ documented fallback taxonomy), and explicit empty object `{}` (→ no clusters) — and adds one **input-normalization rule**: any non-object collection (notably an empty array `[]`) is normalized to "omitted" and fires the fallback. The shipped default is a *populated* object, so clustering and discovery work out of the box.
- Producer/consumer shape alignment: the preparation step's default vocabulary must be the valid, in-contract **populated object** (the documented fallback taxonomy), not an empty array, satisfying the clustering consumer and the canonical-pull verification contract.
- Single canonical ownership of the precedence rule on `analysis/anchor-cluster-keywords.md`, with every other consumer (`toxicity-tiering.md`, `kit/toxicity-rules/EVALUATION-ORDER.md`, `service-page-coverage.md`, and the competitor-inheritance path) reconciled to cite it rather than restate it.
- The discovery query-derivation rule, so queries carry the cluster's multi-word service phrase **plus a geographic qualifier in the query string itself** instead of collapsing to one token — reconciled across the markdown contract, the **executable runner** that actually builds the query, and the fixtures.
- Canonical fixture and verifier updates in this issue (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures), plus a guard/test asserting that the same `cluster_taxonomy` value yields identical cluster assignments across the clustering consumers and that discovery query derivation retains multi-word service-and-location intent.

## Non-Goals

- Repairing or re-running the specific in-flight audit that exposed this (its target pull and spent quota are reusable).
- Hand-authoring a cluster vocabulary for one particular target as a substitute for fixing the contract.
- The separately-seeded SERP endpoint path/response defect, which is a different fault in the same discovery step.
- Changing discovery cluster *selection* (top-five by refdomains), filtering, dedupe, ranking, or cap logic.

## Deliverables

1. A total `cluster_taxonomy` precedence rule on the canonical owner (`analysis/anchor-cluster-keywords.md`): the three semantic states preserved verbatim (including "an empty object is not equivalent to omission"), plus one named normalization line mapping any non-object collection (`[]`) to "omitted" → fallback taxonomy.
2. Aligned producer default in `prep/target-resolution.md` so the template/default emits the **populated** fallback-taxonomy object (sourced by reference to the canonical owner, not a third verbatim copy), satisfying `verify-canonical-pull-fixture.py`'s object (`dict`) contract.
3. Reconciled wording across every precedence consumer so each one **cites** the canonical owner rather than restating the rule — including the behavior-correcting rewrite of `toxicity-tiering.md` and `kit/toxicity-rules/EVALUATION-ORDER.md` (null follows only from the `{}` no-clusters state), a confirming read of `service-page-coverage.md`, and confirmation of the competitor-inheritance path in `csv-normalise.md`/`competitor-benchmark.md`.
4. A revised discovery query-derivation rule applied to **both** surfaces that derive the query: `analysis/competitor-discovery.md` step 5 (the markdown contract) **and** `scripts/run-ahrefs.ts` `groupedTopClusters` plus the `serpOverview` call site (the executable), so the query carries the cluster's multi-word service phrase plus a `location_tokens` qualifier in the keyword string — closing the pre-existing markdown/executable derivation divergence at the same time.
5. Updated canonical fixtures and verifier (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures) plus a guard/test that locks cross-phase determinism and the multi-word location-bearing query derivation, landing green in one coherent change.

## Inputs Reviewed

- Seed report: `issues/open/cluster-taxonomy-contract.md`.
- `issues/config.yaml` grounding config (index, docs, surfaces).
- Live precedence owner, producer, consumers, verification script, SERP mock fixture, canonical manifest, and the executable Ahrefs runner (see `## Grounding Anchors`).
- Both consultant positions and rebuttal addendums, including the operator-requested deeper-debate round (`planning/claude.md`, `planning/codex.md`).

## Findings

The seed's three coupled faults are confirmed against the live surfaces, and grounding surfaced material the seed did not capture:

1. **Empty-state determinism (confirmed).** `analysis/anchor-cluster-keywords.md` "Cluster Taxonomy Precedence" enumerates exactly three states — present-non-empty, omitted (→ fallback), present empty-object `{}` (→ no clusters) — and asserts "An empty object is not equivalent to omission." The empty-**array** `[]` shape is not enumerated, so it falls through. One phase resolved `[]` as omitted (fallback fired, clusters present); another resolved it as `{}` (no clusters, blank ids).

2. **Producer/consumer shape disagreement (confirmed, and the default is *populated*, not empty).** `prep/target-resolution.md` step 7 writes the template's `cluster_taxonomy` "empty" grouped with the array-typed token fields (`brand_tokens`, `service_tokens`, ...), i.e. as `[]`. But the canonical contract requires an **object**: `verify-canonical-pull-fixture.py:619-620` fails the run unless `cluster_taxonomy` is a `dict`, while every sibling token field must be a `list` (lines 621-623); `data/csv-normalise.md:70` types it `Record<string, string[]>`. Decisively, the canonical manifest already ships the in-contract default as a **populated** Title-Case object that is verbatim the Default Fallback Taxonomy (`kit/fixtures/canonical-pull/manifest.json:55-105`, equal to `analysis/anchor-cluster-keywords.md:46-87`). So the fix is to restore the producer to the populated object the fixture already encodes — not to invent a new empty-default meaning.

3. **Discovery query fidelity (confirmed).** `analysis/competitor-discovery.md` step 5 derives each SERP query as "the highest-frequency anchor token ... tie-break lexicographically," discarding the multi-word, locally-qualified intent the anchors carry. The SERP mock fixture `kit/fixtures/canonical-pull/serp-mocks/top-clusters.json` already encodes two-word `queried_keyword` values ("repair service", "inspection service") but **no** location qualifier — so the fixture is already richer than step 5's stated rule, and adding a geographic qualifier into the keyword string will change fixture expectations.

4. **Precedence has more consumers than the seed enumerated (new).** Beyond pull-time/analysis-time clustering and discovery, the same precedence is consumed by `analysis/service-page-coverage.md` (which explicitly cites `anchor-cluster-keywords` as "the canonical owner of the rule"), `analysis/toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` (which use their **own** phrasing — "if `cluster_taxonomy` is empty, emit `null`" — a fourth interpretation that does not reference the three-state rule), and the competitor-inheritance path (`data/csv-normalise.md:163`, `analysis/competitor-benchmark.md:36`). A total fix must reconcile these, or the divergence simply relocates.

5. **The discovery query derivation lives in an executable, and that executable already diverges from the markdown (new, from the deeper-debate round).** The query is not built only in the markdown subroutine. `scripts/run-ahrefs.ts` `groupedTopClusters` derives each cluster's `queried_keyword` as the single top anchor by `links_to_target` with a lexicographic tie-break (`scripts/run-ahrefs.ts:519-534`), and the discovery call sends that bare string to `serpOverview` with location carried only in a separate `country` argument defaulted to `location_tokens[0]` (`scripts/run-ahrefs.ts:544`, `:554`). This means (a) the markdown rule ("highest-frequency token") and the executable rule ("top anchor by `links_to_target`") **already disagree** on the *current* derivation — a second instance of the exact doc/code split this issue exists to close — and (b) Fork C's "location in the query string" cannot be satisfied by editing markdown and fixtures alone; the executable that actually sends the query must change too, or resolved Fork C ships as prose-only drift.

## Judge Synthesis

Two independent passes read the same brief without reading each other and landed on the same contract; the operator-requested deeper round then converged the one remaining difference and added a scope discovery. Weighed through the six planning lenses and host-codebase fit, there is **no decision fork that needs operator escalation** — the merged direction is unanimous and the brief is approvable. The synthesis judgments:

- **Realize Fork A through a populated-default producer, not a new empty-collection meaning.** The brief's original "added as a fourth, documented case" wording is internally contradictory: once the producer emits objects, the only empty object is `{}`, which already, deliberately, means "no clusters" (`analysis/anchor-cluster-keywords.md:42-44`) and is required to stay (the "do not delete a documented state" constraint), while the verifier requires a `dict` (`verify-canonical-pull-fixture.py:619`). Both consultants independently rejected the fourth-case reading. The canonical manifest settles it: the in-contract default is already the populated fallback object (`manifest.json:55-105`), so WS2 is *restoration*, not a new default the operator must bless. The contract stays **three semantic states**; `[]` is handled by a named input-normalization rule, not a fourth state. The brief's "fourth case" phrasing is retired.

- **Name the `[]` → omitted rule in the owner, not only at the boundary.** Removing `[]` from the producer (WS2) means no in-contract surface emits it after the fix, but if `[]` → fallback lives only as an undocumented migration, the precedence is not total against a future producer regression that re-emits `[]`. Both positions converged that the owner must name any non-object collection as normalized-to-omitted, honoring "keep the precedence explicit and total."

- **Single owner stands; toxicity reconciliation is a behavior change.** `analysis/anchor-cluster-keywords.md` is the sole rule owner. `toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` must resolve through it (null only as a consequence of `{}`), which is a real behavior change — today's buggy `[]` default makes toxicity emit `Cluster: null` for every row; after the populated default it assigns real clusters, so toxicity fixtures flip null→populated. `service-page-coverage.md` already defers to the owner under a three-state design and needs at most a confirming read. The competitor-inheritance path (`csv-normalise.md`, `competitor-benchmark.md`) is inheritance, not a restated rule.

- **Discovery is a documentation-, fixture-, *and* executable* change.** The deeper round's real yield: the query derivation lives in `scripts/run-ahrefs.ts`, which both diverges from the markdown today (Finding 5a) and carries location only in `country`, not the keyword string (Finding 5b). So WS4/WS5 must add `run-ahrefs.ts` as a first-class target, and the merged plan reconciles markdown rule + executable derivation + fixtures as one coherent change.

- **Three items are deferred to implementation, not planning forks.** (a) the cluster's "service phrase" source (cluster_id label vs. anchor residual phrases — the fixture shows `cluster_id` `core-service` already diverges from `queried_keyword` `core service`); (b) `location_tokens` selection/ordering (the fixture's `location_tokens[0]` is "Metro", weaker than the "Riverside"/"Northside" place names the fixture SERP titles actually use — a naive `location_tokens[0]` pick can *degrade* discovery, the one way this change can regress); and (c) confirming whether the SERP mock is keyed by `cluster_id` or by the `queried_keyword` string — now a **blocker** for WS5, because the runner builds the keyword in code and the verifier matches against the mock, so the match key decides whether the new location-bearing keyword can hit the mock at all.

## Decision

Approvable. Proceed to implementation planning on a single-owner, three-semantic-state contract realized by a populated-default producer, with discovery reconciled across markdown, executable, and fixtures. No operator escalation required.

- **Fork A — empty/default resolution → populated-default producer + `[]`-normalization.** Restore `prep/target-resolution.md`'s default to the populated fallback-taxonomy object the canonical manifest already ships. Keep the three semantic states in the owner; add one normalization line mapping any non-object collection (`[]`) to "omitted" → fallback. Preserve `{}` = "no clusters" verbatim. (Retires the brief's earlier "fourth documented case" wording, which both consultants flagged as contradictory.)

- **Fork B — consumer reconciliation → single canonical owner.** `analysis/anchor-cluster-keywords.md` is the sole owner. Rewrite `toxicity-tiering.md` and `kit/toxicity-rules/EVALUATION-ORDER.md` to resolve through it (null only from `{}`) — a behavior change, with toxicity fixtures updated. `service-page-coverage.md` gets a confirming read; the competitor-inheritance path is confirmed to inherit the now-populated taxonomy.

- **Fork C — discovery query → service phrase + location in the keyword string, across markdown *and* executable.** Change `analysis/competitor-discovery.md` step 5 and `scripts/run-ahrefs.ts` (`groupedTopClusters` + `serpOverview` call) so `queried_keyword` carries the multi-word service phrase plus a `location_tokens` qualifier in the keyword string, reconciling the pre-existing markdown/executable derivation divergence. Update fixtures/verifier in this issue.

Carried into `implementation/plan.md` (execution details, not approval blockers): service-phrase source; `location_tokens` selection/ordering; and the SERP-mock match-key confirmation (blocker for the WS5 keyword rewrite).

## Detailed Checklist

Planning-phase workstreams (execution detail belongs in `implementation/plan.md` once approved):

- [ ] **WS1 — Empty-state contract.** In `analysis/anchor-cluster-keywords.md`: keep the three semantic states and preserve the "an empty object is not equivalent to omission" assertion verbatim; add one normalization line mapping any non-object collection (`[]`) to "omitted" → fallback taxonomy. Confirm the procedure (step 3) and Verification block stay consistent with three states.
- [ ] **WS2 — Producer alignment.** In `prep/target-resolution.md` steps 7/9: scaffold `cluster_taxonomy` as the **populated** Default Fallback Taxonomy object, lifted out of the empty-array-grouped field list and sourced *by reference* to the canonical owner (no third verbatim copy). Verify the resulting manifest value passes the `dict` contract in `verify-canonical-pull-fixture.py:619-620` and produces clusters out of the box.
- [ ] **WS3 — Consumer reconciliation (single owner).** Rewrite `toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` to resolve via the canonical precedence (null only from the `{}` state) — a behavior change. Confirm `service-page-coverage.md:119,146` still reads correctly under three states (confirming read, not a rewrite). Confirm `data/csv-normalise.md:163` / `competitor-benchmark.md:36-40` inheritance carries the populated taxonomy.
- [ ] **WS4 — Discovery query derivation (markdown + executable).** Rewrite `analysis/competitor-discovery.md` step 5 (`:143`) and change `scripts/run-ahrefs.ts` `groupedTopClusters` (`:519-534`) plus the `serpOverview` call site (`:554`) so `queried_keyword` carries the multi-word service phrase + `location_tokens` qualifier in the keyword string. Reconcile the pre-existing markdown ("highest-frequency token") vs. executable (`links_to_target`) derivation divergence. Record the deferred execution questions (service-phrase source; location-token selection/ordering) in `implementation/plan.md`. Verify disjointness from the step-4 freeze guard (`:142`) and the `serp-discovery-contract` endpoint block.
- [ ] **WS5 — Guard/test + fixtures.** Confirm the SERP-mock match key (`cluster_id` vs. `queried_keyword` string) **before** rewriting keywords — this gates whether the runner's new keyword can hit the mock. Update the five `queried_keyword` values in `serp-mocks/top-clusters.json:5,15,25,35,45`; update `verify-canonical-pull-fixture.py` (query-derivation assertion, if tightened) and the toxicity fixtures whose `Cluster` column flips null→populated. Add the cross-phase determinism guard (same `cluster_taxonomy` value → identical cluster assignments across `anchor-cluster-keywords`, `service-page-coverage`, `toxicity-tiering`) and the multi-word-plus-location query assertion.
- [ ] **WS6 — Preservation checks.** Confirm filtering/dedupe/ranking/cap (`competitor-discovery.md:142,144,146-150`), SERP-endpoint independence from `serp-discovery-contract`, and multi-segment-TLD handling (`:116-118`) are untouched.

## Acceptance Criteria

- The same declared `cluster_taxonomy` value produces identical cluster assignments across all precedence consumers within a run; the populated default resolves to real clusters and a stray `[]` resolves to the fallback in every consumer, with no silent divergence.
- The default vocabulary written by `prep/target-resolution.md` is the valid, in-contract **populated object** and passes the canonical-pull object-shape (`dict`) verification.
- Competitor discovery builds queries carrying the cluster's multi-word service phrase plus a location qualifier **in the keyword string** — in the executable runner, not only the markdown — and surfaces real competitor candidates (subject to existing filters), not generic reference domains, for targets whose anchors carry that intent.
- The precedence rule is owned solely by `analysis/anchor-cluster-keywords.md` and cited by every other consumer; the contract keeps three semantic states plus the named `[]`-normalization rule and remains explicit and total.
- The markdown derivation rule, the executable derivation in `scripts/run-ahrefs.ts`, and the SERP fixtures agree on one query-derivation contract.
- Updated fixtures and verifier (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures) pass, and the cross-phase determinism guard plus the multi-word query assertion are green.

## Done Means

Planning is done when Forks A, B, and C are resolved (they are), the brief above reflects the merged decision, both planning consultant files carry substantive independent positions plus rebuttal addendums (they do, including the operator-requested deeper round), and this `plan.md` carries an approvable decision. Approve to advance to implementation planning.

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
- .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json
- .claude/skills/test-audit-backlink-portfolio/SKILL.md

## Doc/Code Tensions

- `analysis/anchor-cluster-keywords.md` "Cluster Taxonomy Precedence" enumerates three states (present-non-empty, omitted → fallback, present empty-object `{}` → no clusters) and does not define the empty-array `[]` shape the producer emits by default; consumers resolve `[]` oppositely. Resolution: add a named `[]`-→omitted normalization line in the owner. (diverged)
- `prep/target-resolution.md` step 7 writes the template `cluster_taxonomy` "empty" grouped with array-typed token fields (→ `[]`), while `verify-canonical-pull-fixture.py:619-620` requires a `dict`, `data/csv-normalise.md:70` types it `Record<string, string[]>`, and `kit/fixtures/canonical-pull/manifest.json:55-105` already ships the populated fallback object as the default. Producer default shape disagrees with the consumer/verification/fixture expected shape. Resolution: restore the producer to the populated object. (diverged)
- `analysis/competitor-discovery.md` step 5 derives the SERP query as the highest-frequency single anchor token, while the live anchors carry multi-word locally-qualified phrases and the SERP mock fixture already encodes two-word `queried_keyword` values (but no location qualifier). The stated rule, the live intent, and the fixture are out of step. (diverged)
- `analysis/competitor-discovery.md:143` ("highest-frequency anchor token, tie-break lexicographically") disagrees with the executable derivation in `scripts/run-ahrefs.ts:519-534`, which picks the top anchor by `links_to_target` with a lexicographic tie-break and sends it to `serpOverview` with location only in the `country` argument (`:544`, `:554`). The markdown contract and the code that actually runs the query already diverge on the current rule, and neither carries location in the keyword string. Resolution: reconcile markdown, executable, and fixtures as one change. (diverged)
- `analysis/toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` interpret "empty `cluster_taxonomy`" with their own phrasing ("emit `null`") rather than citing the canonical three-state precedence, creating a fourth resolution path the seed did not list. Resolution: resolve through the owner; null only from `{}`. (diverged)

## Addendum Log

- 2026-06-08 — Imported from seed `issues/open/cluster-taxonomy-contract.md`; re-resolved all seed grounding anchors against live surfaces and recorded confirmations/divergences above. Planning grill invoked by operator ("Grill me if needed").
- 2026-06-08 — Planning grill round 1: operator resolved Fork A (empty default → fallback taxonomy), Fork B (single canonical owner), and Fork C (service phrase + location in query string; fixtures/verifier updated in this issue). Sharpened wording integrated into scope, decision framing, deliverables, checklist, and acceptance.
- 2026-06-09: Cross-issue dependency (textual) — the seeded `issues/open/ahrefs-cost-contract.md` also edits `analysis/competitor-discovery.md`, but the **competitor cap** (`discovery_cap: 15` → configurable, default 3), not query derivation. This issue's WS4 edits step 5 (query derivation / `queried_keyword`) of that same file — disjoint sections. Note: `serp-discovery-contract` edits the SERP endpoint block of the same file too, so **three issues touch `competitor-discovery.md`**. No logical conflict; expect merge churn. Coordinate merge order (ahrefs-cost-contract lands the cap; cluster + serp rebase their sections onto it).
- 2026-06-13 — Planning synthesis: merged both consultant independent positions plus both rebuttal addendums (including the operator-requested deeper-debate round) into this brief. No operator-level fork remained. Realization of Fork A sharpened to a populated-default producer + named `[]`-normalization (three semantic states, retiring the "fourth case" wording both consultants flagged as contradictory). Toxicity reconciliation recorded as a behavior change. Scope expanded: `scripts/run-ahrefs.ts` added to WS4/WS5 as the executable query-derivation target, and the pre-existing markdown-vs-executable derivation divergence recorded under Doc/Code Tensions. Three execution questions deferred to implementation (service-phrase source; location-token selection/ordering; SERP-mock match-key blocker).
