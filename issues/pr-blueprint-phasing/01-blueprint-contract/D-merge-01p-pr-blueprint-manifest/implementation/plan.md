# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the SEO-workspace `data-led-pr-campaign` blueprint manifest after planning approval.

Execution outcome sought: A valid pure-manifest blueprint with checkpointed ChatGPT PR workflow phases, hard deliverable paths, and verifier-compatible Phase Contracts.

Why this implementation matters now: The workflow cannot become repeatable until it has a durable blueprint entrypoint that the orchestrator can select and later sibling leaves can hard-pin.

Constraints and exclusions: Do not implement prompt templates, skills, browser packs, browser recordings, artifact schemas, or PDF rendering in this leaf. Do not hard-code a client, Good Gene Medical, No-Relief Nights, or any angle-specific facts.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start execution only after this synthesized implementation plan is approved and the issue advances from `I-synth` to `I-ready`.

## Implementation Scope

- Create exactly one file: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- Keep the blueprint as frontmatter plus prose only; no nested or sibling domain artifact is created in this leaf.
- Reference future umbrella artifacts only by path under `.claude/workspaces/seo/data-led-pr-campaign/`.
- Define the ten planning-approved phases, six checkpoints, handoff criteria, constraints, user checkpoints, skill gaps, and Phase Contracts.
- Run the targeted verifier `bun run contracts:verify` and fix findings caused by the new blueprint.

## Judge Synthesis

Both implementation consultants agree on the spine: one SEO blueprint manifest, no prompt/template/browser-pack work in this leaf, ten phases, six checkpoints, `browser-core` as the browser lane, no `subroutines:` keys yet, adjacent `handoff-schema` blocking rows, and `bun run contracts:verify` as the required targeted gate.

The decisive correction is the verifier-table shape. The live contracts verifier classifies every phase by the Phase Contracts table where it appears. Since the adjacent handoff chain already classifies all ten phases as Blocking, adding semantic QA or PDF-styling rows to Advisory would classify some phases as both Blocking and Advisory and fail with `overclassified-phase`. The implementation must keep the Advisory and No Blocking tables header-only, then state those semantic gates in `## Constraints` prose with their sibling owner and promotion criterion.

Synthesis adopts Codex's stronger deterministic final-review design: use four `deterministic-deliverable-verification` rows from `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, and `pr-browser-core-recording` into `pr-final-review`. Multiple rows inside Blocking do not overclassify phases, and the per-deliverable failure codes make the final barrier easier to debug. Every deterministic row uses `-` / `-` artifact cells because the runtime deliverable paths do not exist at authoring time.

For `pr-final-review`, use `skill: manual`, `checkpoint: false`, `actor: system`, and `scope: final-review`. The live phase actor resolver treats non-checkpoint manual phases as system-handled, which gives the framework-owned final review behavior without relying on a missing or ambiguous PR-domain skill.

## Decision

Implement the manifest directly from this plan.

Frontmatter must use:

```yaml
---
name: data-led-pr-campaign
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: pr-campaign-preflight
    skill: browser-core
    checkpoint: true
    scope: setup
  - name: pr-prompt-intake
    skill: browser-core
    checkpoint: false
    scope: prompt-intake
  - name: pr-angle-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
  - name: pr-research-build
    skill: browser-core
    checkpoint: false
    scope: research-build
  - name: pr-research-qa
    skill: browser-core
    checkpoint: true
    scope: research-qa
  - name: pr-press-release
    skill: browser-core
    checkpoint: true
    scope: press-release
  - name: pr-research-article
    skill: browser-core
    checkpoint: true
    scope: research-article
  - name: pr-journalist-pitch
    skill: browser-core
    checkpoint: true
    scope: journalist-pitch
  - name: pr-browser-core-recording
    skill: browser-core
    checkpoint: false
    scope: recording
  - name: pr-final-review
    skill: manual
    checkpoint: false
    actor: system
    scope: final-review
---
```

Manual and `browser-core` phases omit `subroutines:` entirely until `03p-pr-skill-contracts` creates exact callable targets. Do not emit empty arrays.

The body mirrors the existing SEO blueprint shape:

1. `# Data-Led PR Campaign`
2. `## Workflow`
3. `## Phase Intent`
4. `## Handoffs`
5. `## Constraints`
6. `## Phase Contracts`
7. `## User Checkpoints`
8. `## Skill Gap Analysis`

## Phase Contracts

Author all three Phase Contract tables with exact verifier headers.

`### Blocking` contains thirteen rows:

- Nine adjacent handoff rows, one for each phase boundary, using `enforced_by` `handoff-schema`, `blocks_at_kind` `hook`, `blocks_at_target` `validate-handoff-schema`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and `-` / `-` artifact cells.
- Four final-review barrier rows, one each from `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, and `pr-browser-core-recording` to `pr-final-review`, using `enforced_by` `deterministic-deliverable-verification`, `blocks_at_kind` `phase`, `blocks_at_target` `pr-final-review`, evidence `.claude/workflow/orchestrator/verification.md`, and `-` / `-` artifact cells.
- Use a fresh failure-code family `PCC-DLPR-001` through `PCC-DLPR-013`.

`### Advisory` is header plus separator only, with zero rows.

`### No Blocking Cross-Phase Contract` is header plus separator only, with zero rows.

Do not put research-QA verdict or PDF-styling semantic gates in either non-blocking table. They belong in `## Constraints`.

## Constraints

- Research findings must pass `pr-research-qa` before `pr-press-release`, `pr-research-article`, or `pr-journalist-pitch` writes final copy. Owner for a status-field gate is created by `03p-pr-skill-contracts`; promotion criterion: move this from prose to a blocking contract only after that owner can inspect the QA verdict artifact.
- Press-release PDF styling must resolve before the final PDF is accepted. Owner for the concrete artifact shape is created by `02p-pr-artifact-contracts`; promotion criterion: move this from prose to a blocking contract only after the artifact contract exposes a deterministic checkable surface.
- `browser-core` is the only browser automation lane. Do not reference Claude-in-Chrome MCP.
- Browser-pack promotion is a later note for `12s-pr-pack-promotion`, not a phase or `browser_packs:` entry in this manifest.
- The source prompt is referenced as source material and future umbrella input, never embedded inline in the manifest body.
- Hard client-facing outputs live under `seo/deliverables/pr/`; runtime state and evidence live under `.spec/workspaces/seo/`.

## Detailed Checklist

### Pre-write grounding

- [x] Re-read this plan and the synthesized planning `## Decision`.
- [x] Confirm `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` does not already exist.
- [x] Re-read `.claude/workspaces/seo/manifest.yaml`.
- [x] Re-read `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` and `.claude/workspaces/seo/blueprints/technical-seo-audit.md` as the local section and table skeleton.
- [x] Confirm `.claude/hooks/validation/validate-handoff-schema.ts` and `.claude/workflow/orchestrator/verification.md` exist.

### Manifest frontmatter

- [x] Create only `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- [x] Use the exact frontmatter shape from `## Decision`.
- [x] Mark exactly six checkpoints: `pr-campaign-preflight`, `pr-angle-review`, `pr-research-qa`, `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`.
- [x] Use `scope: setup` for preflight to match the shipped SEO preflight pattern.
- [x] Use `actor: user` only on `pr-angle-review`.
- [x] Use `actor: system` on non-checkpoint `pr-final-review`.
- [x] Omit `subroutines:` on every phase.

### Manifest body

- [x] Keep prose concise and current; do not paste the source prompt.
- [x] Include a Workflow diagram with all ten phases and the six checkpoint stops.
- [x] In Phase Intent, record leaf mappings: `05s-pr-angle-checkpoint` -> `pr-angle-review`, `11p-pr-browser-core-recording` -> `pr-browser-core-recording`, and `13s-pr-blueprint-integration` is not a live campaign phase.
- [x] Add one Handoffs subsection for every adjacent boundary.
- [x] Add Constraints exactly where semantic gates live.
- [x] Add User Checkpoints listing the six approval points.
- [x] Add Skill Gap Analysis that distinguishes existing `manual`, global `browser-core`, and missing PR-domain skills owned by `03p-pr-skill-contracts`.

### Phase Contracts

- [x] Include `## Phase Contracts`.
- [x] Include exact `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract` table headings.
- [x] Use exact Blocking headers: `id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence`.
- [x] Use exact Advisory headers: `id | produced_by | consumed_by | reason_blocking_not_owned`.
- [x] Use exact No Blocking headers: `phase | reason_no_blocking_contract`.
- [x] Add nine adjacent `handoff-schema` blocking rows with `PCC-DLPR-001` through `PCC-DLPR-009`.
- [x] Add four deterministic final-review barrier rows with `PCC-DLPR-010` through `PCC-DLPR-013`.
- [x] Keep all artifact cells as `-` / `-`.
- [x] Leave Advisory and No Blocking tables empty after their header separators.
- [x] Verify every frontmatter phase is classified only in Blocking.

### Verification and preservation

- [x] Run `bun run contracts:verify`.
- [x] Fix only findings caused by the new blueprint.
- [x] Validate frontmatter against `.claude/schemas/blueprint.schema.yaml` or document why the targeted verifier is the only executable local check used.
- [x] Verify `.claude/workspaces/seo/blueprints/` still contains only `.md` manifest files.
- [x] Verify the new manifest contains no client-specific facts from Good Gene Medical or No-Relief Nights.
- [x] Verify no prompt templates, browser packs, artifact schemas, skills, or umbrella folders were created.

## Acceptance Criteria

- The future blueprint manifest exists at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- The frontmatter is schema-shaped and uses the SEO workspace metadata.
- The phase list matches the approved ten-phase spine and six checkpoint model.
- Phase Contracts pass `bun run contracts:verify` without findings attributable to the new blueprint.
- Semantic QA and styling gates are preserved as constraints, not verifier-invalid Advisory rows.
- Final review is blocked by deterministic rows for all three hard deliverables plus browser evidence.
- No out-of-scope framework surfaces are created or edited.

## Done Means

- The manifest is implemented and verified.
- This implementation plan, both consultant files, and the issue state show implementation synthesis is complete.
- After operator approval, the issue can advance from `I-synth` to `I-ready` for `tamdoma-implement-issue`.

## Rollout Notes

The manifest is a durable spine, not a fully runnable PR campaign. It remains dependent on sibling leaves for artifact contracts, prompt templates, PR-domain skill shapes, browser recording, pack-promotion criteria, and integration verification.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`

### Principles

- None consulted during the implementation synthesis pass.

### Root Artifacts

- `.claude/schemas/blueprint.schema.yaml`
- `package.json`
- `issues/pr-blueprint-phasing/SERIES.md`

## Doc/Code Tensions

- `issue-series-structure.md` is listed in `.claude/docs/reference-index.md` as the root artifact for complex issue series, but the file is absent. The materialized series continues to follow the consult-skill embedded series contract.
- The planning brief called the two semantic gates Advisory rows, but the live verifier rejects phases classified in both Blocking and Advisory. Resolved implementation term: record those gates as `## Constraints` prose until sibling owners can make them deterministic blocking contracts.
- The operator phrase "browser-core global plugin" maps to the framework's global `browser-core` skill plus browser-pack layer. Resolved term: use `browser-core` as the automation lane; do not add a browser pack in this leaf.

## Review Addendum

- Last review date: 2026-05-28
- Issue state: D-merge-01p-pr-blueprint-manifest
- Reviewers: Codex (initial pass) and Claude (independent re-check); both found no findings.
- Summary: The manifest at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` matches the synthesized `## Decision` (ten phases, six checkpoints, `actor: system` on the non-checkpoint `pr-final-review`, no `subroutines:`), is frontmatter-schema-valid, and carries the thirteen-row Blocking table with header-only Advisory and No-Blocking tables. `bun run contracts:verify` reaches `contracts: ok`; every warning is pre-existing in `test-audit-backlink-portfolio` and none reference the new blueprint. The mandated `.claude/docs/reference-index.md` row was added. No client-specific facts and no out-of-scope surfaces.

### Fix Checklist

- [x] No required fixes; the implementation satisfies the contract and the targeted verifier is clean (confirmed independently by Codex and Claude).

### Residual Risk

- The manifest is a durable spine, not a run-ready campaign: it depends on `02p-pr-artifact-contracts` and `03p-pr-skill-contracts` before it can execute, and the two semantic gates remain `## Constraints` prose by design until those owners can make them deterministic.
- `contracts:verify` does not validate frontmatter against `.claude/schemas/blueprint.schema.yaml`; schema conformance (including the `actor` enum permitting `system`) was confirmed by reading the schema directly.
- Pre-existing index drift (out of this leaf's scope): the older SEO blueprints `backlink-portfolio-audit.md` and `technical-seo-audit.md` are not listed in `reference-index.md`. This issue correctly indexes only the file it added.

## Addendum Log

- 2026-05-27: Implementation brief seeded during series materialization.
- 2026-05-28: Implementation synthesis. Rewrote the execution brief from both consultant positions and rebuttals; adopted header-only Advisory/No Blocking tables, four deterministic final-review barrier rows, `manual` + `actor: system` final review, and targeted `bun run contracts:verify`.
- 2026-05-28: Operator approved the implementation synthesis; issue advanced `I-synth -> I-ready` in the active worktree. Next durable step is execution via implement-issue. The `main` checkout retains the committed `P-draft-01p` baseline until the worktree branch merges.
- 2026-05-28: Review by Codex using Codex (GPT-5-based session). No findings; issue advanced `C-ready -> D-merge` after checking the manifest, reference-index row, scope boundaries, and targeted verifier output.
- 2026-05-28: Independent re-check by Claude (check-issue). Ran `bun run contracts:verify` (contracts: ok, no new findings), validated frontmatter against `blueprint.schema.yaml`, and confirmed the single canonical `D-merge` root, the mandated reference-index row, no out-of-scope surfaces, and no client-specific facts. Concurs with the Codex review; issue confirmed at `D-merge`. Reconciled the worktree git index to the single `D-merge` root via `git mv`; `main` retains the committed `P-draft-01p` baseline until the worktree branch merges.
