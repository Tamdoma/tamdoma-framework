# Planning Brief

Imported from seed: `issues/open/cluster-taxonomy-contract.md`

## User Intent Snapshot

**Requested change** — Make the `cluster_taxonomy` value carry one deterministic, documented meaning across every consumer in a backlink-audit run, align the producer's default shape with what consumers expect, and change competitor discovery to build SERP queries from the rich multi-word service-and-location intent the target's anchors already contain.

**Outcome sought** — One declared cluster-vocabulary value resolves identically in pull-time clustering, analysis-time clustering, and every other precedence consumer; the shipped default is a valid, in-contract value rather than an unspecified one; and discovery surfaces real local competitors instead of generic reference sites.

**Why this matters now** — A live audit run produced two contradictory clustering behaviors from the same manifest value and returned dictionary/social/video domains as "competitors," even though the target's exact-match anchors are rich, locally-qualified service phrases. The signal is correct upstream; the defect is entirely in the value contract and the discovery query derivation.

**Constraints and exclusions** — Keep the precedence explicit and total (do not delete a documented state to paper over the gap). Preserve the existing discovery filtering, dedupe, ranking, and cap logic. Keep this issue independent of the separately-seeded SERP endpoint/response defect that lives in the same discovery subroutine. Exclude one-off remediation of the run that exposed this. The fix must be contract-level and deterministic across targets, not a per-target vocabulary hand-edit.

**Decision trigger** — The planning forks are resolved via the operator grill (see `## Decision Framing`). Approve this brief to advance to implementation planning.

## Scope

In scope (systemic, contract-level):

- The `cluster_taxonomy` precedence contract: one deterministic, documented behavior for **every** value state the system can emit — including the empty-collection default — identical across all precedence consumers. The empty-collection default resolves the same as "omitted": the documented fallback taxonomy fires, so the shipped default produces clusters and discovery works out of the box.
- Producer/consumer shape alignment: the preparation step's default vocabulary must be a valid, in-contract **object** value for the clustering consumer and for the canonical-pull verification contract.
- Single canonical ownership of the precedence rule on `analysis/anchor-cluster-keywords.md`, with every other consumer (`toxicity-tiering.md`, `kit/toxicity-rules/EVALUATION-ORDER.md`, `service-page-coverage.md`, and the competitor-inheritance path) rewritten to cite it rather than restate it.
- The discovery query-derivation rule, so queries carry the cluster's multi-word service phrase **plus a geographic qualifier in the query string itself** instead of collapsing to one token.
- Canonical fixture and verifier updates in this issue (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures), plus a guard/test asserting that the same `cluster_taxonomy` value yields identical cluster assignments across the clustering consumers and that discovery query derivation retains multi-word service-and-location intent.

## Non-Goals

- Repairing or re-running the specific in-flight audit that exposed this (its target pull and spent quota are reusable).
- Hand-authoring a cluster vocabulary for one particular target as a substitute for fixing the contract.
- The separately-seeded SERP endpoint path/response defect, which is a different fault in the same discovery step.
- Changing discovery cluster *selection* (top-five by refdomains), filtering, dedupe, ranking, or cap logic.

## Deliverables

1. A total `cluster_taxonomy` precedence rule on the canonical owner (`analysis/anchor-cluster-keywords.md`) that names the empty-collection state explicitly and resolves it the same as "omitted" → fallback taxonomy.
2. Aligned producer default in `prep/target-resolution.md` so the template/default emits the consumer-expected **object** shape, satisfying `verify-canonical-pull-fixture.py`'s object contract.
3. Reconciled wording across every precedence consumer so each one **cites** the canonical owner rather than restating the rule (`toxicity-tiering.md`, `kit/toxicity-rules/EVALUATION-ORDER.md`, `service-page-coverage.md`, and the competitor-inheritance path in `csv-normalise.md`/`competitor-benchmark.md`).
4. A revised discovery query-derivation rule in `analysis/competitor-discovery.md` step 5 that builds the query from the cluster's multi-word service phrase plus a `location_tokens` geographic qualifier in the query string.
5. Updated canonical fixtures and verifier (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures) plus a guard/test that locks cross-phase determinism and the multi-word location-bearing query derivation, landing green in one coherent change.

## Inputs Reviewed

- Seed report: `issues/open/cluster-taxonomy-contract.md`.
- `issues/config.yaml` grounding config (index, docs, surfaces).
- Live precedence owner, producer, consumers, verification script, and SERP mock fixture (see `## Grounding Anchors`).

## Findings

The seed's three coupled faults are confirmed against the live surfaces, and grounding surfaced material the seed did not capture:

1. **Empty-state determinism (confirmed).** `analysis/anchor-cluster-keywords.md` "Cluster Taxonomy Precedence" enumerates exactly three states — present-non-empty, omitted (→ fallback), present empty-object `{}` (→ no clusters) — and asserts "An empty object is not equivalent to omission." The empty-**array** `[]` shape is not enumerated, so it falls through. One phase resolved `[]` as omitted (fallback fired, clusters present); another resolved it as `{}` (no clusters, blank ids).

2. **Producer/consumer shape disagreement (confirmed, and stronger than seed stated).** `prep/target-resolution.md` step 7 writes the template's `cluster_taxonomy` "empty" grouped with the array-typed token fields (`brand_tokens`, `service_tokens`, ...), i.e. as `[]`. But the canonical contract requires an **object**: `verify-canonical-pull-fixture.py:619-620` fails the run unless `cluster_taxonomy` is a `dict`, while every sibling token field must be a `list` (lines 621-623); `data/csv-normalise.md:70` types it `Record<string, string[]>`. So `cluster_taxonomy` is the one object-shaped field among array-shaped siblings, and the producer default emits the array shape.

3. **Discovery query fidelity (confirmed).** `analysis/competitor-discovery.md` step 5 derives each SERP query as "the highest-frequency anchor token ... tie-break lexicographically," discarding the multi-word, locally-qualified intent the anchors carry. Note: the SERP mock fixture `kit/fixtures/canonical-pull/serp-mocks/top-clusters.json` already encodes two-word `queried_keyword` values ("repair service", "inspection service") but still **no** location qualifier — so the fixture is already richer than step 5's stated rule, and adding a geographic qualifier will change fixture expectations unless the qualifier rides the existing `country` API parameter.

4. **Precedence has more consumers than the seed enumerated (new).** Beyond pull-time/analysis-time clustering and discovery, the same precedence is consumed by `analysis/service-page-coverage.md` (which explicitly cites `anchor-cluster-keywords` as "the canonical owner of the rule"), `analysis/toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` (which use their **own** phrasing — "if `cluster_taxonomy` is empty, emit `null`" — a fourth interpretation that does not reference the three-state rule), and the competitor-inheritance path (`data/csv-normalise.md:163`, `analysis/competitor-benchmark.md:36`). A total fix must reconcile these, or the divergence simply relocates.

## Decision Framing

The three forks were resolved by the operator during the planning grill (2026-06-08):

- **Fork A — empty/default resolution direction → Fall back to default taxonomy.** The empty-collection default normalizes the same as "omitted": the documented fallback taxonomy fires, so the shipped default produces clusters and discovery works out of the box. The precedence stays explicit and total — the empty-collection state is named, not deleted — and is added as a fourth, documented case that maps onto the fallback path rather than the `{}` no-clusters path.

- **Fork B — consumer reconciliation breadth → Single canonical owner.** `analysis/anchor-cluster-keywords.md` is the sole owner of the precedence rule. `toxicity-tiering.md`, `kit/toxicity-rules/EVALUATION-ORDER.md`, `service-page-coverage.md`, and the competitor-inheritance path are rewritten to cite it (removing `toxicity-tiering`'s independent "empty → null" phrasing), so no consumer can silently re-diverge.

- **Fork C — discovery query construction and rollout → Service phrase + location in the query string, fixtures/verifier updated here.** Step 5 builds the query from the cluster's multi-word service phrase with a `location_tokens` geographic qualifier appended into the keyword string itself (so the query reads like a real local search), rather than collapsing to one token or relying only on the `country` parameter. The canonical fixtures and verifier (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures) are updated within this issue so the guard/test lands green in one coherent change.

Open implementation-planning question carried forward (not blocking approval): the exact source of the cluster's "service phrase" (cluster_id label vs. the cluster's anchor residual phrases) and the precise location-token selection/ordering are execution details to settle in `implementation/plan.md`.

## Detailed Checklist

Planning-phase workstreams (execution detail belongs in `implementation/plan.md` once approved):

- [ ] **WS1 — Empty-state contract.** Add the empty-collection state to the precedence as a documented fourth case that resolves like "omitted" → fallback taxonomy, and define the normalization boundary where every emitted shape (`[]`, `{}`, omitted, populated object) maps to one canonical internal state before any consumer reads it.
- [ ] **WS2 — Producer alignment.** Correct the default `cluster_taxonomy` shape emitted by `prep/target-resolution.md` step 7 to the **object** shape so it satisfies the `dict` contract in `verify-canonical-pull-fixture.py` and the consumer precedence.
- [ ] **WS3 — Consumer reconciliation (single owner).** Make `analysis/anchor-cluster-keywords.md` the sole rule owner; rewrite `toxicity-tiering.md`, `kit/toxicity-rules/EVALUATION-ORDER.md`, `service-page-coverage.md`, and the competitor-inheritance path to cite it and drop independent restatements.
- [ ] **WS4 — Discovery query derivation.** Change `competitor-discovery.md` step 5 (and its locked `queried_keyword` semantics) to build the query from the cluster's multi-word service phrase plus a `location_tokens` qualifier in the query string.
- [ ] **WS5 — Guard/test + fixtures.** Add the cross-phase determinism guard and the multi-word location-bearing query assertion; update `serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, and the toxicity fixtures so the change lands green.
- [ ] **WS6 — Preservation checks.** Confirm filtering/dedupe/ranking/cap, the SERP endpoint independence, and the multi-segment-TLD handling are untouched.

## Acceptance Criteria

- The same declared `cluster_taxonomy` value produces identical cluster assignments across all precedence consumers within a run; the empty/default value resolves to the fallback taxonomy in every consumer, with no silent divergence.
- The default vocabulary written by `prep/target-resolution.md` is a valid, in-contract **object** value for the clustering consumer and passes the canonical-pull object-shape verification.
- Competitor discovery builds queries carrying the cluster's multi-word service phrase plus a location qualifier in the query string, and surfaces real competitor candidates (subject to existing filters), not generic reference domains, for targets whose anchors carry that intent.
- The precedence rule is owned solely by `analysis/anchor-cluster-keywords.md` and cited by every other consumer; the contract remains explicit and total.
- Updated fixtures and verifier (`serp-mocks/top-clusters.json`, `verify-canonical-pull-fixture.py`, toxicity fixtures) pass, and the cross-phase determinism guard plus the multi-word query assertion are green.

## Done Means

Planning is done when Forks A, B, and C are resolved, the brief above reflects those decisions, both planning consultant files carry substantive independent positions plus rebuttal addendums, and synthesis has produced an approvable decision in this `plan.md`.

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
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json
- .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json
- .claude/skills/test-audit-backlink-portfolio/SKILL.md

## Doc/Code Tensions

- `analysis/anchor-cluster-keywords.md` "Cluster Taxonomy Precedence" enumerates three states (present-non-empty, omitted → fallback, present empty-object `{}` → no clusters) and does not define the empty-array `[]` shape the producer emits by default; consumers resolve `[]` oppositely. (diverged)
- `prep/target-resolution.md` step 7 writes the template `cluster_taxonomy` "empty" grouped with array-typed token fields (→ `[]`), while `verify-canonical-pull-fixture.py:619-620` requires `cluster_taxonomy` to be a `dict` and `data/csv-normalise.md:70` types it `Record<string, string[]>` (an object). Producer default shape and consumer/verification expected shape disagree. (diverged)
- `analysis/competitor-discovery.md` step 5 derives the SERP query as the highest-frequency single anchor token, while the live anchors carry multi-word locally-qualified phrases; the rule discards available intent. The SERP mock fixture already encodes two-word `queried_keyword` values but no location qualifier, so fixture expectations and the stated rule are themselves out of step. (diverged)
- `analysis/toxicity-tiering.md:126` and `kit/toxicity-rules/EVALUATION-ORDER.md:27` interpret "empty `cluster_taxonomy`" with their own phrasing ("emit `null`") rather than citing the canonical three-state precedence, creating a fourth resolution path the seed did not list. (diverged)

## Addendum Log

- 2026-06-08 — Imported from seed `issues/open/cluster-taxonomy-contract.md`; re-resolved all seed grounding anchors against live surfaces and recorded confirmations/divergences above. Planning grill invoked by operator ("Grill me if needed").
- 2026-06-08 — Planning grill round 1: operator resolved Fork A (empty default → fallback taxonomy), Fork B (single canonical owner), and Fork C (service phrase + location in query string; fixtures/verifier updated in this issue). Sharpened wording integrated into scope, decision framing, deliverables, checklist, and acceptance.
- 2026-06-09: Cross-issue dependency (textual) — the seeded `issues/open/ahrefs-cost-contract.md` also edits `analysis/competitor-discovery.md`, but the **competitor cap** (`discovery_cap: 15` → configurable, default 3), not query derivation. This issue's WS4 edits step 5 (query derivation / `queried_keyword`) of that same file — disjoint sections. Note: `serp-discovery-contract` edits the SERP endpoint block of the same file too, so **three issues touch `competitor-discovery.md`**. No logical conflict; expect merge churn. Coordinate merge order (ahrefs-cost-contract lands the cap; cluster + serp rebase their sections onto it).
