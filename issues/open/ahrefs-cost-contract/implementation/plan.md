# Implementation Plan

## Inherited Intent Snapshot

- **Requested change:** Re-shape the existing Ahrefs API-mode pull primitives into bounded, authority-ranked, field-trimmed scope-specific query profiles, add a configurable competitor pull cap with a deterministic selector, and turn the preflight quota gate into an arithmetic projected-cost estimate — implementing the approved planning decision without new leaf kinds or parallel abstractions.
- **Execution outcome sought:** A full API-mode run against a target with three competitors consumes low-thousands of Ahrefs units (not hundreds of thousands), and the operator approves a projected number at the post-preflight checkpoint before any paid pull runs.
- **Why this implementation matters now:** The encoded contract consumed ~800,000 of 1,000,000 monthly units in one day; the blueprint must run repeatedly across many client sites.
- **Constraints and exclusions:** Do not lose target-side toxicity/disavow signal (the low-authority tail). No silent truncation — every bound that is hit is recorded in the manifest. Keep `manifest.quota_cost` / `manifest.pulls[]` accounting intact and extend with projected-vs-actual reconciliation. The specific run that surfaced this and any one-off remediation are out of scope. CSV-mode ingest is untouched.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The only net-new code surface is one pure-data primitive module and one runner operation; everything else reshapes existing functions.
- **Execution trigger:** Implementation synthesis complete and execution-ready (`I-synth` → `I-ready`) once the operator approves this brief.

## Implementation Scope

- One new pure-data module `scripts/libraries/ahrefs-cost.ts` owning request minimum, per-field unit costs, per-endpoint×scope row caps, scope-keyed query-profile metadata, and the pure projection functions.
- Scope-keyed query construction in `scripts/libraries/ahrefs-rest.ts` (client methods take a pull scope and build params from the shared profiles) with `pull_scope` threaded through `pullEndpoint()` in `scripts/run-ahrefs.ts`.
- A configurable competitor pull cap (`manifest.discovery.competitor_pull_cap`, default 3) bound after dedupe, plus a persisted deterministic `discovery_rank` on each `DiscoveredCompetitor`.
- A `project-cost` runner operation dispatched by `phases/whole-skill-setup` that writes `manifest.projected_quota_cost` + `manifest.projected_pulls[]` and feeds the doctor threshold; projected-vs-actual reconciliation beside `recordCost()`.
- One kit pricing reference under `kit/ahrefs-signal-reference/` that explains the code-owned constants.
- The four pull leaf docs, `analysis/competitor-discovery`, `phases/whole-skill-setup`, and `prep/ahrefs-credentials-doctor` docs updated in lockstep, plus fixtures/verifiers.

## Non-Goals

- The specific run that surfaced this, or re-running its pull.
- Any one-off operator workaround for a single run.
- CSV-mode ingest behaviour (`data/csv-normalise`, `prep/csv-ingest-doctor`).
- Changing what the downstream analysis leaves compute, beyond tolerating the trimmed/bounded pull envelope.
- A per-run free-target cost-header probe as a gate (kept as a documented calibration procedure only).
- Moving projection into the doctor — the doctor stays a limits-and-usage check with no data-pull.

## Deliverables

- `scripts/libraries/ahrefs-cost.ts` (new): typed cost/profile primitive + pure projection.
- Reshaped `scripts/libraries/ahrefs-rest.ts`: scope-keyed `anchors`/`backlinks`/`referringDomains`.
- Reshaped `scripts/run-ahrefs.ts`: `pull_scope` threaded into client calls; `competitor_pull_cap` cap-and-slice; `discovery_rank` assignment; `project-cost` operation; reconciliation.
- `kit/ahrefs-signal-reference/ahrefs-pricing.md` (new) + index registration.
- Updated leaf/phase/prep docs and `kit/fixtures/canonical-pull/` + `scripts/verify-canonical-pull-fixture.py`.

## Inputs Reviewed

- Approved planning decision: `issues/open/ahrefs-cost-contract/planning/plan.md`.
- Both implementation consultant positions and rebuttal addendums: `implementation/claude.md`, `implementation/codex.md`.
- Live runner/library/doc surfaces listed under `## Grounding Anchors`.

## Judge Synthesis

The two implementation positions converged on the same execution spine: reuse the `pull_scope` seam, build scope-keyed profiles into the client, drive both request construction and projection from one typed source, keep the doctor a no-data-pull check, add `discovery_rank` + cap-and-slice, and reconcile projected vs actual beside `recordCost()`. Five points needed resolution; none requires a user decision.

### Fork 1 — Where the cost/profile primitive lives → a separate pure-data module

Claude's independent position co-located the profile table and projection inside `ahrefs-rest.ts`; Claude's own rebuttal then withdrew that because `ahrefs-rest.ts` is a connector — its first line resolves a live secret and `createAhrefsRestClient` owns `fetch`, auth, and retries (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). Codex proposed a small adjacent `scripts/libraries/ahrefs-cost.ts`. Putting pure arithmetic in the secret-resolving I/O module forces the projection path to import `fetch`/secrets just to multiply, and makes the arithmetic harder to unit-test. **Decision: a new pure-data `scripts/libraries/ahrefs-cost.ts` owns request minimum, field unit costs, row caps, scope-keyed profile metadata, and the pure projection functions; `ahrefs-rest.ts` imports the profiles to build params; the `project-cost` path imports the same module to price them. One typed source, no fetch/secret in it.**

### Fork 2 — Projection timing → conservative preflight estimate from configured caps, not from discovered competitors

Claude's independent position contained a contradiction: `project-cost` should run "before the doctor" yet "after competitor-discovery." The live flow forbids both — `phases/whole-skill-setup` runs the doctor gate in setup (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` step 7), while target pulls, clustering, `analysis/competitor-discovery`, and `data/ahrefs-competitor-pull` all run later in `phases/whole-skill-pull` (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md` steps 3–6). At gate time no competitors exist. **Decision: the preflight projection is a conservative arithmetic estimate from configured query profiles, configured row caps, the discovery SERP allowance (`discovery_cap`), and `competitor_pull_cap` (default 3) — every paid pull in the run is downstream of the gate, so the projection prices the full run from config. The discovered/capped count enters only the later actual-vs-projected reconciliation, never the pre-doctor gate.**

### Fork 3 — Competitor row limit vs competitor count → two distinct, separately-named knobs

Claude's independent position said competitor backlinks `limit=100` comes "from `competitor_pull_cap` sibling config," conflating two different caps. Codex correctly separated them. **Decision: `competitor_pull_cap` (how many competitors receive paid pulls, default 3) and the per-endpoint row `limit` (rows per endpoint call) are separately named, separately projected, and separately surfaced in the manifest, so no future change treats "3 competitors" and "N rows per call" as one knob.**

### Fork 4 — Target ordering → a candidate to test, not the chosen contract

Claude's independent position named `order_by=domain_rating_source:asc` + cap as *the* single-query target realization. Both rebuttals converged that this is premature: ascending-DR protects the weak-authority tail but a single `order_by` cannot express the full safety union (low-authority ∪ spam ∪ recent ∪ representative), so a hit cap could starve recent-link or representative high-authority evidence (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md`, `.../analysis/competitor-benchmark.md`). **Decision: the target contract stays field-cost-bounded and tail-oriented with a recorded-when-hit cap; ascending-DR is a candidate profile to test, not the contract. The one-query-vs-named-slices choice is gated on (a) verifying Ahrefs v3 `where`/`order_by` expressibility against the pricing/query reference and (b) confirming no target consumer needs rows the cap would drop. Named slices (safety + authority/context, deduped by stable link identity, with manifest bound notes) remain the accepted fallback. No speculative API filter syntax is hardcoded.**

### Fork 5 — Projection mechanism → setup dispatches a code entrypoint; markdown owns orchestration only

Both positions agree the numbers must be code-owned. The reconciliation: `whole-skill-setup` is a markdown orchestrator and cannot run `max(request_minimum, rowCap × Σ field_units)` itself. **Decision: setup dispatches a thin `project-cost` runner operation that imports `ahrefs-cost.ts`, computes and writes `manifest.projected_quota_cost` / `manifest.projected_pulls[]`, and returns the number setup passes as `min_quota_threshold` and surfaces at the checkpoint. Markdown owns dispatch and the checkpoint; the runner op owns the arithmetic; `ahrefs-cost.ts` owns the constants. The kit pricing doc explains these constants; it is not a second executable source.**

## Decision

Re-parameterize the existing Ahrefs pull primitives plus one new pure-data module and one new runner operation:

1. **`scripts/libraries/ahrefs-cost.ts`** (new, pure data + pure functions): `REQUEST_MINIMUM`, `FIELD_UNIT_COST` (default 1, `traffic` 10), per-endpoint×scope row caps, scope-keyed `QueryProfile` metadata (`select`, `mode`, optional `aggregation`/`limit`/`order_by`/`where`), `projectPullCost(profile, rowCap)`, and a run-level projection over configured caps.
2. **Scope-keyed client** in `ahrefs-rest.ts`: `anchors`/`backlinks`/`referringDomains` take a pull scope and build `URLSearchParams` from `PROFILES[endpoint][scope]`; `pullEndpoint()` passes `context.competitorContext?.pull_scope ?? "target"`. Competitor backlinks: `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, explicit row `limit`, trimmed `select` (no `traffic`, no snippets). Competitor anchors/refdomains: explicit limit/order, drop unread fields. Target backlinks: trimmed-forensic `select`, recorded-when-hit cap, tail-oriented per Fork 4.
3. **Competitor cap + selector**: `manifest.discovery.competitor_pull_cap` (default 3) applied after dedupe in `competitorPull`; persisted `discovery_rank` (selected-cluster order → `serp_rank_at_discovery` → slug) on each `DiscoveredCompetitor`; pull-excluded competitors recorded in `manifest.discovery`.
4. **Projection + reconciliation**: `project-cost` runner op (conservative, config-only, pre-doctor) → `manifest.projected_quota_cost` / `projected_pulls[]`; surfaced at the checkpoint; reconciled post-pull against `manifest.quota_cost` into `manifest.cost_reconciliation`. Existing actual accounting preserved.
5. **Kit pricing reference** under `kit/ahrefs-signal-reference/`, citing the code-owned constants, with the free-target probe documented as calibration; CSV-header stability preserved via the existing empty-cell behavior and asserted in fixtures.

## Dependencies

- All of Workstreams B–E import the profiles/caps/constants from A; A is the foundation.
- Workstream C (target profile) is gated on the Ahrefs `where`/`order_by` expressibility check and the `body_scrape_sentinels` / target-consumer verification before any one-query or snippet-trim commitment.
- Workstream E (projection) prices the resolved B/C/D shapes; it must land after those shapes are final.
- Workstream F (verification) depends on B–E being shape-final.
- The preflight projection reads only configured caps, so E's pre-doctor path does not depend on discovery output; only the reconciliation half of E depends on the completed competitor pull.

## Ordered Execution Structure

### Workstream A — Cost/profile primitive + pricing reference (do first)

- [ ] Create `scripts/libraries/ahrefs-cost.ts`: `REQUEST_MINIMUM = 50`, `FIELD_UNIT_COST` (default 1, `traffic: 10`), per-endpoint×scope row caps, scope-keyed `QueryProfile` records, pure `projectPullCost(profile, rowCap)` = `max(REQUEST_MINIMUM, rowCap × Σ selected field unit costs)`, and a pure run-level projection over configured caps (target + discovery allowance + `competitor_pull_cap` × 3 × per-endpoint cap). No `fetch`, no secret import.
- [ ] Author `kit/ahrefs-signal-reference/ahrefs-pricing.md`: per-row × per-field billing, the 50-unit request minimum **as a floor**, `traffic` = 10 units/row, row caps, the floor projection formula, projected-vs-actual reconciliation, and the free-target `x-api-units-cost-total` probe **as a calibration procedure, not a gate**. The doc cites the `ahrefs-cost.ts` constants as the source of truth.
- [ ] Register through `kit/ahrefs-signal-reference/INDEX.md` and surface from root `kit/INDEX.md`, co-located with `ahrefs-traffic.md`.
- [ ] State select-set minimization as a first-class rule in each Ahrefs leaf contract, citing the reference.

### Workstream B — Competitor scope profiles + `pull_scope` threading

- [ ] Change `AhrefsRestClient` so `anchors`/`backlinks`/`referringDomains` accept a pull scope (or profile key) and build params from `PROFILES[endpoint][scope]` in `ahrefs-cost.ts`.
- [ ] Thread `context.competitorContext?.pull_scope ?? "target"` through `pullEndpoint()` in `run-ahrefs.ts`; preserve current output-dir and line-item behavior.
- [ ] Competitor backlinks profile: `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, explicit row `limit` (its own config, **not** `competitor_pull_cap`), `select` keeping identity/anchor/link-attributes/`is_spam`/DR/UR/first-last-seen, dropping `traffic` + `snippet_left` + `snippet_right`.
- [ ] Competitor anchors/refdomains profiles: add explicit `limit` and ordering; drop fields no downstream consumer reads.
- [ ] Confirm `endpointConfig[].headers` stays unchanged so trimmed fields serialize as empty cells via `rowValue()` → `csvEscape(undefined)`; CSV stays parseable.
- [ ] Update `data/ahrefs-anchors-pull.md`, `data/ahrefs-referring-domains-pull.md`, `data/ahrefs-competitor-pull.md` to describe the competitor profiles.

### Workstream C — Target scope profile (gated)

- [ ] **Gate:** verify Ahrefs v3 `all-backlinks` `where`/`order_by`/`limit` expressibility against the pricing/query reference before coding the target profile; do not hardcode speculative syntax.
- [ ] **Gate:** verify the `body_scrape_sentinels` snippet consumer and any other target-scope field consumer before trimming target snippets/`traffic`.
- [ ] Target backlinks profile: trimmed-forensic `select` (target-only forensic fields retained), recorded-when-hit row cap, tail-oriented selection. Prefer one safety-oriented query only if the verified predicate expresses low-authority ∪ spam ∪ recent ∪ representative coverage; otherwise implement named slices (safety + authority/context) deduped by stable link identity, with a manifest note when a bound is hit. Treat ascending-DR ordering as a tested candidate, not a default.
- [ ] Update `data/ahrefs-backlinks-pull.md` to document the target shape and the recorded-bound behavior.

### Workstream D — Competitor cap + deterministic selector

- [ ] Add `discovery_rank: number` to `DiscoveredCompetitor`; compute in `competitorDiscovery` from the selected-cluster sort index (from `groupedTopClusters` order) → `serp_rank_at_discovery` → slug tie-break; persist before writing `manifest.competitors`.
- [ ] Add `manifest.discovery.competitor_pull_cap` (default 3) via `phases/whole-skill-setup` optional input; preserve `discovery_cap` for SERP breadth.
- [ ] In `competitorPull`, sort by `discovery_rank`, apply `competitor_pull_cap` after dedupe, and record pull-excluded competitors under `manifest.discovery` (e.g. `pull_excluded[]`) so nothing is silently dropped.
- [ ] Update `analysis/competitor-discovery.md` and `data/ahrefs-competitor-pull.md` for the rank and cap.

### Workstream E — Preflight projection + reconciliation

- [ ] Add a `project-cost` operation to `run-ahrefs.ts` that imports `ahrefs-cost.ts`, computes the conservative config-only projection, and writes `manifest.projected_quota_cost` + `manifest.projected_pulls[]`.
- [ ] Dispatch `project-cost` from `phases/whole-skill-setup` before `prep/ahrefs-credentials-doctor`; pass the projected value as `min_quota_threshold`; leave the doctor's no-data-pull mechanics unchanged; replace the fixed-floor formula and its verification bullet.
- [ ] Surface the projected number at the post-preflight checkpoint entry (`whole-skill-setup` checkpoint log) so the operator approves a number, not a floor.
- [ ] Add projected-vs-actual reconciliation beside `recordCost()` (after competitor pull) into `manifest.cost_reconciliation`; flag material variance as the pricing-drift alarm; preserve existing `quota_cost` / `pulls[]`.
- [ ] Update `prep/ahrefs-credentials-doctor.md` and `phases/whole-skill-setup.md` to describe the projection ownership split.

### Workstream F — Verification and regression

- [ ] Extend `scripts/test/ahrefs-runner.test.ts` (confirm path) to assert: per-scope request URLs/params for all three endpoints, projection arithmetic, capped competitor selection, `discovery_rank` determinism, and actual-vs-projected reconciliation. Keep tests offline.
- [ ] Extend `kit/fixtures/canonical-pull/` + `scripts/verify-canonical-pull-fixture.py` for stable headers, trimmed competitor fields serialized as empty cells, competitor `ungraded` traffic-rule behavior, and no unbounded default API request.
- [ ] Run `bun run test:ahrefs-env-runner`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`, and `bun run hooks:typecheck`. Use `bun run framework:verify` only if the change touches enough framework-wide surfaces to justify the full suite.

## Review Addendum

Pending first implementation review.

## Regression Checklist

- [ ] Toxicity tiering, disavow tail build, spam signals, and competitor benchmark produce contract-valid output from the bounded pulls.
- [ ] Target disavow candidate generation still uses only target-scope evidence, never competitor-scope `[15]` findings.
- [ ] No default API-mode path issues an unbounded (no-`limit`) `aggregation=all` `all-backlinks` request.
- [ ] CSV mode (`data/csv-normalise`, `prep/csv-ingest-doctor`) is untouched; manifest accounting fields remain backward-compatible.
- [ ] `manifest.quota_cost` / `manifest.pulls[]` continue to accumulate from `x-api-units-cost-total-actual` exactly as before; projection fields are additive.
- [ ] Competitor `traffic`-dependent rules degrade to `ungraded`, not to changed severity logic.
- [ ] Acceptance arithmetic: three competitors × the lean bounded shape + the bounded target pull lands in low thousands of units.

## Rollout Notes

- The competitor selection order changes from manifest map-insertion to `discovery_rank`; any fixture asserting the old order must be regenerated in the same patch, or the determinism test reads as a false regression.
- The target profile is the highest-risk surface: ship it only behind the two Workstream C gates. If the expressibility check fails, land named slices rather than a speculative single query.
- The projection is conservative by design (config caps, not discovered count); expect actuals to run at or below projection. A large projected-over-actual gap is informational; a projected-under-actual gap is the pricing-drift alarm to investigate.

## Done Means

The runner sends bounded, scope-differentiated queries built from one typed source; the preflight checkpoint surfaces a real projected unit cost the operator approves before any paid pull; competitor pulls are capped (default 3) by a deterministic selector with exclusions recorded; the target audit keeps its low-authority toxicity/disavow tail with any bound recorded; actuals reconcile against the projection; the four leaf docs and the setup/doctor docs match the runner; and the offline tests/fixtures assert all of it. CSV mode and existing actual-cost accounting are unchanged.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/skills/test-audit-backlink-portfolio/kit/INDEX.md
- .claude/skills/test-audit-backlink-portfolio/kit/ahrefs-signal-reference/INDEX.md
- issues/config.yaml

## Doc/Code Tensions

- `whole-skill-setup` step 7 runs `prep/ahrefs-credentials-doctor` in the setup phase, while `whole-skill-pull` steps 3–6 run target pulls, clustering, `competitor-discovery`, and `competitor-pull` in the pull phase. The preflight quota gate therefore executes before any competitor is discovered. Resolved by Fork 2: the projection is a conservative config-only estimate at the gate; discovered-count refinement is reconciliation-only. (confirmed)
- `ahrefs-rest.ts` is a connector that resolves a live secret and owns `fetch`/auth/retries; co-locating pure projection arithmetic there inverts the dependency direction. Resolved by Fork 1: a separate pure-data `ahrefs-cost.ts` owns constants/profiles/projection and is imported by both the client and the projection op. (confirmed)
- `endpointConfig[].headers` is independent of the client `select`, and `rowValue()`/`csvEscape(undefined)` serialize absent fields as empty cells — so trimming a competitor `select` needs no header change. Confirmed against `run-ahrefs.ts`; CSV stability is a verification item, not a new compatibility layer. (confirmed)
- `analysis/ahrefs-spam-signals` grades `traffic` for target and competitor pulls; dropping competitor `traffic` pushes competitor traffic-dependent rules to `ungraded`. Resolved by the planning decision (drop on competitors, assert `ungraded` in fixtures). (diverged)
- Ahrefs v3 `all-backlinks` `where`/`order_by`/`limit` expressibility for the target bound is unverified against the live API and cannot be tested offline. Held as the Workstream C gate; named slices are the accepted fallback. (unresolved — verification-gated, not a planning fork)

## Addendum Log

- 2026-06-10: Scaffold created during issue import; awaited planning synthesis.
- 2026-06-10: Implementation synthesis. Rewrote this brief from the approved planning decision and both implementation consultant positions + rebuttals. Five resolution points settled on host-codebase evidence: (1) cost/profile primitive lives in a new pure-data `scripts/libraries/ahrefs-cost.ts`, not co-located in the secret-resolving `ahrefs-rest.ts`; (2) the preflight projection is a conservative config-only estimate computed before the setup-phase doctor, since competitor discovery runs later in `whole-skill-pull` — discovered-count enters reconciliation only; (3) `competitor_pull_cap` (competitor count) and per-endpoint row `limit` are distinct, separately-named knobs; (4) ascending-DR target ordering is a tested candidate gated on Ahrefs expressibility + consumer checks, not the chosen contract, with named slices as the accepted fallback; (5) setup dispatches a `project-cost` runner op that owns the arithmetic while markdown owns orchestration and the checkpoint. No user decision remains; phase awaiting approval to execute.