# Implementation Brief

Issue root: `issues/open/single-cohort-benchmark/`
Seed: `issues/open/single-cohort-benchmark.md`

## Inherited Intent Snapshot

- **Requested change**: Segment the competitive half of `backlink-portfolio-audit` by service line — per-line discovery, per-line benchmark under a per-line lens, per-line reporting — replacing the single global cohort and blended benchmark, while preserving today's single-line behavior.
- **Execution outcome sought**: A multi-line audit yields one cohort and one benchmark per operator-targeted line, reported independently with no cross-line leakage; a single-line client gets byte-equivalent output with no added required input.
- **Why this implementation matters now**: Inherited from planning — the collapse is baked into the shared `competitor-discovery` and `competitor-benchmark` contracts, so every multi-line audit reproduces it.
- **Constraints and exclusions**: Inherited from planning — competitive half only; no single-line regression; operator-supplied competitors as a designed contract, not mid-run manifest editing; preserve the nine-artifact promotion allowlist and disavow non-promotion; honest per-line exclusion records distinct from analyst overrides.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — extend the existing `cluster_id` taxonomy, locked types, and filter/exclusion records rather than introducing parallel schemes.
- **Execution trigger**: Implementation synthesis is complete and the operator approves this brief as execution-ready (`I-synth` → `I-ready`).

## Implementation Scope

Translate the pinned planning contract (`planning/plan.md` `## Decision`) into ordered edits across four surface kinds:

1. **Subroutine markdown contracts** — `analysis/competitor-discovery.md`, `analysis/competitor-benchmark.md`, `phases/whole-skill-setup.md`, `phases/whole-skill-analysis.md`, `report/render-team-report.md`, `report/render-client-report.md`, `analysis/diff-vs-prior-run.md`, `data/ahrefs-competitor-pull.md` (all under `.claude/skills/test-audit-backlink-portfolio/subroutines/`), plus `libraries/run-diff-contract.md`.
2. **Runner TypeScript** — `scripts/run-ahrefs.ts` (discovery persist, declared path, pull selection, `project-cost` dispatch) and `scripts/libraries/ahrefs-cost.ts` (segmented projection).
3. **Promotion/diff/report consumers** — promotion allowlist contents unchanged in shape; segmented `competitor-benchmark.csv` and `diff.json` contents.
4. **Fixtures and verification** — golden-copy regression fixture (new), segmented fixtures under `kit/fixtures/`, and the existing verification lanes: `scripts/test/ahrefs-runner.test.ts`, `scripts/verify-canonical-pull-fixture.py`, `scripts/verify-diff-fixture.py`, renderer fixture sets, `scripts/smoke-promotion.ts`.

The planning contract is binding and is not re-decided here. One planning under-pin is resolved by this synthesis (segmented `competitor_pull_cap` application — see `## Ordered Execution Structure`, Wave 2, and `## Doc/Code Tensions`).

## Non-Goals

Inherited from planning: no forced series; no target-side analysis; no parallel taxonomy/classifier; no added required input on the single-line path; no promotion-allowlist expansion. Implementation-specific: no re-keying of the pull pipeline or `raw/competitors/<slug>/` cache layout; no per-cohort copies of caps, exclusions, or cost state; no SERP endpoint/query/parser edits before `serp-discovery-contract` merges; no second cost-projection lane.

## Deliverables

- Golden-copy byte-equivalence fixture plus verification script (regression floor, captured pre-edit).
- Two-shape benchmark contract in `analysis/competitor-benchmark.md` Locked Types plus the per-cohort procedure loop, per-cohort lens, namespaced observation IDs, and rewritten `## Comparative Inheritance Limitation`.
- `manifest.discovery.cohorts` write in `analysis/competitor-discovery.md` and `run-ahrefs.ts`, gated on segmentation inputs; declared-competitor path skipping SERP.
- Four optional `discovery.*` setup inputs in `phases/whole-skill-setup.md` flowing through the `project-cost` dispatch; segmented projection in `ahrefs-cost.ts` with the `max_discovery_units` ceiling gating at the credentials-doctor checkpoint.
- Per-cohort pull-cap selection in the pull path with honest `pull_excluded[]` records (segmented mode only).
- `filter_national_brands` default-filter class with `SerpExclusionRecord` drops, landed as an isolated diff.
- Pinned `competitor-benchmark.csv` writer; segmented CSV with leading `cluster_id` column; legacy CSV byte-pinned.
- Composite (`cluster_id`, row key) diff keys and the old-blended-pack migration clean-break branch positioned before the schema-version HALT.
- Per-line cohort tables in the team report; pinned five-findings round-robin interleave in the client report.
- Gated SERP reach (`serp_depth` wiring, `competitive_lines` selection, derived `discovery_cap`) after `serp-discovery-contract` merges.
- Full fixture suite: byte-equivalent legacy case, two-cohort segmented case (one declared + one SERP), one-cohort operator-scoped case, segmented-to-segmented diff case, blended-prior migration case, segmented promotion smoke.
- Blueprint `## Skill Gap Analysis` reconciliation in `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: loop the existing bucket/cluster/observation computation per cohort (no second classifier); extend `projectAhrefsRunCost` (no parallel formula); reuse the existing slug-derivation, exclusion-record, baseline-sentinel, and atomic-write patterns.

## Risks

1. **Byte-equivalence regression (high impact, structurally mitigated).** Any always-on field in manifest, benchmark JSON, CSV, or `diff.json` breaks the no-segmentation-input path. Mitigation: Wave 1 golden copies exist before any edit; every later wave re-runs the byte check; any diff on the legacy path is a stop-the-line failure.
2. **Segmented pull-cap arithmetic is a deliberate semantic change (medium, resolved here).** The live pull applies the cap as a run total over cluster-weighted ranking, which deterministically starves later lines on segmented runs. This synthesis pins per-cohort application in segmented mode (exact invariant in Wave 2); legacy runs keep run-total semantics byte-for-byte. Projected cost rises with line count by design; `max_discovery_units` plus preflight disclosure is the brake.
3. **A hidden `competitor-benchmark.csv` writer (medium).** No subroutine documents emitting the CSV. Before pinning emission into `analysis/competitor-benchmark`, run a repo-wide search for emission references; if a real writer surfaces, extend it instead of creating a second authority.
4. **Same-file collisions with two P-draft siblings (high if unmanaged).** Wave 2 and both siblings edit `analysis/competitor-discovery.md`. Mitigation: Wave 2 touches only the persist step, declared-path branch, and filter list — the off-endpoint boundary is stated in the edit itself; all query/endpoint/parser/depth edits wait in Wave 4 behind `serp-discovery-contract`; rebase-and-reverify (including the byte check) is an explicit step whenever either sibling merges. `filter_national_brands` is an isolated diff but follows the same rebase-and-reverify discipline.
5. **Migration branch ordered after the schema HALT (medium).** If the clean-break check lands after the step-5 version HALT in `diff-vs-prior-run.md`, the first segmented run against a blended pack hard-fails instead of baselining. The procedure edit pins the check between current steps 4 and 5; the migration fixture asserts the baseline notice, not a HALT.
6. **Renderer gates rejecting new content (low).** Per-line tables and interleaved findings must pass the existing citation resolver and forbidden-language scan; the multi-line render fixture covers both reports end-to-end.

## Ordered Execution Structure

Four ordered waves. The regression floor is captured before any contract edit; contract shapes are made representable before behavior changes within each wave; SERP-surface work is gated last per the inherited sequencing. Waves 1–3 are merge-ready without either sibling and may ship as a first merge (the operator-declared path is the immediate fix for brand-dominated lines); Wave 4 follows `serp-discovery-contract`.

### Wave 1 — pin the regression floor (no behavior changes)

- [ ] Capture golden copies byte-for-byte before any edit: legacy single-line `manifest.json`, `analysis/competitor-benchmark.json`, and `competitor-benchmark.csv`, sourced from the existing fixture trees under `kit/fixtures/`, stored as a new fixture case.
- [ ] Byte-comparison verification script following the existing `scripts/verify-*.py` convention; wired to re-run after every wave. Any legacy-path diff is stop-the-line.
- [ ] Repo-wide search for any existing `competitor-benchmark.csv` emission reference (skill tree, workspace blueprints, phase contracts). Outcome pins the Wave 3 CSV decision: extend the located writer, or assign emission to `analysis/competitor-benchmark`.

### Wave 2 — contracts, cohort model, lens, declared path, cost (no SERP endpoint surface)

- [ ] `analysis/competitor-benchmark.md`: Locked Types gain `SegmentedCompetitorBenchmark` / `CompetitorBenchmarkCohort` exactly as pinned in planning `## Decision`; legacy `CompetitorBenchmark` six fields untouched, no discriminator added to legacy JSON. Procedure steps 3–6 loop per active cohort under that cohort's lens (per-cohort `target` distribution, observation IDs namespaced `<observation_id>@line:<cluster_id>`); the no-competitor branch applies per cohort. `## Comparative Inheritance Limitation` rewritten: segmented runs scope `service_tokens` + the `cluster_taxonomy` slice per line with the honest residual that `location_tokens` and `body_scrape_sentinels` stay target-global; the legacy statement is preserved for legacy runs.
- [ ] `analysis/competitor-discovery.md`: the persist step (currently step 10) additionally writes `manifest.discovery.cohorts` — ascending `cluster_id` map; `cohort_source`; `members[]`; `queried_keyword` on SERP records only — only when segmentation inputs are present. SERP membership derives deterministically from `source_clusters[]` at write time; after the write the cohort record is the sole benchmark authority. Declared lines skip SERP and normalize through the existing slug-derivation rule (multi-segment-TLD override documented). The edit states its own boundary: persist step, declared-path branch, and filter list only — no endpoint/query/parser/depth changes (those are Wave 4).
- [ ] Serialization discriminator: segmented shapes if and only if `discovery.competitive_lines` or `discovery.declared_competitors` is present in setup — even when exactly one cohort results.
- [ ] `phases/whole-skill-setup.md`: manifest-init step carries the four optional `discovery.*` inputs (`competitive_lines`, `declared_competitors`, `serp_depth` default 3, `max_discovery_units`); the `project-cost` dispatch passes them; the `max_discovery_units` ceiling gates at the same credentials-doctor checkpoint that already consumes `projected_quota_cost`; verification checklist lines added.
- [ ] **Segmented pull-cap invariant (resolved fork — binding).** Legacy runs: `competitor_pull_cap` keeps its exact current semantics (run-total `slice(0, cap)` over `discovery_rank` ordering) byte-for-byte. Segmented runs: each active cohort contributes up to `competitor_pull_cap` members to the deduped pull set, selected within the cohort by `discovery_rank` then `competitor_slug`; a domain selected by multiple cohorts is pulled once; members beyond a cohort's cap are recorded in `manifest.discovery.pull_excluded[]` with `reason: competitor_pull_cap` as today. The cap field stays at its single run-level home (`manifest.discovery.competitor_pull_cap`); only its segmented application is per-cohort. Update `data/ahrefs-competitor-pull.md` and the pull selection in `run-ahrefs.ts` accordingly.
- [ ] `scripts/libraries/ahrefs-cost.ts` + `run-ahrefs.ts` `project-cost`: segmented projection replaces the constant discovery term with SERP-sourced-cohort count × `max(50, serp_depth × per-row cost)` and projects competitor pulls at the conservative upper bound (active cohorts × `competitor_pull_cap`, since dedupe is unknowable preflight), disclosed via `manifest.projected_quota_cost` and gated by `max_discovery_units`. Legacy projection unchanged. Coverage in `scripts/test/ahrefs-runner.test.ts` for declared competitors, discriminator behavior, per-cohort cap selection, legacy cap preservation, and projected-cost math.
- [ ] `filter_national_brands` default class added to `## Default Filters` (distinct from the aggregator list); drops recorded as `SerpExclusionRecord` with `matched_filter_rule` and `filter_source: "default"`; analyst opt-outs via the existing `filter_overrides[]` channel. Lands as a small isolated diff with the same rebase-and-reverify discipline as the rest of `competitor-discovery`.
- [ ] Re-run the Wave 1 byte check.

### Wave 3 — CSV, diff, reports (consumes Wave 2 shapes)

- [ ] Pin the `competitor-benchmark.csv` writer per the Wave 1 search outcome: extend the located writer, or assign emission to `analysis/competitor-benchmark` (same data authority, same temp-file-plus-atomic-rename pattern as the JSON). Document the legacy column set from the live fixture CSVs under `kit/fixtures/diff-vs-prior-run/*/current-run/competitor-benchmark.csv`; segmented CSV gains the leading `cluster_id` column; legacy CSV byte-pinned.
- [ ] `libraries/run-diff-contract.md` + `analysis/diff-vs-prior-run.md`: segmented-to-segmented rows key on the composite (`cluster_id`, existing row key); the migration clean-break branch — prior pack present, prior benchmark blended (`schema_version` 0/1), current run segmented — returns the migration baseline notice modeled on `BaselineSentinel`, checked **before** the step-5 schema-version HALT. Any new RunDiff field rides only the segmented/migration path so legacy `diff.json` bytes hold.
- [ ] `report/render-team-report.md`: section 7 renders per-line cohort tables in ascending `cluster_id` order, including `cohort_source` and the lens record.
- [ ] `report/render-client-report.md`: the five-findings selection gains the pinned interleave — round-robin across targeted lines ascending by `cluster_id`, then the existing selection order within each line; citation and forbidden-prescription-language gates apply unchanged to per-line content.
- [ ] Determinism rule enforced everywhere: cohort iteration is ascending `cluster_id` across JSON map emission, CSV rows, observations, and report sections.
- [ ] Re-run the Wave 1 byte check.

### Wave 4 — gated SERP reach + final verification

- [ ] After `serp-discovery-contract` merges: wire `discovery.serp_depth` into the SERP call (today's `limit=3` stays the default), replace top-five-cluster selection with the operator's `competitive_lines` on segmented runs, derive `discovery_cap` as lines × depth on segmented runs only (legacy literal 15 unchanged). Coordinate cohort-derivation semantics with `cluster-taxonomy-contract` before pinning.
- [ ] Multi-line fixture (one SERP cohort + one operator-declared cohort): no cross-line member or vocabulary leakage; honest empty-cohort rendering in both reports.
- [ ] One-cohort segmented fixture: operator-scoped single line serializes segmented (discriminator correctness).
- [ ] Diff fixtures as new numbered cases under `kit/fixtures/diff-vs-prior-run/`: segmented-to-segmented composite-key case; blended-prior migration case asserting the baseline notice, not a HALT.
- [ ] Promotion smoke (`scripts/smoke-promotion.ts`) on a segmented pack: clean, poison, unjustified, cumulative; allowlist holds at exactly nine artifacts.
- [ ] Blueprint `## Skill Gap Analysis` reconciliation; subroutine `## Verification` checklists updated; segmented type name, JSON schema, CSV header, and fixtures all unambiguously cluster-keyed (the `cohort_key` compensation).
- [ ] Full verification sweep: `bun test .claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`, renderer fixture verification, `bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`, and the Wave 1 byte check.

## Review Addendum

Pending.

## Regression Checklist

- [ ] Single-line, no-segmentation-input run: `manifest.json`, `analysis/competitor-benchmark.json`, `competitor-benchmark.csv`, and `diff.json` byte-identical to the Wave 1 golden copies after every wave.
- [ ] Legacy `competitor_pull_cap` semantics (run-total slice over `discovery_rank` ordering) unchanged on the legacy path; `ahrefs-runner.test.ts` asserts it.
- [ ] Legacy cost projection unchanged: `projectAhrefsRunCost` output identical for runs without segmentation inputs.
- [ ] No new required operator input anywhere on the single-line path.
- [ ] Promotion allowlist remains exactly nine artifact names; disavow non-promotion intact.
- [ ] Existing no-prior-pack baseline sentinel and the step-5 schema HALT both still fire on their original conditions (the migration branch narrows neither).
- [ ] Existing renderer citation and forbidden-language gates pass on legacy fixture content unchanged.
- [ ] Flat `exclusions[]` audit list semantics preserved (records carry `source_cluster_id`; no per-cohort nesting).
- [ ] Rebase-and-reverify (full sweep including the byte check) whenever `serp-discovery-contract` or `cluster-taxonomy-contract` merges.

## Rollout Notes

- Stage delivery as two merges: Waves 1–3 ship first (declared-competitor path, cohort model, lens, CSV/diff/report — the robertbpayne-class fix with zero SERP-surface risk); Wave 4 ships behind `serp-discovery-contract`. This is sequencing within the approved scope, not a scope cut.
- The first segmented run against an existing client's old blended pack takes the migration baseline branch; the operator should expect a baseline notice instead of a diff on that one run, with segmented-to-segmented diffs resuming next run.
- Segmented runs project higher pull spend by design (per-cohort cap contribution); the preflight disclosure plus the `max_discovery_units` ceiling at the credentials-doctor checkpoint is the operator's cost control.

## Done Means

The pinned two-shape contract is live end-to-end: legacy runs are byte-identical to the golden copies; segmented runs produce per-cohort benchmarks under per-line lenses with no pull-gate starvation (every targeted line can receive up to the cap's worth of members), honest empty-cohort reporting, per-line rendering in both reports, composite-key diffs with the migration baseline, and all verification lanes green.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`
- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`
- `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

## Doc/Code Tensions

- `competitor-benchmark.csv` has no documented writer: `analysis/competitor-benchmark.md` persists only `analysis/competitor-benchmark.json` (Procedure step 7), while the CSV is promotion-allowlist artifact 6 in `finalize/promote-deliverable.md` and a named diff input in `analysis/diff-vs-prior-run.md`. Resolved in this synthesis: Wave 1 searches repo-wide for a real writer; Wave 3 extends it if found, otherwise pins emission into `analysis/competitor-benchmark`. (diverged, resolved)
- The live pull cap deterministically starves later lines on segmented runs: `run-ahrefs.ts` assigns `discovery_rank` from `min(clusterOrder[cluster_id] * 100 + serp_rank_at_discovery)` then takes `slice(0, competitor_pull_cap)` on that ordering, so cluster-1 members exhaust the run-total cap before later clusters contribute — structural zeroes through the pull gate, the defect class this issue removes. Planning pinned the cap's run-level home but not its segmented application. Resolved in this synthesis: per-cohort application in segmented mode with the exact invariant pinned in Wave 2; legacy semantics byte-for-byte. (diverged, resolved)
- `discovery_cap: 15` and top-five-cluster selection are hardcoded as `5 * 3` in the discovery procedure; on segmented runs these become derived (`competitive_lines × serp_depth`) in Wave 4 while staying literally unchanged on the legacy path. (confirmed)
- `run-diff-contract.md` schema-version semantics (absent prior = `schema_version=0`, current reader expects `1`, mismatch surfaces deliberately) confirmed as the convention `schema_version: 2` plugs into; the migration clean-break branch is precisely "prior benchmark at version 0/1 while the current run is segmented." (confirmed)

## Addendum Log

- 2026-06-08 — Implementation scaffold created during seed import. Held pending planning synthesis and approval.
- 2026-06-11 — Implementation synthesis. Both independent positions plus both rebuttal addendums evaluated. Adopted Claude's four-wave ordering with the regression floor captured pre-edit (Codex conceded fixture-first), Codex's contract-representable-before-behavior staging within Wave 2, the CSV-writer search-then-pin precondition (both converged), and the pre-HALT migration-branch placement (both converged). Resolved the single surviving fork on live evidence: segmented `competitor_pull_cap` applies per cohort (each active cohort contributes up to the cap to the deduped pull set) with legacy run-total semantics byte-pinned, conservative cohorts × cap preflight projection, and `max_discovery_units` as the brake — the cluster-weighted `discovery_rank` ordering makes run-total starvation deterministic, recreating the seed defect. Codex's `filter_national_brands` rebase-discipline caveat and Claude's off-endpoint boundary statement folded in. Phase advances to I-synth awaiting operator approval.
