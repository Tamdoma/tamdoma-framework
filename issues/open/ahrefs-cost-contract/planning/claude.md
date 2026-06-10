# Position

The seed's diagnosis is correct and fully confirmed against the live surfaces: the cost blow-up is not a bug, it is the encoded contract. `ahrefs-rest.ts` `backlinks()` issues `aggregation=all`, `mode=subdomains`, no `limit`, no `order_by`, and an 18-field `select` including `traffic` (10 units/row) and both snippets, and `data/ahrefs-competitor-pull` replays that exact shape for every discovered competitor through `CompetitorInvocationContext` (.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts). The preflight gate cannot catch it because `phases/whole-skill-setup` feeds the doctor a fixed floor (`target_pull_cost + 15 × 3 × per_endpoint_cost`) that models neither rows nor fields (.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md).

The decisive observation for planning: the codebase already owns every seam this fix needs. `pull_scope: "target" | "competitor"` already rides in the invocation bundle but is dead weight for query shape today (.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md). Per-pull cost accounting (`manifest.pulls[]`, `manifest.quota_cost`, `recordCost()`) already exists for actuals and only needs a projected twin (.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts). The kit INDEX pattern already houses citable Ahrefs field reference docs for a pricing table (.claude/skills/test-audit-backlink-portfolio/kit/ahrefs-signal-reference/INDEX.md). No new abstraction type, leaf kind, or placement location is required — this issue is a re-parameterization of existing primitives plus one new kit reference doc.

# Recommended Direction

My calls on the brief's five forks:

1. **Shape differentiation via `pull_scope` (no new leaves).** Extend the three `ahrefs-rest.ts` client functions to take a scope-derived shape (target vs competitor) and thread `pull_scope` from the existing context bundle into query construction. Competitor shape for `all-backlinks`: `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100`, trimmed `select`. Creating competitor leaf variants would duplicate three contracts and break the deliberate "one contract, two scopes" design the `CompetitorInvocationContext` refactor already bought.

2. **Drop `traffic` from competitor pulls; keep it on the target.** `analysis/ahrefs-spam-signals` does grade competitors against `traffic`, but the contract already reserves `ungraded` for missing required Ahrefs fields, and competitor grading is benchmark color, not disavow input — the audit's billable decisions (toxicity tiers, disavow tail) are target-only. Paying 10 units/row × every competitor row to avoid a defined, documented degradation path is the wrong trade. Update the spam-signals leaf note so competitor `ungraded` for traffic-rules is expected, not anomalous. Snippets are target-only for the same reason (toxicity `body_scrape_sentinels` consume them; nothing competitor-side does).

3. **Arithmetic-first projection; free-target probe as calibration, not gate.** Once every pull has a `limit`, worst-case cost is `Σ min(50, rows_cap × Σ per_field_units)` — pure arithmetic from a pricing table that belongs in the kit (new `kit/ahrefs-signal-reference/ahrefs-api-pricing.md`-style doc registered in the INDEX). This keeps `prep/ahrefs-credentials-doctor`'s hard invariant — "does not call data-pull endpoints" — fully intact: `whole-skill-setup` computes the projection and passes it as `min_quota_threshold`; the doctor's mechanics do not change at all. The live free-target probe (`x-api-units-cost-total`) is valuable but as a documented calibration procedure for maintaining the pricing table, not a per-run preflight call: per-run probes add data-pull-shaped requests to a phase whose contract forbids them, and add a live dependency to a gate that should be deterministic. The target pull's bound makes its projection computable too — that is an argument *for* bounding the target, not just a cost saving.

4. **Cap at discovery, record what was cut.** Make the cluster selection count configurable (default 3, was 5) so discovery itself issues fewer SERP calls and `manifest.competitors[]` never materializes more than the cap post-dedupe; surface the cap in `manifest.discovery.discovery_cap` as today and record capped-out candidates in the existing `exclusions[]`/notes surfaces so nothing disappears silently. Pull-side truncation alone would still spend SERP units on discarded candidates and leave a misleading competitor list in the manifest.

5. **Target bound: `where`-filtered depth plus a high explicit `limit`, with truncation recorded.** For toxicity/disavow the target needs the low-DR tail, so an authority-ranked top-N is wrong for the target. Instead: keep `aggregation=all` semantics per-link for the target but trim `select` (drop snippets only if toxicity sentinel matching is confirmed to use them — verify before cutting; drop nothing else blindly), and add a generous explicit `limit` (e.g. 10,000 rows) as a circuit breaker, recording row-count-at-limit in the manifest when hit so the "no silent truncation" constraint is honored. A DR-floor `where` on the target would amputate exactly the tail the disavow analysis exists to see — do not do it.

Sequence the work: (A) pricing reference doc → (B) bounded shapes in `ahrefs-rest.ts` + leaf contracts in lockstep → (C) competitor cap config → (D) projection in `whole-skill-setup` + checkpoint surfacing + projected-vs-actual reconciliation → (E) fixtures/verifiers.

# Risks

- **Trimmed competitor fields degrade downstream grading.** `LinkGradeSummary` for competitors loses traffic-rule resolution (mitigated: defined `ungraded` path; must be asserted in fixtures, not assumed).
- **Snippet consumption is under-documented.** If toxicity sentinel matching reads `snippet_left/right`, trimming them from the *target* pull breaks tier evidence. The plan must verify the consumer before any target-side trim; cost of keeping snippets on the target alone is acceptable.
- **Pricing table drift.** Ahrefs can reprice fields; arithmetic projection then under/over-states. Mitigated by projected-vs-actual reconciliation per run — a persistent gap is the drift alarm — plus the documented probe calibration procedure.
- **Fixture blast radius.** `kit/fixtures/canonical-pull/` CSVs, `verify-canonical-pull-fixture.py`, smoke-promotion passes, and competitor fixtures all encode the wide shape; under-scoping this work is the likeliest implementation failure.
- **`limit=100` per competitor is a policy constant.** If 100 DR-ranked referring domains is too thin for benchmark credibility, the benchmark gets noisier; making it configurable alongside the competitor cap contains this.

# Simpler Alternative

Change only the constants: add `limit`/trimmed `select` to the competitor path in `ahrefs-rest.ts`, drop the discovery cluster count to 3, and update the threshold formula's constants — no projection, no pricing doc, no checkpoint change. This captures most of the unit savings (the competitor fan-out is the dominant line item) but fails three acceptance criteria outright: no projected cost at the checkpoint, target pull still unbounded, and field-cost awareness never becomes a documented rule, so the next Ahrefs leaf re-encodes the same mistake. Not recommended; noted as the floor.

# Checklist

- [ ] Author the per-field unit-cost reference in the kit (per-row × per-field billing, 50-unit minimum, `traffic` = 10 units/row), registered through `kit/INDEX.md`, with the free-target probe documented as the calibration procedure.
- [ ] Thread `pull_scope` into `ahrefs-rest.ts` query construction; competitor backlinks shape `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100` (configurable), trimmed `select` without `traffic`/snippets.
- [ ] Verify snippet and `traffic` consumers before final target `select`; keep target depth per-link with a recorded-when-hit circuit-breaker `limit`, no DR floor on the target.
- [ ] Apply the same discipline to `anchors` / `refdomains` shapes for both scopes.
- [ ] Update the three pull leaf `.md` contracts and `ahrefs-competitor-pull.md` in lockstep with the code; document the two shapes per scope.
- [ ] Add configurable competitor cap (default 3) through `whole-skill-setup` → `manifest.discovery`; cap at discovery; record capped-out candidates.
- [ ] Replace the fixed-floor formula in `whole-skill-setup` with arithmetic projection; persist `manifest.projected_quota_cost` and per-pull projections; surface at the post-preflight checkpoint; doctor contract untouched.
- [ ] Add projected-vs-actual reconciliation to run accounting.
- [ ] Update `kit/fixtures/canonical-pull/`, `verify-canonical-pull-fixture.py`, and dependent smoke passes; assert competitor `ungraded` traffic-rule behavior in fixtures.
- [ ] Regression: toxicity tiering, disavow tail, spam signals, competitor benchmark all contract-valid on bounded pulls; CSV mode untouched.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent planning position written from `planning/plan.md` and the live skill surfaces; codex.md not read.
