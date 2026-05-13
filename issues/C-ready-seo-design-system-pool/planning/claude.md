# Position

This is satellite-network infrastructure, not a generic design utility. The picker (`design-pick-from-pool`) is workspace `seo` and bound to the satellite-network industry enum, the section catalogs are bound to the same enum, and every other satellite-network surface uses the `pbn-` token. The blueprint, both new skills, and their schemas all live inside the satellite-network family.

The seed describes a real framework gap inside that family: there is no primitive that produces N coordinated design systems under a shared diversity invariant. But the seed's recommended direction is overbuilt. It commits to two leaves with no current satellite-network consumer (Astro theme-pack export, pool-side SVG slot bootstrap) and partitions the rest into 5 more leaves where 2 will do. Stripping those two leaves and consolidating the rest produces a blueprint that:

1. composes one existing generic skill (`design-create-design-system`), mirroring the `admin-bootstrap-operator-ds` precedent for N=variable instead of N=1, and
2. ships one genuinely new primitive — pairwise visual-diversity audit — under the `test-audit-pbn-...` family that already houses every other satellite-network audit (`test-audit-pbn-network`).

Everything else in the seed is either already-owned satellite-network infrastructure (the picker owns `.claude/shared/design-systems/<industry>/` discovery, the slug rule `<archetype>-<style>-<color>`, the POOL.md manifest schema, the per-site SVG slot layer via `design-bootstrap-image-slots`), the wrong workspace (`design` workspace does not exist; the only consumer lives in `seo`), or designing for a hypothetical consumer that the seed itself disclaims under its dependency-order discipline.

The pool's correct v1 deliverable shape is exactly what the picker consumes today: per-DS `{design-system.md, tokens.yaml}` plus a YAML-frontmatter `POOL.md`. Nothing more.

# Recommended Direction

## Scope

- 1 new blueprint `pbn-design-system-pool` under `.claude/workspaces/seo/blueprints/`.
- 1 new skill `design-create-pbn-design-pool` (composes `design-create-design-system` N times; owns input variation, generation loop, refuse-overwrite/extend, POOL.md emission, reroll loop).
- 1 new skill `test-audit-pbn-design-pool` (pairwise similarity scoring across 5 dimensions; emits cluster report).
- 0 new shared infrastructure. Reuse `.claude/shared/design-systems/<industry>/`, `pool-manifest-read.schema.json`, and `.claude/shared/section-catalogs/<industry>/sections.json`.

## Where this sits in the satellite-network flow

The pool is per-industry. The satellite-network operates per-network. The site-build path is:

```
1 industry  ->  1 pool of N DSes  ->  M networks targeting that industry  ->  K sites per network  ->  1 DS picked per site
```

`design-pick-from-pool` is the seam between pool and per-site work. The picker reads `industry` from `network_config`, discovers the pool at `.claude/shared/design-systems/<industry>/POOL.md`, and applies hash-seeded no-repeat selection within a network. The pool generator's job is to make that selection space exist and be visually-diverse enough that any picker-served subset is mutually distinct. This is why the diversity audit matters: the picker handles within-network no-repeat, but it cannot rescue a pool whose members are themselves clustered.

This per-industry scope also explains why `pbn-design-system-pool` does not adopt the per-network conventions used by `arch-randomize-pbn-anatomy`, `test-audit-pbn-network`, or `cast-pbn-status-report`. The `pbn-` token covers any satellite-network surface; it does not commit to per-network granularity.

## Workspace

`seo`. The picker `design-pick-from-pool` (the only known consumer) is `workspace: seo`. The section catalogs are bound to seo industries (`hvac|plumbing|roofing|electrical`). The pool's outputs are consumed exclusively inside the satellite-network build flow. The seed's `design` workspace does not exist, and creating one for a single tenant whose only consumer lives in `seo` adds complexity with no benefit.

## Skill partitioning

Two new skills cover everything that has a consumer today:

- `design-create-pbn-design-pool`: subroutines `prep/vary-input-bundles`, `phases/generate-pool`, `phases/reroll-clustered`, `connectors/spawn-design-skill`, `validation/preflight`, `finalize/write-pool-manifest`. Mirrors `admin-bootstrap-operator-ds`'s subroutine partition (which already wraps `design-create-design-system` once) and generalizes it to N spawns.
- `test-audit-pbn-design-pool`: subroutines `analysis/score-color-distance`, `analysis/score-typography-pairing`, `analysis/score-contrast-tier`, `analysis/score-surface-treatment`, `analysis/score-photo-treatment`, `analysis/aggregate-similarity`, `analysis/build-cluster-report`.

This partition satisfies the three scope gates in `.claude/docs/llm-context.md`:

- *Direct ask*: operators can name "create a design system pool for hvac" and "audit a design system pool". Both pass.
- *Single outcome*: pool folder + manifest; audit report. One deliverable class each.
- *Single reason to change*: pool-generation requirements vs. diversity-scoring requirements change independently — the audit math may be tuned across many releases without touching generation, and vice versa.

The seed's 7-leaf partition over-decomposes. An input-varier with no other consumer is a subroutine, not a skill (fails the "direct ask" gate). A manifest-writer with no consumer outside the pool generator is a subroutine. A theme-pack exporter with no consumer at all is not a primitive.

## Drop list

Drop both with confidence:

1. **Astro theme-pack exporter**. `dev-build-astro` is the framework's Astro authority for the satellite-network build pipeline (each site renders through `dev-build-astro` before `dev-anonymize-dom` and `dev-cf-pages-deploy`). It consumes mockups + content + component plans, not theme-packs from a pool. `design-pick-from-pool` emits `chosen-ds.json` + `layout-plan.json` and never reads theme-packs. There is no live consumer for `astro.config.mjs`, `tailwind.config.ts`, `src/layouts/BaseLayout.astro`, or a section component library inside the pool. The seed itself enforces "implementation order is enforced … sequenced after satellite-network ships so the contract is grounded in real consumer needs rather than guesses" — yet a theme-pack contract authored before any consumer is precisely the guess the seed forbids. Defer to v2 if a real consumer emerges.

2. **Pool-side SVG slot bootstrapper**. `design-bootstrap-image-slots` already owns SVG slot emission deterministically at the per-site `06-images/` level from persona + anatomy + chosen-DS tokens, and it explicitly coordinates with `dev-cf-pages-deploy` for slot substitution. The seed's coordination note ("the CF Pages deployer mounts those files into the consuming Astro project at `src/slots/` paths during build, replacing the pool's placeholder SVGs") presupposes a theme-pack contract that does not exist. Without the theme-pack, the pool-side placeholder slots have no destination. Drop.

## Diversity audit

The diversity audit is the genuine new primitive. Implement the full 5-dimension weighted similarity:

- LCH hue distance between dominant brand colors + neutral-warmth distance.
- Typography pairing distance (heading family, body family, scale ratio, weight contrast).
- WCAG contrast tier distance (primary-on-surface, accent-on-surface bands).
- Surface treatment classification distance (flat / glassy / textured / outlined from token presence).
- Photo-treatment distance (overlay strength, filter, aspect-ratio defaults), non-blocking when the `photo_treatment` token block is absent.

Aggregate to a single similarity in `[0, 1]` with configurable per-dimension weights. The numeric threshold is calibrated during implementation against real `design-create-design-system` outputs; the planning brief commits only that the threshold is configurable. The audit publishes `AUDIT.json` at the pool root with the matrix and the cluster set; the reroll loop reads `AUDIT.json` and re-spawns clustered DSes with fresh input bundles. The audit explicitly avoids reading `network_config.json` or any per-network state — pool quality is a pool-level property, evaluated once per industry, not re-evaluated per network.

## Generation mode

Sequential v1. `design-create-design-system` ships `sequential_only: true` and the wrapping skill should not invent concurrent-spawn semantics during the first cut. With `target_size` defaulting to 5, the wallclock cost is bounded. Parallel bounded-worker mode is a tractable v2 enhancement once halt and write-conflict semantics are settled.

## Default target_size = 5 implication

A 5-DS pool serves any number of satellite networks targeting the same industry. When a network has K > 5 sites, the picker enters `reuse_with_variance` mode and reuses DSes across sites with hash-seeded per-page layout variance. This means the pool generator's diversity invariant is doing double duty: it must keep the 5 DSes mutually distinct AND it must keep them robust enough that within-network reuse + variance does not produce visually similar sites. The audit threshold should be set tight enough that reuse-with-variance has real headroom; this calibration argument should land in `kit/quickref.md` once a real first hvac pool is generated.

## Halt and resume

- Refuse-overwrite default. `POOL_OVERWRITE_REFUSED` when `POOL.md` exists and `extend != true`.
- Retry budget = 3 per DS. Exhaustion halts with `POOL_RETRY_BUDGET_EXHAUSTED` and a calibration-failure report.
- First per-DS generation, audit, or export failure halts the pool atomically. Halt-on-failure semantics are consistent with the satellite-network family's strict halt model (`test-audit-pbn-network` has "Strict halt-on-failure with no operator bypass flags").
- Resume re-runs the failed DS and re-audits the whole pool. Accepted DSes are not regenerated. This is the only resume policy that preserves the diversity invariant under partial state.

## Extend

`extend: true` reads the existing `POOL.md`, builds the set of already-used archetype keywords, removes them from the input-varier's rotation, generates only the requested delta, and appends a `## Extension Log` entry to `POOL.md` with timestamp + count + slugs added. The audit re-runs against the full pool (not delta-only) to preserve the diversity invariant across the union.

## Manifest

YAML frontmatter form per `pool-curation-quickref.md` recommendation. Validates against the existing `pool-manifest-read.schema.json`. Manifest-only discovery: consumers read `POOL.md`, never enumerate folders directly, because in-progress generations may have partial folders.

## Industry scope

Accept arbitrary slugs. Warn (do not halt) on slugs not in `section-catalog.schema.json`'s enum (`hvac|plumbing|roofing|electrical`). This lets operators pilot new satellite-network industries before the section-catalog schema is extended. The picker will still halt on consumption when no matching section-catalog exists; the pool generator is permissive at write-time and the picker is strict at read-time, which preserves the picker's contract while not blocking pool authoring.

Pools shipped for non-cataloged industries cannot be consumed end-to-end until the section-catalog enum is extended in a paired change. The warning text should say so explicitly.

## Operator surface

No dedicated `admin-pool-*` slash commands at v1. Operators invoke `design-create-pbn-design-pool` through the standard orchestrator handoff. The satellite-network family has a justified `admin-pbn-*` slash wrapper set (`pbn-approve`, `pbn-reject`, `pbn-resume`, `pbn-drip`, `pbn-status`, `pbn-mark-handoff`, `pbn-teardown*`, `pbn-help`) because PBN flows are operator-driven daily-cadence work with tight resume/approve checkpoints. The pool generator runs once per industry as setup work and is closer to `admin-bootstrap-operator-ds` (no slash wrapper) than to `admin-pbn-resume`. If real toil emerges in practice, add wrappers in v2 with the actual toil documented.

# Risks

- **Diversity-audit threshold calibration is genuine implementation work.** The numeric threshold is the difference between a pool that ships visually-clustered DSes (picker reuse-with-variance amplifies clustering) and one that halts on calibration failure forever. Mitigation: ship the threshold as a configurable field in `pool-config.schema.json` from day one, calibrate against a real first hvac pool, document the calibration value in the skill's `kit/quickref.md`. Plan a follow-up issue if the threshold proves unstable across industries.
- **Input-variation surface narrowness.** If the archetype + color + typography variation space is too small relative to `target_size`, the audit will reroll-exhaust even with a well-tuned threshold. Mitigation: enumerate the archetype taxonomy as a literal list in the input-varier subroutine, document at least 12 archetype keywords (consistent with the picker's quickref samples), and emit `POOL_VARIATION_SURFACE_NARROW` warnings when bundles are running short during extend.
- **Small pool + reuse-with-variance interaction.** With `target_size: 5` default, the picker will frequently enter `reuse_with_variance` for any network with more than 5 sites. The pool's diversity headroom must be wider than the strict pairwise threshold suggests so that within-network reuse plus per-page variance does not produce visually similar sites. Mitigation: the calibration pass should test the threshold against a representative network with K=12 sites and verify the resulting site set looks distinct, not just the pool members.
- **`design-create-design-system` non-determinism.** The wrapped skill produces creative outputs by design ("Never converge on common choices … vary between light and dark themes, different fonts, different aesthetics"). Repeated invocations may produce different outputs for the same input bundle. This is a feature for diversity but means the reroll loop is a real loop, not a deterministic replay. Mitigation: the retry budget caps unbounded loops; the audit threshold sets the convergence criterion.
- **POOL.md mode-lock drift.** The picker halts `POOL_MANIFEST_AMBIGUOUS_FORMAT` if both YAML frontmatter and fenced JSON appear in one file. The writer must emit YAML only and the writer's own unit tests must assert single-mode output. Mitigation: skill-local fixture asserts byte-level shape; CI rejects PRs that introduce JSON-fenced output.
- **Per-industry vs per-network terminology drift.** The `pbn-` token elsewhere in the codebase usually means per-network (`test-audit-pbn-network` is per-network; `arch-randomize-pbn-anatomy` is per-network). `pbn-design-system-pool` is per-industry. The blueprint manifest must say this explicitly in its header so operators do not expect a per-network deliverable. Mitigation: the blueprint body and both skill SKILL.md files lead with the per-industry scope statement; `kit/quickref.md` for each skill repeats it.
- **Reference-index drift.** Two new skills + schemas + workspace blueprint entry must land in `.claude/docs/reference-index.md` in the same merge. Mitigation: `tamdoma-merge-issue` enforces this; the implementation contract must list the reference-index update as a Done Means.

# Simpler Alternative

If even the 2-skill / 1-blueprint partition feels too heavy for v1, the absolute minimum is one skill that does both generate and audit inline: `design-create-pbn-design-pool` owns the audit math as internal subroutines rather than a sibling skill. This collapses to 1 skill + 1 blueprint.

Reject this alternative. The audit math is a genuinely different output class (an `AUDIT.json` report) and is the framework's first pairwise-pool-quality primitive. Pool-generation and diversity-scoring change for independent reasons — the audit math may be re-tuned without re-running generation, and generation may be re-shaped without altering audit semantics. Skill-scope gate 3 ("single reason to change") would fail for a combined skill. Keep them separate.

A second simpler alternative is to skip the blueprint manifest entirely and run the two skills via direct operator invocation through the orchestrator. Reject this: the reroll loop is a real multi-skill orchestration (`generate → audit → reroll → audit → finalize`) and the blueprint is the right surface for that, matching how other satellite-network multi-skill orchestrations land their phases (`test-audit-pbn-network` runs inside per-network blueprint phases, not as a free-floating operator invocation).

# Checklist

- [ ] Land `.claude/workspaces/seo/blueprints/pbn-design-system-pool.md` with 4 phases (generate, audit, reroll, finalize) and finalize as the checkpoint. Header states per-industry scope explicitly.
- [ ] Land `.claude/skills/design-create-pbn-design-pool/` with 6 subroutines under `prep/`, `phases/`, `connectors/`, `validation/`, `finalize/` partitions. SKILL.md leads with per-industry scope statement.
- [ ] Land `.claude/skills/test-audit-pbn-design-pool/` with 7 subroutines under `analysis/`. SKILL.md leads with per-industry scope statement; explicitly disclaims any `network_config.json` read.
- [ ] Land `.claude/schemas/pool-config.schema.json` and `.claude/skills/test-audit-pbn-design-pool/schemas/audit-report.schema.json`.
- [ ] POOL.md writer emits YAML frontmatter only; validates against `pool-manifest-read.schema.json`; cluster fixtures assert single-mode output.
- [ ] Refuse-overwrite halt code `POOL_OVERWRITE_REFUSED` fires when `POOL.md` exists and `extend != true`.
- [ ] `extend: true` excludes used archetypes upfront and appends `## Extension Log` to POOL.md.
- [ ] Retry budget = 3 per DS; exhaustion halts with `POOL_RETRY_BUDGET_EXHAUSTED` and a calibration-failure report.
- [ ] Resume re-runs failed DS + full re-audit; accepted DSes not regenerated.
- [ ] Industry slug not in `section-catalog.schema.json` enum emits `POOL_INDUSTRY_NOT_CATALOGED_WARNING` with explicit "picker cannot consume until catalog extended" wording; does not halt.
- [ ] `design-create-design-system` is not modified.
- [ ] Reference-index updated in the same merge under `## Skills`, `## Workspace` (if blueprint counted), `## Schemas`.
- [ ] Acceptance harness: 3-DS happy-path, 2-DS extend, cluster-then-reroll, near-identical-flagged, distinct-accepted, missing-photo-treatment-non-blocking, K=12-site reuse-with-variance distinctness check.
- [ ] `framework:verify` green; `bun run hooks:typecheck` green.

## Rebuttal Addendum

Pending Codex's independent position. Will respond after Codex writes `codex.md` and before synthesis.

## Addendum Log

- `2026-05-12` Initial independent planning position written from `planning/plan.md` + framework anchors. Did not read `codex.md`.
- `2026-05-12` Renamed blueprint from `industry-design-system-pool` to `pbn-design-system-pool`; skills renamed to `design-create-pbn-design-pool` and `test-audit-pbn-design-pool` to match the satellite-network family's `pbn-` token. Position content otherwise unchanged.
- `2026-05-12` Materially rewrote the position to integrate the satellite-network framing throughout: position frames the pool as satellite-network infrastructure; added `## Where this sits in the satellite-network flow` showing the `industry -> pool -> M networks -> K sites` chain; tightened `## Drop list` reasoning by citing the actual satellite-network build pipeline (`dev-build-astro -> dev-anonymize-dom -> dev-cf-pages-deploy`); added `## Default target_size = 5 implication` covering the picker's `reuse_with_variance` interaction; added two new Risks (small-pool + reuse-with-variance interaction; per-industry vs per-network terminology drift); strengthened `## Halt and resume` and `## Operator surface` arguments by citing satellite-network-family precedents (`test-audit-pbn-network`'s strict halt; `admin-pbn-*` wrapper rationale); strengthened `## Simpler Alternative` rejections with framework-internal precedents; added a K=12-site reuse-with-variance acceptance harness item. Rebuttal addendum stays pending — no rebuttal has been written yet.

Grounding: .claude/docs/reference-index.md, .claude/docs/llm-context.md, .claude/docs/framework-overview.md, .claude/docs/naming-convention.md, .claude/workflow/orchestrator.md
