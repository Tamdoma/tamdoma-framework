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
- Authority-ranked row caps (`limit`, `order_by`, `aggregation=1_per_domain`), field trimming (`select`), and a configurable competitor cap (default 3).
- Turning the preflight quota gate (`prep/ahrefs-credentials-doctor` plus the `phases/whole-skill-setup` threshold formula) into a projected-cost estimate recorded in the manifest and surfaced at the post-preflight checkpoint.
- A deeper-but-bounded target pull preserving toxicity/disavow coverage.
- Per-field unit-cost documentation as a first-class rule for every Ahrefs leaf.

## Non-Goals

- The specific callbullseye.com run that surfaced this, or re-running its pull.
- Any one-off operator workaround for a single run.
- CSV-mode ingest behaviour (`data/csv-normalise`, `prep/csv-ingest-doctor`) — unaffected by API cost.
- Changing what the downstream analysis leaves compute, beyond tolerating the trimmed/bounded pull envelope.

## Deliverables

- Updated leaf contracts: `subroutines/data/ahrefs-backlinks-pull.md`, `ahrefs-anchors-pull.md`, `ahrefs-referring-domains-pull.md`, `ahrefs-competitor-pull.md` with bounded shapes per pull scope.
- Updated live query shapes in `scripts/libraries/ahrefs-rest.ts` and dispatch in `scripts/run-ahrefs.ts`.
- Configurable competitor cap through `phases/whole-skill-setup` input and `manifest.discovery`, honored by `analysis/competitor-discovery` / `data/ahrefs-competitor-pull`.
- Projected-cost preflight: revised `phases/whole-skill-setup` threshold derivation, projection recorded in the manifest, surfaced at the post-preflight checkpoint; `prep/ahrefs-credentials-doctor.md` updated as required by the chosen projection mechanism.
- Per-field unit-cost reference documentation in the skill kit.
- Updated fixtures/verifiers wherever pull shapes are asserted (`kit/fixtures/canonical-pull/`, `scripts/verify-canonical-pull-fixture.py`, smoke surfaces).

## Inputs Reviewed

- Seed report: `issues/open/ahrefs-cost-contract.md` (imported; this brief is its canonical planning translation).
- Live leaf contracts and runner sources listed under `## Grounding Anchors`.

## Findings

- The live runner matches the seed's claims exactly: `backlinks()` in `ahrefs-rest.ts` issues `aggregation=all`, `mode=subdomains`, no `limit`, no `order_by`, and an 18-field `select` including `traffic` and both snippets. `anchors()` and `referringDomains()` are also uncapped (no `limit`) with `mode=subdomains`.
- `data/ahrefs-competitor-pull` re-runs all three endpoint leaves per discovered competitor through the existing `CompetitorInvocationContext` bundle, which already carries `pull_scope: "target" | "competitor"` — a natural existing seam for scope-differentiated query shapes, currently unused for shape (only target/output routing).
- `analysis/competitor-discovery` fixes the cap at top-five clusters × 3 SERP candidates = 15 pre-dedupe; no configurable competitor cap exists anywhere.
- `prep/ahrefs-credentials-doctor` checks only a caller-supplied `min_quota_threshold` against limits-and-usage; `phases/whole-skill-setup` computes that threshold from the fixed floor `target_pull_cost + (15 × 3 × per_endpoint_cost)`, which models neither rows nor fields.
- Cost accounting already exists per pull: `recordCost()` appends `{endpoint, cost, cost_warning}` line items from `x-api-units-cost-total-actual` and accumulates `manifest.quota_cost` — projection can extend this surface rather than invent a new one.
- Downstream field consumers constrain the trim: `analysis/ahrefs-spam-signals` grades target **and** competitors against fields including `traffic`; toxicity tiering (target-only) gates rules on `body_scrape_sentinels`, which implies snippet consumption on the target path only. `ungraded` is already reserved for missing required Ahrefs fields, so a trimmed competitor pull has a defined degradation path.
- Once every pull carries a `limit`, worst-case cost is deterministic arithmetic (rows × per-row field units, 50-unit request minimum); Ahrefs additionally exposes `x-api-units-cost-total` on free-target requests for live calibration.

## Decision Framing

1. **Where shape differentiation lives:** reuse `CompetitorInvocationContext.pull_scope` to select between a target shape and a competitor shape inside the existing three endpoint leaves, versus introducing separate competitor leaf variants. Host-codebase fit strongly favors reusing the existing context bundle.
2. **Competitor `traffic` field:** the seed says drop `traffic` (10 units/row); `analysis/ahrefs-spam-signals` lists `traffic` as a graded field for competitors too. Either keep it on competitor pulls (cost) or accept `ungraded` degradation for traffic-dependent competitor rules (the contract already defines this path). Needs an explicit call.
3. **Projection mechanism:** pure arithmetic from a documented per-field price table (no extra API call, deterministic, requires a pricing reference kit doc) versus live free-target probe reading `x-api-units-cost-total` (live-calibrated, but adds data-pull-shaped calls to preflight, where the doctor's contract currently forbids them). Hybrid possible: arithmetic as the gate, probe as optional calibration.
4. **Where the competitor cap binds:** at discovery (query fewer clusters/candidates) versus at pull time (truncate `manifest.competitors[]` to N). Discovery-side capping also saves SERP units; pull-side capping preserves discovery breadth for the report.
5. **Target bound shape:** `limit` + `order_by` versus `where` filters (dofollow / DR floor) versus both — must keep the low-authority long tail visible enough for toxicity/disavow.

## Detailed Checklist

### Workstream A — Bounded pull shapes

- [ ] Define the competitor query shape for `all-backlinks`: `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100` (configurable), trimmed `select` per the field-consumer decision (Fork 2).
- [ ] Define the bounded target query shape for `all-backlinks`: trimmed `select` (drop unused fields), explicit bound (`limit` and/or `where`) that retains toxicity/disavow tail coverage; record any truncation in the manifest.
- [ ] Apply caps/trims to `anchors` and `refdomains` endpoints for both scopes (cheaper endpoints, same discipline).
- [ ] Update the three leaf `.md` contracts and `ahrefs-rest.ts` / `run-ahrefs.ts` in lockstep; thread `pull_scope` into query construction.
- [ ] Keep canonical CSV headers stable (absent fields write empty values) so `data/csv-normalise` and fixtures remain parseable; verify downstream `ungraded` handling.

### Workstream B — Competitor cap

- [ ] Add a configurable competitor cap (default 3) through `phases/whole-skill-setup` optional input into `manifest.discovery`.
- [ ] Honor the cap per Fork 4 (discovery-side and/or pull-side); update `analysis/competitor-discovery.md` and/or `data/ahrefs-competitor-pull.md` plus runner dispatch.
- [ ] Record capped-out candidates (exclusions or notes) so nothing is silently dropped.

### Workstream C — Preflight cost projection

- [ ] Replace the `phases/whole-skill-setup` fixed-floor formula with a projection per Fork 3; persist `manifest.projected_quota_cost` (and per-pull projections).
- [ ] Pass the projection-derived value as `min_quota_threshold` to `prep/ahrefs-credentials-doctor` (doctor mechanics unchanged unless probe lives there).
- [ ] Surface the projected number at the post-preflight checkpoint entry; operator approves a number, not a floor.
- [ ] Extend the run accounting with projected-vs-actual reconciliation against `manifest.quota_cost` / `manifest.pulls[]`.

### Workstream D — Field-cost documentation

- [ ] Add a per-field unit-cost reference to the skill kit (registered through `kit/INDEX.md`), stating per-row × per-field billing, the 50-unit request minimum, and expensive fields (`traffic` 10 units/row).
- [ ] State select-set minimization as a first-class rule in each Ahrefs leaf contract.

### Workstream E — Verification and regression

- [ ] Update `kit/fixtures/canonical-pull/` and `scripts/verify-canonical-pull-fixture.py` for the new shapes; keep offline-only test discipline.
- [ ] Regression: toxicity tiering, disavow tail build, spam signals, competitor benchmark all still produce contract-valid output from bounded pulls.
- [ ] Regression: CSV mode untouched; manifest accounting fields backward-compatible.
- [ ] Verify the acceptance arithmetic: three competitors × ~600 units (probe-validated lean shape) plus bounded target pull lands in low thousands.

## Acceptance Criteria

- A full API-mode run against a target with three competitors consumes on the order of low-thousands of units, with competitor pulls bounded to the top-N-by-DR per-domain slice (~600 units per competitor for the lean shape).
- No Ahrefs pull leaf issues an unbounded (no-`limit`) `aggregation=all` request as its default path.
- The `select` set on every Ahrefs leaf contains only fields the downstream analysis consumes; `traffic` and snippets are not selected unless a consumer requires them.
- The competitor count is capped (default 3) and configurable through manifest setup.
- Preflight produces and records a projected unit cost and the post-preflight checkpoint surfaces it before any paid pull.
- Target-pull depth sufficient for toxicity/disavow is retained while still field-trimmed and bounded.

## Done Means

The synthesized decision resolves all five forks, the checklist above is execution-ready, and the implementation phase can change the pull contract without re-opening what "bounded" means for any leaf.

## Addendum Log

- 2026-06-10: Brief created from portable seed `issues/open/ahrefs-cost-contract.md` via consult-issue import flow.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- issues/config.yaml

## Doc/Code Tensions

- Seed anchor `data/ahrefs-backlinks-pull.md` step 6 (`aggregation=all`, `mode=subdomains`, no `limit`, 18-field `select` incl. `traffic`) — confirmed against both the leaf doc and the live `ahrefs-rest.ts` `backlinks()` query; doc and code agree with each other and diverge from the economic intent. (confirmed)
- Seed anchor `prep/ahrefs-credentials-doctor.md` fixed-floor threshold (`target_pull_cost + 15 × 3 × per_endpoint_cost`, supplied by `phases/whole-skill-setup`) — confirmed in both files; the doctor explicitly does not model row-driven cost. (confirmed)
- Seed anchor `data/ahrefs-competitor-pull.md` step 6 (re-runs all three endpoint leaves inline per competitor via `CompetitorInvocationContext`, inheriting the uncapped target shape) — confirmed; `pull_scope` exists in the bundle but does not influence query shape in `ahrefs-rest.ts`. (confirmed)
- Seed anchor `analysis/competitor-discovery.md` fixed `discovery_cap: 15` (top-five clusters × `limit=3`) — confirmed in the leaf doc and `run-ahrefs.ts` grouping logic. (confirmed)
- New tension: the seed's recommended trimmed competitor `select` drops `traffic`, but the `reference-index.md` row for `analysis/ahrefs-spam-signals` documents `traffic` as a graded field for target **and** competitor pulls; dropping it pushes traffic-dependent competitor rules into the contract's `ungraded` path. Resolved as planning Fork 2 — must be decided, not assumed. (diverged)
