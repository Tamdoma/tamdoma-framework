# Position

I support creating `.claude/workspaces/strategy/` and a durable `7r-audit` blueprint in this leaf, but I would tighten the plan in three places before implementation.

First, the blueprint should treat the landed live library pack as its source of truth, not the earlier issue folder. The current 7R pack explicitly defines the reading order, ownership seams, canonical terms, and the fixed R0->R7 journey spine; implementation should cite and consume `.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/skills/_shared/libraries/7r-journey-canon.md`, `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`, `.claude/skills/_shared/libraries/report-build-method.md`, and `.claude/skills/_shared/libraries/report-structure.md`.

Second, I would not optimize for a low phase count if that hides the canon. The 7R journey canon says v1 runs straight through the 17-phase R0->R7 spine with no skipped slots, and it distinguishes four commitment checkpoints from the separate report-build commercial close; the blueprint can be elegant, but that elegance should come from clean scopes, handoffs, and contracts rather than collapsing canon phases into vague grouped producers. `.claude/skills/_shared/libraries/7r-journey-canon.md`

Third, the plan should model explicit verification before review checkpoints. If a producing phase has `checkpoint: true`, the checkpoint gate fires after that phase completes; an adjacent explicit `test-verify` phase cannot run after it without approval. For lossy transformations where the user should review verified output, prefer `producer checkpoint: false -> test-verify checkpoint: true` or a manual review phase after the verifier, matching the verification order documented by the orchestrator. `.claude/workflow/orchestrator/verification.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`

# Recommended Direction

Create the workspace shell exactly like the existing named workspace packages: `manifest.yaml` with `name: strategy`, `scope: named`, `default_artifact_root: strategy/`, and `default_planning_root: .spec/workspaces/strategy/`, plus `blueprints/7r-audit.md`. Named blueprint resolution validates the manifest package, requires the blueprint frontmatter package to match the manifest name, and requires named workspaces to use `<workspace>/` as `artifact_root`. `.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/workspaces/seo/manifest.yaml`

Author the blueprint as a traceable 7R workflow. My preferred phase shape is:

- R0 intel phases from the canon: intake, harvest, recon, sweep, keywords, substrate.
- R1 through R7 phases from the canon, preserving split semantic slots where the canon splits them: R4 manifesto and identity, R5 nurture and CRM, R7 PR and authority audit.
- Report-build as the commercial close, not as an R checkpoint.
- Explicit `test-verify` phases only where the output is transformed enough that deterministic cross-reference coverage should happen before a checkpoint.
- Manual `actor: user` phases only for true human review/checkpoint moments, following existing SEO audit blueprint precedent.

Use the live blueprint examples for body shape, not as content templates. `technical-seo-audit.md` shows the compact audit pattern and shared-promotion language; `backlink-portfolio-audit.md` is the better analog for a multi-step audit with user checkpoints, promotion, `## User Checkpoints`, and `## Skill Gap Analysis`. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`; `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

Make `## Phase Contracts` verification-grade. The live verifier requires the three tables with exact headers, checks every phase is classified exactly once across Blocking, Advisory, or No Blocking, validates `enforced_by` and `blocks_at_kind` values, checks evidence paths, and fails duplicate `failure_code` values. The planning brief's "empty No-Blocking" wording is only safe if every phase appears in a Blocking row; otherwise implementation must add No Blocking rows with real reasons. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workflow/scripts/contracts-verify.ts`

For the skill gap analysis, prefer one future `test-audit-7r` skill with rich subroutines unless implementation proves a second independently requestable output exists. The framework's skill gates require direct ask, single outcome, and single reason to change; a user can ask for a 7R audit, while "R3 relatability extraction" or "R6 reliance loop design" reads more like subroutine work inside the audit unless it becomes a standalone deliverable class. `.claude/skills/_principles/principles-meta.md`

# Risks

The main risk is a pretty blueprint that passes frontmatter parsing but fails `framework:verify` because Phase Contracts coverage is incomplete. The schema validates structural frontmatter, but contract coverage is enforced by the verifier and coverage parser, so the implementation must run `bun run framework:verify` instead of stopping at YAML correctness. `.claude/schemas/blueprint.schema.yaml`; `.claude/workflow/scripts/contracts-verify.ts`

The second risk is checkpoint inversion. If canonical commitment checkpoints are placed on producer phases while explicit verifier phases come after them, the workflow asks the user to approve before the verification phase has run. The fix is phase ordering, not a new hook. `.claude/workflow/orchestrator/verification.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`

The third risk is shared-promotion ambiguity. Promotion is driven by handoff output ownership and canonical workspace deliverable paths under `.spec/workspaces/<workspace>/deliverables/<category>/<name>/`; the blueprint should design the deliverable path and ownership expectation, but the future skill/subroutine handoff must be what actually makes promotion happen. `.claude/hooks/infrastructure/shared-promotion.ts`

The fourth risk is inventing a new skill family. The current inventory has `test-*`, `arch-*`, and `write-*` surfaces but no `intel-*` or `strategy-*` prefix; the gap analysis should obey existing prefixes and explain why each proposed skill is a skill rather than a subroutine. `.claude/docs/llm-context.md`; `.claude/skills/_principles/principles-meta.md`

# Simpler Alternative

If the implementation pass finds the full 17-phase executable blueprint too heavy for a first cut, the safer simplification is not to flatten the 7R canon into generic stages. Instead, keep all 17 canon phase names in frontmatter and make early phases use the same future `test-audit-7r` skill with different `scope` values. That preserves traceability, checkpoint placement, and skill-gap clarity while avoiding premature skill proliferation. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/schemas/blueprint.schema.yaml`

# Checklist

- [ ] Create `.claude/workspaces/strategy/manifest.yaml` using the named workspace manifest pattern.
- [ ] Create `.claude/workspaces/strategy/blueprints/7r-audit.md` with frontmatter matching the manifest package and named workspace artifact/planning roots.
- [ ] Build the phase list from the live 7R canon, preserving R0 phases, R4 split, R5 split, R7 split, and report-build as commercial close.
- [ ] Decide which canon outputs need explicit verifier phases before user review; place checkpoints on the verifier or review phase when verification must precede approval.
- [ ] Use `manual` plus `actor: user` only for true user-owned review phases.
- [ ] Write `## Workflow`, `## Phase Intent`, `## Handoffs`, `## Constraints`, `## Phase Contracts`, `## User Checkpoints`, and `## Skill Gap Analysis`.
- [ ] Ensure every blueprint phase appears exactly once across Phase Contracts Blocking, Advisory, or No Blocking coverage.
- [ ] Use accepted `enforced_by` values and evidence paths that exist on disk.
- [ ] Use unique `PCC-7RA-NNN` failure codes in the `failure_code` column.
- [ ] In `## Skill Gap Analysis`, bias toward one `test-audit-7r` skill with subroutines, and only propose additional `arch-*` or `write-*` skills when the direct-ask/single-outcome/single-reason gates pass.
- [ ] Design the local workspace deliverable path and shared-promotion target, but leave `.gitignore` and reference-audit edits to the downstream leaves named in the series.
- [ ] Run `bun run framework:verify` and fix blueprint/schema/contract findings before marking the leaf done.

## Rebuttal Addendum

Claude's position is directionally right and usefully tightens several loose points in the brief. I would adopt the five-gate correction, the R0 autonomy warning, the ten-column Phase Contracts shape, the promotion-layer correction, the narrow gitignore exception, and the distinction between canon scope lenses and the blueprint schema's `scope:` field. Those are all grounded in live framework contracts, not taste: the canon distinguishes four commitment gates plus the report-build commercial close, the checkpoint hook blocks later phases immediately after a `checkpoint: true` phase, Phase Contracts rows are parsed as ten-column Blocking rows, shared promotion resolves from handoff/subroutine/skill ownership, and `scope:` exists to disambiguate repeated skill use. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/infrastructure/shared-promotion.ts`; `.claude/schemas/blueprint.schema.yaml`

My main challenge is that Claude's proposed 15-phase table repeats the checkpoint inversion it correctly warns against. It sets `r0-substrate` to `checkpoint: true` and then places `r0-substrate-verify` after it; the checkpoint gate would block that verifier until the operator approves the unverified substrate. If substrate verification is required before the first commitment gate, the order should be `r0-substrate checkpoint:false -> r0-substrate-verify checkpoint:true` or `r0-substrate checkpoint:false -> r0-substrate-verify checkpoint:false -> r0-substrate-review manual checkpoint:true`. The report tail in Claude's table already has the safer shape: build, verify, then review. `.claude/workflow/orchestrator/verification.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`

I would also avoid locking the implementation brief to Claude's exact 15-phase count. It may be the right compact form, but only if the blueprint body preserves canon-slot traceability: R0's intake, harvest, recon, sweep, keywords, and substrate; R4's manifesto and identity; R5's nurture and CRM; R7's PR and authority audit; and report-build as commercial close. If those canon slots are collapsed into broader phases, each collapsed phase needs explicit subroutine ordering and output ownership in `## Phase Intent` / `## Handoffs`; otherwise the blueprint passes as "elegant" while hiding the 17-slot spine the canon says v1 must not skip. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/workflow/phase-decomposition-rules.md`

One smaller implementation detail: if two explicit `test-verify` phases stay in the frontmatter, their `scope:` values should distinguish the verification job, not both say `verify`. The schema describes `scope` as duplicate-skill disambiguation, so values like `substrate-coverage` and `report-coverage` are clearer and safer than a repeated generic scope. `.claude/schemas/blueprint.schema.yaml`

So my synthesis recommendation would be: accept Claude's six precision fixes, keep the primary `test-audit-7r` skill direction, preserve all canon gates, but make verification-before-approval a hard rule and keep phase count as an implementation choice constrained by explicit canon-slot traceability rather than an exact 15-phase mandate.

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal materially converges with the safest reading: it concedes that `r0-substrate checkpoint:true -> r0-substrate-verify` is inverted, and it also concedes that the decomposition rules justify splitting or verifying phases, not merging distinct canon outputs. I agree with both corrections and would carry them into synthesis as settled rather than still-open disagreement. The live canon says v1 skips no slot, the checkpoint runbook says a `checkpoint: true` phase blocks later skill phases until approval, and the verification runbook says explicit `test-verify` is just another blueprint-authored phase, so verified-review gates must be modeled as either `producer checkpoint:false -> verifier checkpoint:true` or `producer checkpoint:false -> verifier checkpoint:false -> manual-review checkpoint:true`. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/workflow/orchestrator/verification.md`

My remaining challenge is to avoid turning the new agreement into a new round-number mandate. "About 19-20 phases" is a useful intuition, but the implementation brief should derive the final list mechanically: start from the 17 canon spine rows; add explicit `test-verify` phases only where the verification insertion rule applies; add a post-approval `promote` phase if the blueprint follows the backlink audit promotion idiom; and place the five canon gates on the verified review boundary, not necessarily on the producer slug named in the canon table. That last clause matters because the canon names the semantic approval point, while the orchestrator enforces approval on concrete blueprint phases. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/workflow/phase-decomposition-rules.md`; `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

For synthesis I would therefore phrase the target shape as "17 canon-producing phases plus justified machinery phases," not as a fixed 15, 19, 20, or 21 phase blueprint. If implementation chooses the backlink-style manual commercial close, the report tail should be `report-build checkpoint:false -> report-verify checkpoint:false -> report-review manual checkpoint:true -> promote checkpoint:false`; if implementation keeps the close on the verifier, it can be `report-build checkpoint:false -> report-verify checkpoint:true -> promote checkpoint:false`. Both preserve the commercial-close gate; the first is more consistent with the existing audit analog, while the second is smaller. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`; `.claude/workflow/orchestrator/verification.md`

The same rule applies to the substrate gate: if the operator should approve the verified substrate, the checkpoint belongs on `r0-substrate-verify` or a following manual substrate-review phase, while the `## User Checkpoints` prose can still name the checkpoint as the R0 resonance substrate commitment. That reconciles canon vocabulary with hook behavior instead of pretending the `checkpoint:` flag and the methodology row are always the same thing. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`

I also agree with Claude's Phase Contracts clarification and would make it synthesis text: a linear handoff-schema row per transition can classify every phase under Blocking, but the implementation must not also list those phases in No Blocking or Advisory rows, because `phase-contracts-coverage.ts` treats that as overclassification. This is one of the places where "complete tables" means verifier-compatible classification, not maximal prose. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workflow/scripts/contracts-verify.ts`

Net of the second round: synthesize around the convergence, not the earlier disagreement. Preserve the 17 canon outputs, keep one primary `test-audit-7r` skill with richer subroutines, use explicit verifier phases only where the live verification rule earns them, put approvals after verification, and leave the exact count as the consequence of those rules.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex initial planning position written from the planning brief and live framework grounding; challenges recorded around canon traceability, checkpoint/verify ordering, contract coverage, and skill-family scope.
- Codex rebuttal added against Claude's independent planning position, adopting most precision fixes while challenging verifier placement after a gated substrate phase.
- Codex rebuttal-of-rebuttal added after Claude conceded checkpoint inversion and canon over-collapse; remaining guidance pins synthesis to canon rows plus justified machinery phases rather than a fixed phase-count mandate.
