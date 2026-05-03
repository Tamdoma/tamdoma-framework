# Position

The implementation phase is not yet execution-grade because `implementation/plan.md` is still placeholder scaffold text. The approved planning synthesis is substantive enough to derive an implementation stance, but the shared implementation plan should be rewritten before `implement-issue` runs.

My independent position is that [10] should land as a small, skill-local contract addition in the existing backlink audit layout, not as a new runtime architecture. The live skill stores analysis subroutines as flat markdown files under `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/*.md`, so the concrete target should be `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`. A nested `subroutines/analysis/diff-vs-prior-run/SUBROUTINE.md` path would not match the current repo shape.

The subroutine should be a pure diff producer that writes `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json` for downstream report rendering and promotion. It must read prior state only from `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`, derive `site_slug` from the already-resolved current run state, and derive both run identities from `findings.json.run_id`. It should never read a prior workspace run, `manifest.json`, or a run-history registry.

The implementation should also choose `docs/diff-resolution.md` as the canonical operational-note location. The current `kit/INDEX.md` is specifically a resolver index for per-kit sources (`patent-reference`, `data-studies`, `humanizer-contract`), while the skill already has a `docs/` directory. Putting the prior-pack resolution note in `docs/` keeps operational guidance out of the kit resolver surface. I would not add a `kit/INDEX.md` pointer unless the synthesis explicitly wants discoverability there.

# Recommended Direction

Rewrite the implementation plan around four concrete edits:

1. Add `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md` with frontmatter matching the existing analysis leaves.
2. Register `analysis/diff-vs-prior-run` in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` without changing blueprint phase wiring that [14] owns.
3. Add `.claude/skills/test-audit-backlink-portfolio/docs/diff-resolution.md` as the one canonical operational note.
4. Update any generated registry/index files only through the repo's normal subroutine-registration path, not by inventing a second source of truth.

The subroutine contract should include these exact implementation decisions:

- **Inputs.** Current run structured artifacts plus the resolved current run identity and `site_slug` from current run state. Do not re-normalize the target URL locally.
- **Output.** `RunDiff` persisted as `analysis/diff.json` and returned to the caller.
- **Prior-pack resolution.** If the prior pack directory does not exist, emit the baseline sentinel. If it exists but required artifacts are missing, HALT with `prior pack incomplete; missing <artifact_name>`.
- **Version handling.** Require compatible `schema_version` on prior artifacts and HALT with the artifact name and expected version on mismatch.
- **Identity.** Use `findings.json.run_id`; do not consume `manifest.json`.
- **Cluster diff.** Use the deterministic `cluster_signature` column. If implementation discovers existing cluster rows only expose `cluster_id`, the implementation plan should route that dependency back to the cluster-producing issue rather than inventing a local signature.
- **Surge diff.** Use upstream `surge_id` when present; otherwise derive `(week_bucket, anchor_count_tier)` from the surge finding metrics. No fuzzy matching and no config knob.
- **Toxic-tail diff.** If [15]/[16] have landed, require `toxic-links-summary.json` and `link-grades.json` in the canonical pack. If they have not landed, document the source-topicality bridge as a temporary implementation state rather than a runtime fallback that silently changes behavior.
- **Workspace exclusion.** State explicitly that `.spec/workspaces/...` is never opened for prior state.

The implementation synthesis should also repair the placeholder `implementation/plan.md` before execution. `implement-issue` should not run from the current placeholder plan.

# Risks

1. **Path mismatch risk.** The planning brief names `subroutines/analysis/diff-vs-prior-run/SUBROUTINE.md`, but the live backlink skill uses flat `.md` subroutine files. Following the planning path literally would create an unregistered orphan.

2. **Current-artifact timing risk.** [10] needs current `findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, and toxicity artifacts to exist before it can emit `diff.json`. The implementation plan must place [10] after the producers of those artifacts and before report rendering/promotion.

3. **Sibling issue sequencing risk.** [15], [16], and [14] are still planning-phase folders in the active tree. The [10] implementation needs an explicit sequencing stance: either wait until their artifact contracts land, or document a temporary bridge that is removed once they land.

4. **Silent baseline risk.** Re-deriving the site slug inside [10] would make casing or normalization drift look like "no prior pack." The subroutine must consume the slug already established by `prep/target-resolution`.

5. **Documentation pollution risk.** `kit/INDEX.md` currently indexes kit resolvers. Adding operational prose there would blur two surfaces. Use `docs/diff-resolution.md`.

# Simpler Alternative

The simplest safe version is documentation-first and deterministic:

- Add only the subroutine markdown contract, the `SKILL.md` registry row, and `docs/diff-resolution.md`.
- Do not touch blueprint phase wiring, promotion mechanics, report rendering, or sibling issue plans in this issue.
- Do not implement extra history, discovery, or recovery behavior.
- Let [14] consume the registered subroutine during final phase wiring.

That keeps [10] focused on the diff producer contract and avoids spilling into the integration issue.

# Checklist

- [ ] Rewrite `implementation/plan.md` before execution; current placeholder is not implementable.
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md` using the existing flat analysis-subroutine style.
- [ ] Frontmatter names `analysis/diff-vs-prior-run`, parent skill `test-audit-backlink-portfolio`, `subroutine_kind: "analysis"`, output `RunDiff`, and written output `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json`.
- [ ] Procedure resolves the prior pack only at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`.
- [ ] Procedure emits baseline sentinel only when the prior pack directory is absent.
- [ ] Procedure HALTs on missing prior-pack artifacts when the prior pack directory exists.
- [ ] Procedure HALTs on incompatible `schema_version` and names the offending artifact.
- [ ] Procedure HALTs when current `findings.json.run_id` is missing.
- [ ] Procedure reads `prior_run_id` from prior `findings.json.run_id` and `current_run_id` from current `findings.json.run_id`.
- [ ] Procedure does not read prior `manifest.json`, a run-history file, or `.spec/workspaces/...`.
- [ ] Schema documents all six dimensions: bucket distribution, cluster shape, surge clusters, brand share, toxic tail, and service-page coverage.
- [ ] `cluster_shape.added_clusters` and `cluster_shape.removed_clusters` live at the top of `cluster_shape`.
- [ ] Cluster identity uses the upstream `cluster_signature` column and does not locally invent a second cluster-id scheme.
- [ ] Surge identity uses upstream `surge_id` or deterministic `(week_bucket, anchor_count_tier)`.
- [ ] No fuzzy surge matching, tolerance, or config knob is introduced.
- [ ] Toxic-tail source is aligned to landed [15]/[16] artifacts, with any pre-[15]/[16] bridge clearly marked temporary in the subroutine contract.
- [ ] Add `analysis/diff-vs-prior-run` to the `SKILL.md` subroutine table.
- [ ] Add `.claude/skills/test-audit-backlink-portfolio/docs/diff-resolution.md` as the single canonical operational note.
- [ ] Do not add duplicated operational prose to `kit/INDEX.md`.
- [ ] Run the repo's subroutine-registration/update step if available.
- [ ] Verify with a no-prior fixture case, a populated-prior case, a partial-prior failure, a schema-version failure, a missing-current-run-id failure, and a workspace-exclusion check.

## Rebuttal Addendum

Claude and I agree on the important implementation corrections: the live skill uses a flat `subroutines/analysis/diff-vs-prior-run.md` file, `docs/diff-resolution.md` is the right operational-note home, the current `implementation/plan.md` is not execution-grade, and [10] must stay a deterministic diff producer over current artifacts plus the prior canonical pack. Those points should go straight into synthesis.

I would accept Claude's `libraries/run-diff-contract.md` proposal with one constraint: the library should be the single schema contract only if [12] is also expected to reference it. That is a real DRY win because [10] produces `RunDiff` and [12] consumes it. The subroutine file should reference the library rather than duplicating the full TypeScript interface. If synthesis takes this path, it should also remove the schema body from `diff-vs-prior-run.md` and keep operational prose in `docs/diff-resolution.md`.

I disagree with Claude on three scope/ownership details.

First, I would not assert that `analysis/anchor-cluster-keywords` currently produces `cluster.csv`. The live subroutine returns `clustered_anchors` and declares `outputs_written: []`; it does not own the promoted CSV artifact today. Synthesis should say [10] requires a `cluster_signature` field in the current and prior cluster artifact, but the execution plan must locate the actual cluster artifact writer before patching. If no writer exists yet, this is a coordination dependency with the artifact-materialization/promotion work, not automatically a patch to `anchor-cluster-keywords.md`.

Second, I would not make file-existence detection the lasting toxic-tail selection rule. During the temporary bridge before [15]/[16] land, file presence is a reasonable way to choose the current available source. But once `toxic-links-summary.json` and `link-grades.json` are part of the canonical pack, their absence from an existing prior pack should be treated as an incomplete pack under the hard-fail rule, not as a silent downgrade to source-topicality. The synthesis should preserve the temporary fallback with a dated TODO/removal condition, not turn it into permanent polymorphic behavior.

Third, I would be careful with Claude's proposed upstream patches for `run_id`, `schema_version`, and `cluster_signature`. The implementation plan should require these fields and identify the owning writer during execution, but it should not pre-authorize broad edits across unrelated subroutines before the actual writer is located. If [10] can only add the diff subroutine contract and fixture expectations in this slice, then missing upstream fields should remain explicit blockers or sibling coordination items, not be patched in the nearest plausible file.

On surge identity, Claude's `anchor_count := window_link_count` is a reasonable implementation clarification because the live surge detector already emits `window_link_count` and it maps to surge size better than inventing a new `anchor_count` field. I would accept it in `libraries/run-diff-contract.md` with the exact rationale Claude gives, and avoid touching `patent-surge-detection.md` unless the current findings stream truly lacks `window_link_count`.

On fixtures, Claude's proposed fixture matrix is stronger than my original checklist and should be included, but synthesis should keep it proportional. The minimum execution-grade verifier needs baseline, populated second run, partial prior pack, schema mismatch, deterministic surge placement, toxic-tail set diff, and workspace-exclusion. The exact folder count can be shaped during synthesis as long as those cases are covered.

Net recommendation: merge Claude's schema-library and fixture-verifier additions with my narrower ownership boundary. [10] should add the flat subroutine, one shared `RunDiff` contract library, one docs note, registration, and focused fixtures. It should coordinate required upstream fields by locating their real writers rather than guessing ownership from artifact names.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-03: Codex independent implementation position written from `implementation/plan.md`, synthesized `planning/plan.md`, and live backlink audit skill layout only.
- 2026-05-03: Codex rebuttal addendum written against Claude's independent implementation position only.
