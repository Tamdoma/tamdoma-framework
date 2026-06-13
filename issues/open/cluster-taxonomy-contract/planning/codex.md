# Position

Codex supports the planning direction, with one contract clarification that should be treated as implementation-planning critical: the issue must preserve two separate meanings, "default should work" and "operator explicitly declared no clusters." The live canonical owner currently gives `{}` the explicit no-clusters meaning, while omitted `cluster_taxonomy` triggers the fallback taxonomy; the producer/default gap is that `prep/target-resolution.md` describes `cluster_taxonomy` as an empty template field alongside array-typed token fields even though the canonical fixture verifier requires `cluster_taxonomy` to be an object. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`

The safest plan is not to make every empty object mean fallback. That would remove the documented no-clusters state and make the contract less total. Instead, keep `analysis/anchor-cluster-keywords.md` as the owner, preserve `{}` as the explicit no-clusters value, and repair the shipped default by ensuring the producer emits either an omitted field at the vocabulary-template boundary or, preferably for the existing verifier, the documented fallback taxonomy as a valid non-empty object before consumers see it. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`

The consumer reconciliation scope is correct. `service-page-coverage.md` already cites `analysis/anchor-cluster-keywords.md` as the canonical owner, but `toxicity-tiering.md` and `kit/toxicity-rules/EVALUATION-ORDER.md` still restate an independent "empty means null" rule; those should be changed to cite the owner instead of maintaining their own precedence vocabulary. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`; `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/EVALUATION-ORDER.md`

The discovery-query change is also justified. `competitor-discovery.md` still says to choose the highest-frequency anchor token as `queried_keyword`, while the fixture already expects multi-word queried keywords and the live API contract also carries `country` separately. The issue should update the rule and fixture together so `queried_keyword` captures service phrase plus a deterministic location qualifier, while leaving cluster selection, filtering, dedupe, rank assignment, endpoint shape, and discovery caps alone. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/serp-mocks/top-clusters.json`

# Recommended Direction

Proceed to implementation planning with a single-owner contract centered on `analysis/anchor-cluster-keywords.md`.

The implementation plan should require these decisions:

1. Preserve `cluster_taxonomy: {}` as explicit no-clusters unless the user intentionally overturns that documented state.
2. Make the shipped/default producer path produce fallback clustering without relying on an invalid `[]` shape. The cleanest verifier-aligned route is to write the documented fallback taxonomy as the default object value.
3. Treat any legacy `[]` encountered at the boundary as a contract-migration case that resolves to fallback, then remove that shape from newly emitted templates.
4. Rewrite downstream consumers to cite the canonical owner rather than restating empty-value behavior.
5. Change `queried_keyword` derivation to use the cluster service phrase plus a deterministic `location_tokens` qualifier in the keyword string, without changing the SERP endpoint, filters, dedupe, ranking, or cap behavior.

# Risks

- The current planning brief says "empty/default resolves to fallback" in a way that could be implemented as `{}` now means fallback. That would silently delete the explicit no-clusters state and contradict the existing canonical owner.
- Updating `competitor-discovery.md` is merge-sensitive because other active issues also touch separate parts of that file; implementation should keep this issue's edits narrowly on query derivation and `queried_keyword` fixture semantics.
- Toxicity has two contract surfaces, the subroutine doc and the kit evaluation-order doc. Updating only one would leave a second divergent consumer in place.
- If the fixture is updated only to add location-bearing strings but the verifier does not assert them, the regression can return later as a prose-only contract drift.

# Simpler Alternative

The simpler acceptable alternative is to scope this issue to documentation and fixture contracts only: update `analysis/anchor-cluster-keywords.md`, `prep/target-resolution.md`, the consumer citations, `competitor-discovery.md`, and the verifier fixtures without introducing a new shared helper. That fits the current framework because these surfaces are markdown-contract driven and the verifier already simulates the relevant canonical-pull behavior.

Do not add a parallel precedence abstraction unless implementation finds duplicated executable logic that cannot be kept deterministic through the existing owner-plus-citation pattern.

# Checklist

- [ ] Confirm `analysis/anchor-cluster-keywords.md` remains the sole precedence owner and names every state: populated object, omitted/default fallback, legacy `[]` fallback migration, and explicit `{}` no-clusters.
- [ ] Update `prep/target-resolution.md` so newly written template/default vocabulary no longer emits invalid array-shaped `cluster_taxonomy`.
- [ ] Align `verify-canonical-pull-fixture.py` and canonical fixtures so `cluster_taxonomy` remains an object and the default path produces clusters.
- [ ] Rewrite `toxicity-tiering.md` and `kit/toxicity-rules/EVALUATION-ORDER.md` to cite the canonical owner instead of carrying independent empty-value semantics.
- [ ] Keep `service-page-coverage.md` on the existing citation pattern and only adjust wording if the owner state names change.
- [ ] Keep `csv-normalise.md` and `competitor-benchmark.md` on inherited `cluster_taxonomy` semantics; do not introduce separate competitor-specific precedence.
- [ ] Update `competitor-discovery.md` step 5 so `queried_keyword` derives from a multi-word service phrase plus deterministic `location_tokens` text.
- [ ] Update `serp-mocks/top-clusters.json` and verifier assertions so the expected queried keywords include the service phrase and location qualifier.
- [ ] Verify existing filter, dedupe, ranking, cap, endpoint, and country-parameter behavior remain unchanged.

## Rebuttal Addendum

Pending rebuttal against the peer's independent position.

## Addendum Log

- 2026-06-08 - Scaffold created during seed import.
- 2026-06-13 - Codex wrote the independent planning position from `planning/plan.md` and live grounding surfaces without reading `planning/claude.md`.
