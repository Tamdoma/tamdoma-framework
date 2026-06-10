# Position

Codex supports changing the Ahrefs API-mode contract before any implementation work edits the pull leaves. The current shape is not just expensive; it encodes the wrong invariant for a per-row billed API: target safety analysis and competitor benchmarking are different jobs and should not share one maximum-data query shape.

The lowest-complexity fit is to keep the existing endpoint leaves and the existing `CompetitorInvocationContext`, then make query shape a function of pull scope inside the current runner and REST helper. The code already carries `pull_scope: "target" | "competitor"` through competitor dispatch, but `pullEndpoint()` calls the same `client.backlinks(target)`, `client.anchors(target)`, and `client.referringDomains(target)` methods for both scopes, so the implementation target should be parameterized query construction rather than new competitor-only leaves. `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

The planning brief should resolve "bounded" as a scope-specific data contract:

- Competitor pulls should be capped, authority-ranked, per-domain deduped, and field trimmed.
- Target pulls should be deeper and safety-oriented, but still bounded and itemized.
- Preflight should project the planned pull cost before paid pulls run, and actual pull line items should reconcile against that projection.

# Recommended Direction

Use one shared Ahrefs pull pipeline with explicit scope-specific query profiles.

For competitor backlinks, use `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, a default `limit=100`, and a trimmed `select` set that keeps identity, anchor, link attributes, `is_spam`, DR, UR, and first/last seen fields, but drops `traffic` and snippets. Competitor-scope findings never enter the disavow candidate pool, while `analysis/competitor-benchmark` is driven by anchor distributions and competitor `BacklinkPull` values rather than snippet context, so competitor pulls should optimize for benchmark shape over target-grade forensic depth. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`

For target backlinks, avoid a single hidden hard cap. Use explicit bounded slices that merge into the existing `backlinks.csv` header: a safety slice for low-authority, spam, recent, or otherwise risky rows that keeps the expensive target-only evidence fields, and a smaller authority/context slice for representative coverage. Each slice should have its own configured limit, order/filter rule, manifest projection, and actual-cost line item, so target truncation is visible rather than silent. The target-only toxicity contract depends on the target `BacklinkPull`, `body_scrape_sentinels`, and in-window rows, while disavow rendering requires target-scope corroboration from toxicity, Ahrefs spam signals, and/or patent topicality; that is the reason target scope deserves more evidence than competitor scope. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md`

Keep discovery broad enough to choose good competitors, then cap expensive pulls. Discovery's current 5 clusters x 3 SERP candidates produces at most 15 pre-dedupe candidates, but the major spend comes later when all three endpoint pulls fan out per competitor. Preserve discovery breadth, add a default `competitor_pull_cap: 3`, sort/select the capped competitors deterministically after dedupe, and record excluded competitors under `manifest.discovery` so the operator can see what was not pulled. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

Make arithmetic projection the blocking preflight contract. `prep/ahrefs-credentials-doctor` should remain a limits-and-usage check, not a data-pull probe, because its current contract explicitly avoids anchors, refdomains, backlinks, competitor, SERP, and Site Explorer data-pull endpoints. `phases/whole-skill-setup` should build a per-pull projection from the resolved query profiles, row caps, selected field costs, request minimums, discovery cost allowance, and competitor pull cap, persist it as `manifest.projected_quota_cost` plus `manifest.projected_pulls[]`, pass that projected value as `min_quota_threshold`, and write the projected number into the checkpoint log. `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

Do not make a free-target header probe the primary gate in this issue. The seed is right that Ahrefs exposes cost headers, but the host contract currently has an explicit no-data-pull preflight doctor and no runner operation for projected data queries. A price-table projection is deterministic, offline-testable, and enough to stop the 800k-unit failure mode; actual `x-api-units-cost-total-actual` reconciliation already exists through `recordCost()` and should be extended rather than replaced. `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

Add one kit-level cost reference and register it through the existing kit index pattern, then cite it from each Ahrefs leaf. This keeps field pricing, request minimums, expensive fields, row caps, projection formula, and projected-vs-actual reconciliation in one durable place instead of duplicating pricing prose across endpoint docs. `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/INDEX.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`

# Risks

- Target safety can regress if the target bound is expressed as a single top-DR or top-N slice. The implementation plan should require named target slices and a manifest record of dropped or unpulled categories.
- Dropping `traffic` from competitor backlinks changes competitor-scope Ahrefs grading. That is acceptable only because competitor [15] findings do not enter disavow, but the report contract should surface competitor traffic-dependent rules as unavailable rather than pretending they were evaluated.
- Arithmetic projection can drift if Ahrefs changes field prices. The cost reference should be treated as a test-backed contract, and actual-vs-projected reconciliation should flag material variance in the manifest.
- Keeping discovery broad while capping pulls means the report may know about more candidates than it pulled. That is good for auditability, but the excluded list must be rendered in manifest metadata.
- Multi-query target merging can duplicate rows unless the implementation dedupes by the same stable link identity used by normalized `BacklinkPull` rows.

# Simpler Alternative

The smallest emergency patch would only cap competitor fan-out: default `competitor_pull_cap` to 3, apply `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100`, and drop competitor `traffic` and snippets. That would likely stop the worst quota blow-up because competitors are the multiplier.

Codex does not recommend stopping there for the planned issue, because the target backlinks pull would remain unbounded and the preflight gate would still approve against a fixed floor that does not model rows or fields. `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`

# Checklist

- [ ] Keep the existing endpoint leaves and route query-shape selection through `CompetitorInvocationContext.pull_scope` and target-slice metadata.
- [ ] Define `AhrefsQueryProfile`-style data in the runner or REST helper for target backlinks, competitor backlinks, target anchors, competitor anchors, target refdomains, and competitor refdomains.
- [ ] Competitor backlinks: set `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, default `limit=100`, and a trimmed no-traffic/no-snippet `select`.
- [ ] Competitor anchors/refdomains: add explicit limits and ordering; remove fields that no downstream consumer reads.
- [ ] Target backlinks: replace the unbounded single request with named bounded slices, preserve target-only toxicity/disavow evidence, and record per-slice projection plus actual cost.
- [ ] Preserve canonical CSV headers by writing empty values for fields absent from a trimmed query instead of changing downstream file shape.
- [ ] Add `manifest.discovery.competitor_pull_cap` defaulting to 3, preserve `discovery_cap` for SERP breadth, and record pull-excluded competitors.
- [ ] Add `manifest.projected_quota_cost`, `manifest.projected_pulls[]`, and projected-vs-actual reconciliation against `manifest.quota_cost` and `manifest.pulls[]`.
- [ ] Keep `prep/ahrefs-credentials-doctor` as a remaining-quota check and feed it the projected threshold from setup.
- [ ] Add one kit-level Ahrefs cost reference and cite it from the endpoint leaves and setup/preflight docs.
- [ ] Update `scripts/verify-canonical-pull-fixture.py`, canonical fixture manifests, and Ahrefs runner tests to prove bounded profiles, pull-scope differentiation, projection arithmetic, capped competitor pulls, and CSV-mode non-regression.
- [ ] Verify no default API-mode pull path can issue an unbounded `all-backlinks` request.
- [ ] Verify target disavow candidate generation still only uses target-scope evidence and never competitor-scope findings.

## Rebuttal Addendum

Claude and Codex are aligned on the core repair: do not create parallel competitor leaves, route scope through the existing `CompetitorInvocationContext`, drop competitor `traffic`/snippets, keep the doctor as a quota-only gate, and add projected-vs-actual accounting. That agreement is well grounded in the live runner: `pullEndpoint()` already resolves a target override and output directory from `competitorContext`, but still calls the same three client methods with no scope-specific query profile. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

The main place I would not follow Claude as written is the competitor cap. Claude recommends binding the cap at discovery by reducing selected clusters from five to three. That saves some SERP calls, but it spends planning complexity on the smaller cost surface while weakening candidate quality before the expensive pull even starts. The existing discovery leaf makes at most five SERP calls with `limit=3`, records `discovery_cap: 15`, dedupes by competitor slug, and already has `exclusions[]`/notes surfaces for auditability; the explosive multiplier is the later loop that runs anchors, refdomains, and backlinks for every manifest competitor. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

The synthesis should preserve broad discovery and bind the paid competitor pull cap after dedupe. That gives the operator a better top-three set while still recording which discovered competitors were not pulled. If implementation later proves SERP discovery itself is a meaningful unit cost, it can add a separate configurable discovery-cluster cap, but the acceptance issue is about avoiding hundreds of thousands of units from backlink/refdomain/anchor fan-out, not about shaving a handful of SERP overview calls.

The second material fork is target bounding. Claude's single generous `limit` circuit breaker is safer than an unbounded target pull, but it still does not meet the issue's economic shape if the target request keeps `aggregation=all`, snippets, and `traffic` in one large request. With a 10,000-row target cap, `traffic` alone can dominate the projection before snippets and other selected fields are counted. The current live `backlinks()` select includes `traffic`, `snippet_left`, and `snippet_right`, and no limit; replacing only "no limit" with "10,000" risks preserving the same over-broad target invariant under a nicer ceiling. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

The target path should instead use named bounded slices with explicit purpose, query rule, row cap, selected fields, projected cost, actual cost, and dedupe behavior. I agree with Claude that a DR floor is wrong for the target because toxicity and disavow need the weak long tail, and I agree snippets must not be trimmed until the target-only `body_scrape_sentinels` consumer is checked. But a single broad all-fields target slice is too coarse for the stated "low-thousands" outcome. The target-only consumers make the reason for slices concrete: `toxicity-tiering` is target-only and uses `body_scrape_sentinels`, while `disavow-tail-build` excludes every competitor-scope [15] finding and requires target-scope corroboration before rendering disavow lines. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md`; `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md`

One small correction for synthesis: the projection formula must use the request minimum as a floor, not a cap. The per-request arithmetic should be `max(request_minimum, row_cap * selected_field_unit_sum)` plus any fixed endpoint components, then summed across projected pulls. Claude's text says `min(50, ...)`; the implementation plan should correct that before it becomes executable contract language.

I would merge Claude's strongest cautions into the final plan: keep target snippets unless verified safe to drop, assert competitor `ungraded` behavior in fixtures, and treat the free-target cost header as a calibration procedure rather than a per-run gate. Those points strengthen the plan without changing the architecture. The only hard Codex disagreement is that discovery-side capping and a single target circuit-breaker are not precise enough for this issue's actual failure mode.

## Addendum Log

- 2026-06-10: Initial independent Codex planning position written from the planning brief and grounded live Ahrefs pull surfaces.
- 2026-06-10: Rebuttal addendum written against Claude's independent planning position; main open forks narrowed to competitor cap binding and target bound shape.
