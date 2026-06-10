# Planning Brief

Seed: `issues/open/ahrefs-cost-contract.md`
Issue root: `issues/open/ahrefs-cost-contract/`

## User Intent Snapshot

- **Requested change:** Replace the backlink-portfolio-audit API-mode pull contract — every row, widest field set, broadest mode, repeated for the target plus up to five competitors — with a bounded, authority-ranked, field-trimmed cost contract, and turn the preflight quota gate into a real projected-cost estimate surfaced at the checkpoint.
- **Outcome sought:** A full API-mode run against a target with three competitors consumes on the order of low-thousands of Ahrefs units, not hundreds of thousands, and the operator approves a projected number before any paid pull runs.
- **Why this matters now:** Two project runs in one day consumed roughly 800,000 of a 1,000,000-unit monthly Ahrefs quota. The blueprint is meant to run repeatedly across many client sites; at the current shape it is economically non-viable.
- **Constraints and exclusions:** Do not lose target-side toxicity/disavow signal (the low-authority long tail matters for the target). No hidden hard cap that silently truncates the target audit without recording what was dropped. Keep `manifest.quota_cost` / `manifest.pulls[]` line-item accounting intact and extend it with projected-vs-actual reconciliation. The specific run that surfaced this and any one-off remediation are out of scope.
- **Decision trigger:** Operator opened this issue after the 800k-unit consumption event; planning decides the new cost contract before any leaf is edited.

## Scope

- The API-mode pull cost contract for `data/ahrefs-backlinks-pull`, `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, and their competitor fan-out via `data/ahrefs-competitor-pull` — both the leaf `.md` contracts and the live query shapes in `scripts/libraries/ahrefs-rest.ts` / `scripts/run-ahrefs.ts`.
- Scope-specific query profiles (target vs competitor) routed through the existing `CompetitorInvocationContext.pull_scope`: authority-ranked row caps (`limit`, `order_by`, `aggregation=1_per_domain`) and field trimming (`select`) for competitors; field-cost-bounded, tail-preserving shape for the target.
- A configurable competitor pull cap (default 3) bound after dedupe, with a named deterministic competitor selector.
- Turning the preflight quota gate (`prep/ahrefs-credentials-doctor` plus the `phases/whole-skill-setup` threshold formula) into an arithmetic projected-cost estimate recorded in the manifest and surfaced at the post-preflight checkpoint.
- Per-field unit-cost documentation as a first-class kit reference cited from every Ahrefs leaf.

## Non-Goals

- The specific callbullseye.com run that surfaced this, or re-running its pull.
- Any one-off operator workaround for a single run.
- CSV-mode ingest behaviour (`data/csv-normalise`, `prep/csv-ingest-doctor`) — unaffected by API cost.
- Changing what the downstream analysis leaves compute, beyond tolerating the trimmed/bounded pull envelope.
- A per-run free-target cost-header probe in preflight (kept as a documented calibration procedure for the pricing table, not a gate).

## Deliverables

- Updated leaf contracts: `subroutines/data/ahrefs-backlinks-pull.md`, `ahrefs-anchors-pull.md`, `ahrefs-referring-domains-pull.md`, `ahrefs-competitor-pull.md` with scope-specific bounded shapes.
- Scope-specific query profiles in `scripts/libraries/ahrefs-rest.ts` with `pull_scope` threaded through dispatch in `scripts/run-ahrefs.ts`.
- Configurable competitor pull cap through `phases/whole-skill-setup` input and `manifest.discovery`, honored after dedupe by `analysis/competitor-discovery` (deterministic rank) and `data/ahrefs-competitor-pull` (cap application).
- Arithmetic projected-cost preflight: revised `phases/whole-skill-setup` projection, `manifest.projected_quota_cost` + `manifest.projected_pulls[]`, surfaced at the post-preflight checkpoint; `prep/ahrefs-credentials-doctor.md` left as a limits-and-usage check fed the projected threshold.
- Projected-vs-actual reconciliation extending the existing `recordCost()` accounting.
- Per-field unit-cost reference under `kit/ahrefs-signal-reference/`, registered through that per-kit index and surfaced by the root `kit/INDEX.md`.
- Updated fixtures/verifiers wherever pull shapes are asserted (`kit/fixtures/canonical-pull/`, `scripts/verify-canonical-pull-fixture.py`, smoke surfaces).

## Inputs Reviewed

- Seed report: `issues/open/ahrefs-cost-contract.md` (imported; this brief is its canonical planning translation).
- Both consultant positions and rebuttal addendums in `planning/claude.md` and `planning/codex.md`, including the operator-requested deeper-debate round.
- Live leaf contracts and runner sources listed under `## Grounding Anchors`.

## Findings

- The live runner matches the seed's claims exactly: `backlinks()` in `ahrefs-rest.ts` issues `aggregation=all`, `mode=subdomains`, no `limit`, no `order_by`, and an 18-field `select` including `traffic` (10 units/row) and both snippets. `anchors()` and `referringDomains()` are also uncapped (no `limit`) with `mode=subdomains`. The cost blow-up is the encoded contract, not a bug.
- `data/ahrefs-competitor-pull` re-runs all three endpoint leaves per discovered competitor through `CompetitorInvocationContext`, which already carries `pull_scope: "target" | "competitor"`. `pullEndpoint()` resolves a target override and output directory from that bundle but calls the same three client methods for both scopes — `pull_scope` is dead weight for query shape today. This is the existing seam for scope-differentiated shapes; no new leaves are needed.
- `analysis/competitor-discovery` fixes the cap at top-five clusters × 3 SERP candidates = 15 pre-dedupe, dedupes by competitor slug, and persists every survivor with `realised_count: 0` and no scoring/ranking step. There is no configurable competitor cap and no deterministic selector anywhere today; `manifest.competitors` is map-insertion order, which is not a contract for choosing the top-N paid pulls.
- `prep/ahrefs-credentials-doctor` checks only a caller-supplied `min_quota_threshold` against limits-and-usage and explicitly does not call data-pull endpoints; `phases/whole-skill-setup` computes that threshold from the fixed floor `target_pull_cost + (15 × 3 × per_endpoint_cost)`, which models neither rows nor fields.
- Cost accounting already exists per pull: `recordCost()` appends `{endpoint, cost, cost_warning}` line items from `x-api-units-cost-total-actual` and accumulates `manifest.quota_cost`. There is no min/max floor logic in the runner — projection arithmetic is net-new and extends this surface rather than inventing one.
- Downstream field consumers constrain the trim: `analysis/ahrefs-spam-signals` grades target **and** competitors against fields including `traffic`; toxicity tiering (`analysis/toxicity-tiering`, target-only) gates on `body_scrape_sentinels`, implying snippet consumption on the target path only; `analysis/disavow-tail-build` excludes every competitor-scope `[15]` finding and requires target-scope corroboration. `ungraded` is already reserved for missing required Ahrefs fields, so a trimmed competitor pull has a defined degradation path.
- The kit already houses Ahrefs vendor field docs under `kit/ahrefs-signal-reference/` (e.g. `ahrefs-traffic.md`), registered through `ahrefs-signal-reference/INDEX.md` and surfaced by the root `kit/INDEX.md` — the natural, existing home for a pricing reference. `kit/fixtures/canonical-pull/INDEX.md` is a test-corpus inventory, not a vendor-documentation surface.
- Once every pull carries an explicit bound, worst-case cost is deterministic: per pull, `max(request_minimum, row_cap × Σ selected_field_unit_costs)` plus any fixed components, summed across pulls. The 50-unit request minimum is a **floor**, not a cap. Ahrefs also exposes `x-api-units-cost-total` on free-target requests for live calibration.

## Judge Synthesis

The two consultants converged on a single contract. Authorship was not weighed; each fork below is resolved on host-codebase evidence. All five planning forks are settled — no user decision remains.

### Fork 1 — Where shape differentiation lives → reuse `pull_scope`, no new leaves (both sides agree)

Both positions reject competitor-only leaf variants and route query shape through the existing `CompetitorInvocationContext.pull_scope`, defining scope-specific query profiles inside the three `ahrefs-rest.ts` client functions with `pull_scope` threaded from dispatch. The bundle already carries the scope; spawning parallel leaves would duplicate three contracts and undo the "one contract, two scopes" design the context refactor already bought. Host-codebase fit is decisive. **Decision: parameterized query profiles keyed on `pull_scope`; no new leaves.**

### Fork 2 — Competitor `traffic`/snippets → drop them (both sides agree)

Competitor-scope findings never enter the disavow candidate pool (`disavow-tail-build` excludes `[15]` competitor findings) and competitor benchmarking is driven by anchor distributions and `BacklinkPull` values, not snippet forensics. `traffic` at 10 units/row × every competitor row is the wrong spend to avoid a path the contract already defines. **Decision: competitor `select` drops `traffic` and both snippets; the report contract surfaces competitor traffic-dependent rules as `ungraded`/unavailable rather than pretending they were evaluated; fixtures assert this.** Snippets and `traffic` stay on the target.

### Fork 3 — Projection mechanism → arithmetic-first, doctor unchanged (both sides agree, formula corrected)

A price-table arithmetic projection is deterministic and offline-testable, and it is enough to stop the 800k failure mode. `whole-skill-setup` computes the projection and passes it as `min_quota_threshold`; `prep/ahrefs-credentials-doctor` stays a pure limits-and-usage check (its no-data-pull invariant is preserved untouched). The free-target `x-api-units-cost-total` probe is kept as a documented calibration procedure for maintaining the pricing table, not a per-run gate. **The projection formula is corrected to the floor form** — per pull `max(request_minimum, row_cap × Σ selected_field_unit_costs)` plus fixed components, summed across pulls. Claude's earlier `min(50, …)` was an error (it would cap every pull at 50 units) and is struck. **Decision: arithmetic projection persisted as `manifest.projected_quota_cost` + `manifest.projected_pulls[]`, reconciled against `recordCost()` actuals; probe is calibration only.**

### Fork 4 — Where the competitor cap binds → pull-side after dedupe, with a named selector (converged)

Claude's first position capped at discovery (clusters 5→3); on re-grounding, that trades two cheap SERP calls for a smaller, lower-quality candidate pool while leaving the real multiplier — three endpoint pulls per surviving competitor — untouched. Both consultants converged on Codex's pull-side cap: preserve discovery breadth (`discovery_cap: 15`), bind `competitor_pull_cap` (default 3) on the paid pulls after dedupe, record pull-excluded competitors in `manifest.discovery`. The added requirement both sides accept: the live discovery leaf has **no** competitor-ranking step, so the cap needs a documented deterministic selector rather than accidental map-insertion order. **Decision: discovery assigns/persists a stable `discovery_rank` (selected cluster order + `serp_rank_at_discovery` + slug tie-break) before `data/ahrefs-competitor-pull` applies `competitor_pull_cap`; excluded competitors recorded in the existing `manifest.discovery` exclusions surface.**

### Fork 5 — Target bound shape → field-cost-bounded, one tail-oriented query first, slices as fallback (converged)

A bare row `limit` (~10k) over an all-fields target query does not meet the economic shape: with `traffic` at 10 units/row, 10,000 rows is ~100,000 units on `traffic` alone before snippets — two orders past "low-thousands." The lever is **field-cost-per-row × rows**, not row count. Both sides also agree a DR floor is wrong for the target (toxicity/disavow need the low-authority tail) and snippets must not be trimmed until the target-only `body_scrape_sentinels` consumer is verified. The only residual is mechanism, and it is implementation-level, gated on one verifiable question: can a single Ahrefs `all-backlinks` query express the safety predicate (dofollow ∪ low-DR ∪ recent) in one `where`/`order_by`? **Decision: the target contract is field-cost-bounded — trimmed evidence `select` (target-only forensic fields retained), a tail-oriented `where`/`order_by`, and a recorded-when-hit row cap. Prefer one safety-oriented bounded query when the predicate is expressible; fall back to named slices (safety slice + authority/context slice, deduped by stable link identity) only when one query cannot capture low-authority, spam, recent, and representative rows without losing disavow evidence.** Either path keeps per-pull projection, actual-cost line items, stable CSV headers, and a manifest note when a bound is hit.

## Decision

Re-parameterize the existing Ahrefs pull primitives — no new abstraction type, leaf kind, or placement location — plus one new kit pricing reference:

1. **Scope-specific query profiles** in `ahrefs-rest.ts`, selected by `pull_scope` threaded from `run-ahrefs.ts` dispatch. Competitor backlinks: `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, default `limit=100` (configurable), trimmed `select` without `traffic`/snippets. Competitor anchors/refdomains: explicit limits/ordering, drop fields no consumer reads. Target backlinks: field-cost-bounded, tail-oriented, trimmed evidence `select` keeping target-only forensic fields, recorded-when-hit cap; one query if the safety predicate is expressible, named slices otherwise.
2. **Pull-side competitor cap** `competitor_pull_cap` (default 3), bound after dedupe, with a deterministic `discovery_rank` selector; discovery breadth preserved; excluded competitors recorded.
3. **Arithmetic projection** in `whole-skill-setup` using the floor formula, persisted to the manifest, surfaced at the post-preflight checkpoint, reconciled against actuals; doctor unchanged.
4. **One kit pricing reference** under `kit/ahrefs-signal-reference/`, registered through that per-kit index, cited from every Ahrefs leaf and the setup/preflight docs; the free-target probe documented there as calibration.
5. **CSV-header stability** preserved by writing empty values for trimmed fields; competitor `ungraded` behavior asserted in fixtures.

Sequence: (A) pricing reference → (B) bounded shapes in `ahrefs-rest.ts` + leaf contracts in lockstep → (C) competitor cap config + `discovery_rank` → (D) projection in `whole-skill-setup` + checkpoint surfacing + reconciliation → (E) fixtures/verifiers.

## Dependencies

- Workstream B (bounded shapes) depends on A (pricing reference) for the documented per-field unit costs cited in each leaf.
- Workstream D (projection) depends on B and C: the projection reads the resolved query profiles, row caps, and competitor cap.
- Workstream E (verification) depends on B–D being shape-final.
- Target-side `select` finalization depends on verifying the `body_scrape_sentinels` snippet consumer before any target snippet trim.

## Detailed Checklist

### Workstream A — Field-cost reference (do first)

- [ ] Author the per-field unit-cost reference under `kit/ahrefs-signal-reference/` (per-row × per-field billing, the 50-unit request minimum **as a floor**, expensive fields with `traffic` = 10 units/row, row caps, the `max(request_minimum, row_cap × Σ field_units)` projection formula, projected-vs-actual reconciliation).
- [ ] Register it through `kit/ahrefs-signal-reference/INDEX.md` and surface it from the root `kit/INDEX.md`, co-located with the existing `ahrefs-traffic.md` / DR / UR field docs.
- [ ] Document the free-target `x-api-units-cost-total` probe as the calibration procedure for maintaining the table — not a per-run gate.
- [ ] State select-set minimization as a first-class rule in each Ahrefs leaf contract, citing the reference.

### Workstream B — Scope-specific bounded shapes

- [ ] Thread `pull_scope` into `ahrefs-rest.ts` query construction; define target and competitor profiles for backlinks, anchors, and refdomains.
- [ ] Competitor backlinks: `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100` (configurable), trimmed `select` keeping identity, anchor, link attributes, `is_spam`, DR, UR, first/last seen — dropping `traffic` and both snippets.
- [ ] Competitor anchors/refdomains: add explicit limits and ordering; remove fields no downstream consumer reads.
- [ ] Target backlinks: field-cost-bounded, tail-oriented `where`/`order_by` (no DR floor), trimmed evidence `select` retaining target-only forensic fields; recorded-when-hit row cap. Verify the `body_scrape_sentinels` snippet consumer before trimming snippets. Prefer one safety-oriented query; named slices (deduped by stable link identity) only if one query cannot express low-authority ∪ spam ∪ recent ∪ representative coverage.
- [ ] Update the three pull leaf `.md` contracts and `ahrefs-competitor-pull.md` in lockstep with the code; document the two shapes per scope.
- [ ] Keep canonical CSV headers stable (absent fields write empty values) so `data/csv-normalise` and fixtures remain parseable; verify downstream `ungraded` handling.

### Workstream C — Competitor cap

- [ ] Add `manifest.discovery.competitor_pull_cap` (default 3) through `phases/whole-skill-setup` optional input; preserve `discovery_cap` for SERP breadth.
- [ ] Make `analysis/competitor-discovery` assign/persist a stable `discovery_rank` (selected cluster order + `serp_rank_at_discovery` + slug tie-break) so selection is deterministic, not map-insertion-order.
- [ ] Apply `competitor_pull_cap` after dedupe in `data/ahrefs-competitor-pull` + runner dispatch; record pull-excluded competitors in the existing `manifest.discovery` exclusions/notes surface so nothing is silently dropped.

### Workstream D — Preflight cost projection

- [ ] Replace the `whole-skill-setup` fixed-floor formula with the arithmetic projection (per pull `max(request_minimum, row_cap × Σ selected_field_unit_costs)` + fixed components, summed; includes discovery allowance and the competitor cap); persist `manifest.projected_quota_cost` and `manifest.projected_pulls[]`.
- [ ] Pass the projection-derived value as `min_quota_threshold` to `prep/ahrefs-credentials-doctor`; leave the doctor's no-data-pull mechanics unchanged.
- [ ] Surface the projected number at the post-preflight checkpoint entry; operator approves a number, not a floor.
- [ ] Extend run accounting with projected-vs-actual reconciliation against `manifest.quota_cost` / `manifest.pulls[]`; flag material variance as the pricing-drift alarm.

### Workstream E — Verification and regression

- [ ] Update `kit/fixtures/canonical-pull/` and `scripts/verify-canonical-pull-fixture.py` for the new shapes; keep offline-only test discipline.
- [ ] Assert competitor `ungraded` traffic-rule behavior in fixtures; prove pull-scope differentiation, projection arithmetic, capped competitor pulls, and `discovery_rank` determinism.
- [ ] Regression: toxicity tiering, disavow tail build, spam signals, competitor benchmark all produce contract-valid output from bounded pulls.
- [ ] Regression: CSV mode untouched; manifest accounting fields backward-compatible.
- [ ] Verify no default API-mode pull path can issue an unbounded (no-`limit`) `all-backlinks` request.
- [ ] Verify target disavow candidate generation still uses only target-scope evidence, never competitor-scope `[15]` findings.
- [ ] Verify the acceptance arithmetic: three competitors × the lean bounded shape plus the bounded target pull lands in low thousands.

## Acceptance Criteria

- A full API-mode run against a target with three competitors consumes on the order of low-thousands of units, with competitor pulls bounded to the top-N-by-DR per-domain slice.
- No Ahrefs pull leaf issues an unbounded (no-`limit`) `aggregation=all` request as its default path.
- The `select` set on every Ahrefs leaf contains only fields the downstream analysis consumes; competitor `traffic` and all snippets are dropped from competitor pulls; target snippets/`traffic` are retained only where a verified target-only consumer requires them.
- The target bound is field-cost-bounded (not a bare row count) and retains the low-authority toxicity/disavow tail; any truncation is recorded in the manifest.
- The competitor pull count is capped (default 3), configurable, bound after dedupe with a deterministic `discovery_rank` selector, and pull-excluded competitors are recorded.
- Preflight produces and records an arithmetic projected unit cost (floor formula) and the post-preflight checkpoint surfaces it before any paid pull; actual cost reconciles against the projection.
- `prep/ahrefs-credentials-doctor` remains a limits-and-usage check with no data-pull probe.

## Done Means

The synthesized decision resolves all five forks (done), the checklist above is execution-ready, and the implementation phase can change the pull contract without re-opening what "bounded" means for any leaf. The only deliberately deferred choice — one tail-oriented target query vs. named slices — is a verifiable implementation-level mechanism gated on Ahrefs `where` expressibility, not an open planning fork.

## Addendum Log

- 2026-06-10: Brief created from portable seed `issues/open/ahrefs-cost-contract.md` via consult-issue import flow.
- 2026-06-10: Planning synthesis. Both consultant positions, rebuttals, and the operator-requested deeper round merged into this brief. All five forks resolved on host-codebase evidence: Forks 1–3 were mutual agreement (reuse `pull_scope`; drop competitor `traffic`/snippets; arithmetic projection with doctor unchanged); Forks 4–5 converged during rebuttal (pull-side competitor cap with a named `discovery_rank` selector; field-cost-bounded target with one-query-first, slices as fallback). The projection formula was corrected from `min(50, …)` to the floor form `max(request_minimum, row_cap × Σ field_units)`. The kit pricing reference home was corrected to `kit/ahrefs-signal-reference/`. No user decision remains; phase awaiting approval to begin implementation planning.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/test-audit-backlink-portfolio/kit/INDEX.md
- .claude/skills/test-audit-backlink-portfolio/kit/ahrefs-signal-reference/INDEX.md
- .claude/skills/test-audit-backlink-portfolio/kit/ahrefs-signal-reference/ahrefs-traffic.md
- issues/config.yaml

## Doc/Code Tensions

- Seed anchor `data/ahrefs-backlinks-pull.md` step 6 (`aggregation=all`, `mode=subdomains`, no `limit`, 18-field `select` incl. `traffic`) — confirmed against both the leaf doc and the live `ahrefs-rest.ts` `backlinks()` query; doc and code agree with each other and diverge from the economic intent. Resolved by the field-cost-bounded target contract (Fork 5). (confirmed)
- Seed anchor `prep/ahrefs-credentials-doctor.md` fixed-floor threshold (`target_pull_cost + 15 × 3 × per_endpoint_cost`, supplied by `phases/whole-skill-setup`) — confirmed in both files; the doctor explicitly does not model row-driven cost. Resolved by the arithmetic projection (Fork 3); doctor stays a limits-and-usage check. (confirmed)
- Seed anchor `data/ahrefs-competitor-pull.md` step 6 (re-runs all three endpoint leaves inline per competitor via `CompetitorInvocationContext`, inheriting the uncapped target shape) — confirmed; `pull_scope` exists in the bundle but does not influence query shape in `ahrefs-rest.ts`. Resolved by routing scope-specific profiles through `pull_scope` (Fork 1). (confirmed)
- Seed anchor `analysis/competitor-discovery.md` fixed `discovery_cap: 15` (top-five clusters × `limit=3`), dedupe by slug, no ranking step (`realised_count: 0`) — confirmed in the leaf doc and `run-ahrefs.ts` grouping logic. Resolved by the pull-side cap plus a new `discovery_rank` selector (Fork 4), since no selector exists today. (confirmed)
- The seed's trimmed competitor `select` drops `traffic`, but `analysis/ahrefs-spam-signals` documents `traffic` as a graded field for target **and** competitor pulls; dropping it pushes traffic-dependent competitor rules into the contract's `ungraded` path. Resolved by Fork 2 — drop on competitors, surface `ungraded`, assert in fixtures. (diverged)
- Projection floor vs cap: an earlier consultant draft expressed per-pull projection as `min(50, …)`, which would cap each pull at 50 units; the live `recordCost()` has no floor/cap logic and simply sums `x-api-units-cost-total-actual`. Resolved to the floor form `max(request_minimum, row_cap × Σ field_units)` as net-new projection arithmetic (Fork 3). (confirmed)
- Kit registration: an earlier consultant draft routed the pricing reference through `kit/fixtures/canonical-pull/INDEX.md` (a test-corpus inventory). The live vendor-documentation pattern is `kit/INDEX.md` → `kit/ahrefs-signal-reference/INDEX.md`, which already houses `ahrefs-traffic.md`. Resolved to the `ahrefs-signal-reference` home (Decision item 4). (confirmed)
