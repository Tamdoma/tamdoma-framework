# Position

Codex recommends implementing this as a contract-first extension of the existing backlink audit surfaces, not as a new competitive-analysis lane. The current runtime already has the right ownership boundaries: setup owns manifest inputs and projected cost, pull owns the flat competitor pull list, analysis owns the benchmark, diff, and report inputs, and promotion owns the nine-artifact canonical pack (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`).

The safest execution shape is to make the segmented contract representable before changing behavior. First pin the setup inputs, manifest discovery cohort state, benchmark union, CSV vocabulary, and diff sentinel shape in the relevant subroutine contracts and runner types. Then wire the declared-competitor path and segmented benchmark loop. SERP depth/filter/query changes should stay sequenced behind the inherited sibling dependency because the live discovery runner still calls one fixed SERP endpoint with fixed `limit=3` and top-five cluster selection (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`).

The key implementation invariant is that `manifest.competitors[]` remains the deduped pull authority, while `manifest.discovery.cohorts` becomes the segmented benchmark authority only when segmentation setup inputs are present. The current runner already dedupes competitors by slug and merges `source_clusters[]`, then applies `competitor_pull_cap` after ranking, so re-keying the pull cache would increase blast radius without solving the issue (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`).

For the benchmark, add a discriminated output union by introducing `SegmentedCompetitorBenchmark` with `schema_version: 2` and `cohorts: Record<cluster_id, CompetitorBenchmarkCohort>`, while preserving the existing six-field `CompetitorBenchmark` on the unchanged path. The current benchmark subroutine has a single `CompetitorBenchmark` type and explicitly documents one inherited comparison lens, so the segmented implementation should loop the existing bucket, cluster, and observation work per cohort instead of introducing a second classifier (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`).

Cost should be implemented by extending `projectAhrefsRunCost`, not by adding a separate estimate. The existing setup phase dispatches `project-cost` before the credentials doctor, and the runner writes `manifest.projected_quota_cost` plus `manifest.projected_pulls[]`; that is exactly where active cohort count, `serp_depth`, deduped competitor pulls, and `max_discovery_units` should be represented (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`, `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`).

Diff needs a deliberate migration sentinel branch. The current diff contract returns a baseline only when the prior pack path is absent and otherwise hard-fails incompatible prior artifact schema versions, so an old blended pack at the same path cannot be treated as an ordinary first run without changing the contract (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`, `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`).

# Recommended Direction

Implement in five passes.

Pass 1: contract and type shape. Update `analysis/competitor-discovery.md`, `analysis/competitor-benchmark.md`, `phases/whole-skill-setup.md`, `phases/whole-skill-analysis.md`, `report/render-team-report.md`, `report/render-client-report.md`, `analysis/diff-vs-prior-run.md`, `libraries/run-diff-contract.md`, and the relevant runner-local TypeScript types so every downstream surface has one vocabulary: setup segmentation inputs, flat pull list, `manifest.discovery.cohorts`, legacy benchmark shape, segmented benchmark shape, leading `cluster_id` CSV column, and migration baseline sentinel (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`, `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`).

Pass 2: declared competitors and cohort construction. Extend setup manifest handling and `run-ahrefs.ts` so `discovery.competitive_lines[]` and `discovery.declared_competitors` select segmented mode, declared lines skip SERP, declarations normalize through the existing slug derivation rule, and `manifest.discovery.cohorts` is emitted in ascending `cluster_id` order. For SERP-sourced cohorts, derive membership from `source_clusters[]` at write time; after that, read the cohort record as the benchmark authority (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`).

Pass 3: benchmark and analysis flow. Teach `analysis/competitor-benchmark` to accept either the legacy global competitor set or segmented cohort membership, then produce either the legacy six-field object or `SegmentedCompetitorBenchmark`. Keep the existing no-competitor branch semantics per cohort and namespace segmented observation IDs with `@line:<cluster_id>` as the planning decision requires (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`).

Pass 4: render, diff, and promotion consumers. Update report inputs to consume the benchmark union, render per-line tables and qualitative client findings for segmented artifacts, add composite `cluster_id` diff keys for segmented-to-segmented runs, and add the old-blended-pack migration baseline branch. Keep promotion limited to the same nine artifact names; only the contents of `competitor-benchmark.csv` and `diff.json` change in segmented mode (`.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`).

Pass 5: fixtures and verification. Add fixture coverage before broad live-flow edits: a byte-equivalent legacy case, a segmented two-cohort case with one declared cohort and one SERP cohort, an operator-scoped one-cohort segmented case, a segmented promotion smoke case, and a migration fixture against an old blended prior pack. The existing verification lanes to extend are the Ahrefs runner tests, canonical pull verifier, diff verifier, renderer fixture sets, and promotion smoke script (`.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`, `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`).

# Risks

The main regression risk is accidentally treating an operator-scoped single-line segmented run as the unchanged legacy path. The discriminator must be setup-input presence, not cohort count, because the one-cohort segmented path still needs `cohort_source` and lens metadata.

The highest blast-radius risk is re-keying competitor pulls by cohort. The existing pull path reads `manifest.competitors[]`, sorts by `discovery_rank`, applies the run-level cap, and writes `raw/competitors/<slug>/`; changing that physical cache layout would touch more code than the issue needs (`.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`, `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`).

The easiest contract mistake is duplicating run-level state into cohort records. `discovery_cap`, `competitor_pull_cap`, exclusions, pull failures, and cost projection already have run-level homes, and duplicating them per cohort would create two authorities (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`).

The reporting risk is letting the client report's five fixed findings collapse back to a single blended competitive narrative. The current renderer contract has exactly five `### Finding N` headings, so the segmented interleave must feed that existing selection surface instead of adding an unbounded findings section (`.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`).

The sequencing risk is SERP churn. The declared-competitor path, benchmark union, reports, diff, and fixtures can proceed first; SERP depth, endpoint, and parser edits should wait until the inherited SERP-contract dependency is resolved.

# Simpler Alternative

A smaller first implementation could ship only operator-declared competitors plus segmented benchmark/report/diff handling, while leaving configurable SERP depth and `filter_national_brands` for the follow-on pass already called out in planning. This would solve the most urgent "known competitors for this line should not be borrowed by another line" failure without touching the unstable SERP endpoint surface.

I would not choose an even smaller "CSV/report-only" patch. If the benchmark JSON stays blended and only the report text groups rows, the promoted pack and next-run diff still carry the old defect under a nicer presentation layer.

# Checklist

- [ ] Update discovery contracts and runner-local types for optional `competitive_lines`, optional `declared_competitors`, optional `serp_depth`, optional `max_discovery_units`, and segmented-mode `manifest.discovery.cohorts`.
- [ ] Preserve legacy setup with no new required input and no emitted `manifest.discovery.cohorts` when segmentation inputs are absent.
- [ ] Normalize declared competitors through the existing host, registrable-domain, and slug derivation helpers.
- [ ] Build flat `manifest.competitors[]` as the deduped pull list and `manifest.discovery.cohorts` as the segmented benchmark authority.
- [ ] Keep `discovery_cap`, `competitor_pull_cap`, exclusions, pull failures, projected pulls, and quota cost at run level.
- [ ] Extend `projectAhrefsRunCost` and `project-cost` output for cohort count, `serp_depth`, deduped competitor pulls, and the operator ceiling.
- [ ] Preserve the current `CompetitorBenchmark` JSON and CSV byte-for-byte on the unchanged path.
- [ ] Add `SegmentedCompetitorBenchmark` with `schema_version: 2` and per-cohort `target`, `cohort_source`, `lens`, `competitors`, `cluster_shape`, `observations`, and `competitor_count`.
- [ ] Iterate segmented cohorts in ascending `cluster_id` order for JSON, CSV, observations, reports, and fixtures.
- [ ] Add leading `cluster_id` to segmented `competitor-benchmark.csv`; keep legacy CSV unchanged.
- [ ] Update `whole-skill-analysis` and report renderer contracts to consume the benchmark union.
- [ ] Update team report output for per-line cohort tables.
- [ ] Update client report selection so the fixed five finding slots interleave segmented competitive findings deterministically.
- [ ] Add segmented-to-segmented diff keys on `(cluster_id, row key)`.
- [ ] Add an old-blended-prior-pack migration baseline branch distinct from the existing no-prior-pack baseline.
- [ ] Keep the promotion allowlist at exactly nine artifact names and update only allowed artifact contents.
- [ ] Add or extend `ahrefs-runner.test.ts` cases for declared competitors, segmented discriminator behavior, run-level cap preservation, and projected-cost math.
- [ ] Extend canonical fixture verification for flat pull list plus cohort authority.
- [ ] Extend diff fixtures for segmented-to-segmented and old-blended migration baseline.
- [ ] Extend renderer fixtures for team per-line tables and client five-slot interleave.
- [ ] Extend promotion smoke coverage for segmented `competitor-benchmark.csv` and segmented `diff.json`.
- [ ] Run the focused verification lanes after implementation: `bun test .claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`, renderer fixture verification, and `bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`.

## Rebuttal Addendum

Claude's implementation position improves the execution order in three places I would adopt directly.

First, the regression-floor wave should come before contract edits. My independent position put fixtures in the final pass, but Claude is right that byte-equivalence needs to be captured before the implementation starts reshaping contracts. The unchanged path is the highest-risk invariant in the brief, and the current runner already has focused Ahrefs runner tests plus canonical and diff fixture verifiers that can serve as the pattern for a pre-edit golden check (`.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`).

Second, Claude's `competitor-benchmark.csv` ownership concern is real. The live benchmark subroutine declares only `analysis/competitor-benchmark.json`, while `competitor-benchmark.csv` is consumed by diff and promoted by the nine-artifact promotion contract (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`). Before implementing the leading `cluster_id` column, the implementation should locate any existing writer across the repo and either extend that writer or explicitly assign CSV emission to `analysis/competitor-benchmark`. I would make that a Wave 1/2 precondition, not leave it as an incidental discovery during report or diff work.

Third, Claude's migration-branch ordering is the right implementation detail. The current diff procedure checks for a missing prior pack, then required artifacts, then schema compatibility; incompatible prior schema versions HALT (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`, `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`). The old-blended-pack migration branch must therefore run after prior artifact presence is known and before the schema-version HALT, otherwise the migration baseline can never fire.

The main point I would not let pass silently is the proposed `competitor_pull_cap` reinterpretation. Claude correctly identifies the starvation risk, but the live contract is explicit today: `manifest.discovery.competitor_pull_cap` is applied after dedupe to `manifest.competitors[]` and caps competitor count globally, not endpoint rows (`.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`, `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`). The synthesized planning decision also says caps stay at run-level homes and cost is bounded through the single `project-cost` lane. Treating the same field as "per cohort" in segmented mode would be a meaningful semantic change. It may be the better product behavior, but it needs to be pinned as a deliberate synthesis decision with an exact invariant, not smuggled in as implementation arithmetic.

My preferred resolution is: preserve legacy `competitor_pull_cap` semantics on the unchanged path, and in segmented mode make the cap behavior explicit before code changes. If synthesis chooses per-cohort selection, the plan should say that each cohort contributes up to `competitor_pull_cap` candidate members before global dedupe, while `discovery.max_discovery_units` gates the projected cost. If synthesis keeps the current run-total meaning, then the implementation must add tests for honest empty or pull-excluded cohorts so starvation is visible instead of silently borrowing another line's competitors. Either path can fit the codebase, but the artifact contract and the cost projection must choose one.

I also agree with Claude's split between Waves 1-3 and the gated SERP reach work, with one caveat: `filter_national_brands` touches the same discovery surface as the open SERP sibling even if it does not touch the endpoint/parser path. It can be an isolated diff, but it still needs the same rebase-and-reverify discipline as the rest of `analysis/competitor-discovery` because that file currently owns top-cluster selection, filtering, exclusions, and manifest persistence in one procedure (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`).

Net: I would merge Claude's wave ordering, CSV-writer precondition, pre-HALT migration branch placement, and early golden fixtures into the implementation plan. I would send the pull-cap question to synthesis as the only material unresolved fork: same field as run-total cap, or same field as per-cohort candidate cap in segmented mode with `max_discovery_units` as the brake.

## Addendum Log

- 2026-06-08 - Scaffold created during seed import.
- 2026-06-11 - Codex independent implementation position written from the synthesized planning brief and live implementation surfaces.
- 2026-06-11 - Codex rebuttal addendum written against Claude's independent implementation position.
