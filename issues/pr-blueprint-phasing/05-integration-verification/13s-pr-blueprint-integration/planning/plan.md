# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `05-integration-verification`
Issue root: `issues/pr-blueprint-phasing/05-integration-verification/P-draft-13s-pr-blueprint-integration/`

## User Intent Snapshot

Requested change: Plan the integration issue that assembles the PR blueprint leaves into one verified workflow.

Outcome sought: A complete SEO-workspace data-led PR blueprint that uses `browser-core` and ChatGPT, preserves the current master prompt as source material, enforces multi-phase prompting with research QA gates, and produces three hard deliverables under `seo/deliverables/pr/`.

Why this matters now: Individual leaves can each be correct while the whole blueprint still fails if phase handoffs, checkpoints, browser evidence, or deliverable paths do not line up.

Constraints and exclusions: Do not declare the blueprint ready if any required leaf is still advisory without a documented promotion path. Do not include media-list building. Do not bypass the no-stop invariant.

Decision trigger: The plan is ready when implementation can integrate accepted leaves, verify the framework contract, and run or document a smoke path.

## Scope

- Assemble blueprint manifest, umbrella artifacts, skills/subroutines, prompt contracts, browser evidence, and final verification.
- Verify that each phase consumes the prior phase's artifact.
- Verify the three final hard deliverables are the press release PDF, research article markdown, and journalist pitch markdown.
- Verify that browser-core is the only browser automation lane.
- Verify that the current prompt was preserved and dissected into phase contracts.

## Non-Goals

- Do not add new feature scope at integration time.
- Do not add media-list building, journalist prospecting, outreach sending, or website article page building.
- Do not silently waive missing enforcement.

## Deliverables

- Integration implementation plan.
- Final verification checklist for the blueprint.
- Smoke-test or manual dry-run contract.
- Residual-risk list if any contract remains advisory.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/SERIES.md`
- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- Planning briefs across phases 01-04.
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`

## Findings

- Integration is sequential because it depends on accepted outputs from every earlier phase.
- The most important cross-leaf risk is false readiness: a manifest can exist while skills, artifacts, or browser evidence are still only planned.
- A dry-run smoke may be manual because ChatGPT login and model state cannot be automated safely.

## Detailed Checklist

### Contract Alignment

- [ ] Blueprint phase names match artifact contract names.
- [ ] Skill names in the blueprint exist or are clearly listed as gaps.
- [ ] Phase Contracts classify every cross-phase promise as blocking, advisory, or no-blocking.
- [ ] Advisory contracts name what must exist before the workflow is production-ready.
- [ ] Checkpoints appear after angle options, research QA, press release PDF, research article, and journalist pitch.

### Deliverable Alignment

- [ ] Runtime evidence is under `.spec/workspaces/seo/`.
- [ ] Hard deliverables are under `seo/deliverables/pr/`.
- [ ] Press release PDF naming follows `{client}-press-release-mm-dd-yyyy.pdf`.
- [ ] Research article naming follows `research-article-mm-dd-yyyy.md`.
- [ ] Journalist pitch naming follows `journalist-pitch-mm-dd-yyyy.md`.
- [ ] Media-list artifacts are absent.

### Prompt and Research Flow

- [ ] Source prompt snapshot is preserved.
- [ ] Anti-index variety instruction is present.
- [ ] Selected angle blocks research.
- [ ] Research QA blocks final copy.
- [ ] Research QA supports variable methods without a universal calculator.

### Browser Evidence

- [ ] ChatGPT workflow uses `browser-core`.
- [ ] No-stop invariant is present in browser/run guidance.
- [ ] Browser run manifest/log paths are defined.
- [ ] Pack promotion remains evidence-based and does not encode dynamic ChatGPT branching.

### Verification

- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify` or the narrow available equivalent.
- [ ] Run `rg` scans for placeholder residue in new framework files.
- [ ] Run `rg` scans to confirm no media-list scope leaked into production phase contracts except as explicit exclusion.
- [ ] Document any verification that cannot run and why.

## Acceptance Criteria

- The integrated blueprint is selectable in the SEO workspace or clearly blocked by named missing skill work.
- The workflow cannot reach final copy without selected-angle and research-build and research-qa artifacts.
- The final deliverable set is exactly the press release PDF, research article markdown, and journalist pitch markdown, with press release markdown retained as PDF source.
- Browser-core recording and no-stop safety are part of the workflow contract.

## Done Means

- Planning defines the integration verification contract.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`
- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/schemas/blueprint.schema.yaml`
- `issue-series-structure.md` - referenced by the framework index but absent in this checkout.

## Doc/Code Tensions

- `issue-series-structure.md` remains absent while the reference index names it as the issue-series contract. Integration should not claim this drift is fixed unless a later implementation restores or corrects the reference.

## Addendum Log

- 2026-05-27: Integration leaf materialized after earlier phase leaves.

