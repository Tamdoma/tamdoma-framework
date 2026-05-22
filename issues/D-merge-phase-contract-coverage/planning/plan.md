# Planning Brief - Phase Contract Coverage

## User Intent Snapshot

**Requested change.** Convert the portable seed report at `issues/P-draft-phase-contract-coverage.md` into a canonical planning issue. The operator wants the common framework execution-time failure pattern named and solved without bloating the framework or adding a mental model that is hard to maintain. The solution must cover every current phase-boundary case and the implementation plan must include a full buildout across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.

**Outcome sought.** Framework authors should have a small, enforceable rule for cross-phase promises: when one blueprint phase produces something another phase relies on, the promise must name its source, consumer, enforcement owner, blocking point, and failure code before runtime can treat it as reliable. Every existing blueprint phase boundary must either declare that coverage locally or be explicitly classified as having no blocking cross-phase contract.

**Why this matters now.** The current issue folder set shows repeated defects where phase contracts exist in prose, naming, or orchestrator discipline, but no handoff schema field, hook, deterministic verification check, skill gate, or explicit `test-verify` phase owns the blocking check. Those failures surface late as silent suppression, fallback rendering, flattened typed data, delayed SEO findings, or verification data stored under `issues/`.

**Constraints and exclusions.** Prefer the lowest net complexity change that satisfies the issue. Reuse existing surfaces: `contracts:verify`, `skills:scan`, handoff validation, skill-specific gate scripts, and `test-verify`. Do not introduce a new runtime mode, new orchestration service, global contract database, catch-all LLM review gate, fallback conversion layer, or any dependency on `issues/` as runtime data.

**Decision trigger.** Planning must decide where the lightweight coverage declaration lives, how `framework:verify` checks it, how it routes to existing enforcement layers, how advisory contracts are distinguished from blocking contracts, how the current framework surface is backfilled, and which current issue folders can be folded into this issue versus kept as concrete runtime repairs.

## Scope

In scope:

- A lightweight phase-boundary contract coverage pattern for framework-owned promises that cross blueprint phase boundaries.
- A static authoring check, preferably through the existing `contracts:verify` path, that fails when a blocking cross-phase contract lacks an enforcement owner.
- Documentation updates that explain the rule in framework vocabulary: workspace, blueprint, phase, skill, subroutine, handoff, deterministic verification, verification phase, and checkpoint.
- A small set of fixture/examples proving the model can express representative historical failure classes: data-shape mismatch, canonical-source split, and rendered-output omission.
- A full current-surface backfill across all existing workspaces, blueprints, phase frontmatter declarations, handoff sections, verification phases, workspace templates, and workspace-specific runtime/schema surfaces that declare phase contracts.
- Guidance on which existing issue folders can be paused, folded, or kept.

Out of scope:

- Implementing every concrete sibling issue's runtime fix inside this issue unless planning synthesis explicitly folds that verifier or coverage owner into the all-surface buildout.
- Replacing `handoff-v1`.
- Replacing `test-verify`.
- Adding a new skill solely to manage phase-contract coverage.
- Treating issue folders as canonical framework runtime data.
- Creating a broad review or judgment layer that decides whether output "looks good."

## Non-Goals

- No new runtime `mode`.
- No new global service.
- No hidden auto-fix or fallback conversion behavior.
- No requirement that every minor prose note become a registered contract.
- No deletion of existing issue folders until their concrete behavior is either implemented here or explicitly judged unnecessary.

## Deliverables

1. A framework vocabulary entry for the chosen term, currently proposed as "phase-boundary contract coverage."
2. A small contract declaration shape that can live near existing contract owners instead of in a detached registry.
3. A static verification extension that `framework:verify` runs through the existing script chain.
4. Documentation updates in the relevant docs and workflow surfaces.
5. At least three examples or fixtures covering:
   - data-shape mismatch
   - canonical-source split
   - rendered-output omission
6. Sibling issue retirement guidance, documented in this planning issue before synthesis.
7. A current-surface coverage buildout covering:
   - workspaces: `website`, `landing-pages`, `seo`, `pitch`, and the `global` blueprint template workspace
   - website blueprints: `technical-seo-fix`, `national-brand-website`, `local-business-website`, `ecommerce-website`
   - landing-pages blueprints: `advertising-landing-page`
   - seo blueprints: `technical-seo-audit`, `backlink-portfolio-audit`, `satellite-network`
   - pitch blueprints: `client-pitch-presentation`
   - templates and special surfaces: `global/blueprints/_template.md`, `seo/satellite-network/runbook.md`, `seo/satellite-network/phase-input-map.json`, `seo/satellite-network/schemas/*`, `seo/satellite-network/scripts/*`, `pitch` config and schema files
8. A verifier-recognized inventory result proving every current phase, handoff, verification phase, and declared cross-phase contract is covered, advisory, or intentionally not a contract.

## Inputs Reviewed

- Seed report: `issues/P-draft-phase-contract-coverage.md`
- Existing issue summaries under `issues/*/planning/plan.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/scripts/generate-skill-deps.ts`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- Workspace inventory under `.claude/workspaces/`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/workspaces/website/manifest.yaml`
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/manifest.yaml`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/manifest.yaml`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/schemas/*`
- `.claude/workspaces/seo/satellite-network/scripts/*`
- `.claude/workspaces/pitch/manifest.yaml`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json`
- `.claude/workspaces/pitch/schemas/*`
- `package.json`

## Findings

1. The framework already has the execution hierarchy this issue needs to respect: workspace, blueprint, phase, skill, and subroutine. The solution should attach to that hierarchy rather than introduce a new control plane.

2. The verification model already has two runtime layers: hook-owned deterministic deliverable verification and explicit blueprint-authored `test-verify` phases. This issue should decide how contract coverage points into those layers, not replace them.

3. `handoff-v1` already validates invocation shape, path-backed inputs, selected subroutines, and outputs. It is appropriate for invocation contracts, but not every cross-phase promise belongs inside handoff JSON.

4. `test-verify` already owns narrow cross-reference checks after lossy transformations or fidelity-sensitive builds. It is the natural home for many phase-boundary checks.

5. `contracts:verify` already exists as a static framework contract verifier in `framework:verify`. Extending it is the least surprising place to catch missing coverage declarations.

6. `skills:scan` already proves the framework accepts static markdown/filesystem scanning for authoring contracts. This issue can follow that pattern without adding a new mental model.

7. The existing issue set splits into two classes:
   - process gaps where a check-owner discipline may be the main fix
   - concrete runtime defects that still need their own implementation even after coverage discipline exists

8. Current blueprint files already expose the right local attachment points: frontmatter `phases`, `## Phases` or `## Phase Intent`, `## Handoffs`, `## Verification Strategy`, and explicit `test-verify` phases. The all-case buildout should annotate or verify those surfaces instead of adding a detached registry.

9. Some workspaces have phase-contract surfaces outside blueprint markdown. `seo/satellite-network` owns a runbook, phase input map, schemas, scripts, examples, and ledger concepts; `pitch` owns blueprint config and schemas. The implementation sweep must include those surfaces when they define data that later phases consume.

## Decision Framing

Planning must resolve five forks.

1. **Where does coverage declaration live?**
   - Option A: one central registry file under `.claude/workflow/`.
   - Option B: small local `## Contract Coverage` sections next to the existing owning contract, scanned by a verifier.
   - Option C: frontmatter fields on skills, subroutines, and verifier docs.
   - Initial lean: Option B, because it keeps ownership local and reduces the operator's mental load.

2. **Which checker enforces authoring coverage?**
   - Option A: extend `contracts-verify.ts`.
   - Option B: extend `scan-skill-shape.ts`.
   - Option C: add a new package script and wire it into `framework:verify`.
   - Initial lean: Option A, because this is a framework contract freshness/coverage problem, not only a skill-shape problem.

3. **What must each blocking contract declare?**
   - Minimum candidate fields: `id`, `source`, `consumer`, `enforced_by`, `blocks_at`, `failure_code`, `status`.
   - Open question: whether fixture path is required for every blocking deterministic contract or only for verifier-owned contracts.

4. **Which sibling issues are folded or kept?**
   - Fold only when this issue actually implements the concrete check or makes the old issue purely redundant.
   - Keep when the sibling includes runtime behavior, generated output, schema semantics, canonical data flow, or user-facing deliverables beyond "name the enforcement owner."

5. **What does "cover all cases" mean for the existing framework?**
   - Option A: only add the rule for future blueprints.
   - Option B: add the rule plus a full backfill over every existing workspace and blueprint, with local declarations for every blocking boundary.
   - Option C: add one central inventory file that claims coverage for all current phases.
   - Initial lean: Option B. The current framework already keeps phase intent, handoffs, and verification close to each blueprint. Backfilling those local surfaces covers all current cases without giving maintainers a second control plane.

## Sibling Issue Retirement Guidance

Default rule: do not delete an issue folder merely because this umbrella issue explains the pattern. Delete or skip a sibling only after this issue's final implementation makes the sibling's requested behavior true or explicitly unnecessary and `framework:verify` proves the relevant phase-boundary contract has an enforcement owner.

Likely candidates to pause until this issue synthesizes, because the all-surface buildout may directly absorb their verifier-allocation work:

- `P-draft-meta-verification-coverage`: can be deleted after this issue only if the buildout wires the relevant meta verifier owner into every blueprint phase that needs it and records the contract coverage row. Keep if the actual meta checks still need implementation.
- `P-draft-render-image-coverage`: can be deleted after this issue only if the buildout implements or directly assigns the rendered image-slot verifier across every website-producing blueprint. Keep if image-slot verification still needs code.
- `P-draft-mockup-content-coverage`: can be deleted after this issue only if the buildout implements or directly assigns the mockup content coverage owner across every mockup-producing blueprint. Keep if the mockup verifier still needs code.

Likely safe to not start until this issue resolves:

- The three coverage-allocation folders above. They are close enough to this umbrella issue that starting them first risks duplicate verifier placement decisions.

Likely keep as separate issues:

- `P-draft-section-shape-alignment`: needs a real typed content-shape contract across writer, extractor, composition, and component surfaces.
- `P-draft-section-markdown-piping`: needs actual markdown rendering behavior and a leak gate.
- `P-draft-canonical-geo-source`: needs canonical data-source wiring, not only enforcement ownership.
- `P-draft-image-prop-wiring`: needs generator-level image prop wiring.
- `P-draft-nav-rendering-layer`: needs the actual typed navigation renderer.
- `P-draft-parallel-execution-mandate`: needs runtime validator hardening for manifest-declared execution shape.
- `P-draft-handoff-constraint-propagation`: needs an operator-invariant runtime surface.
- `P-draft-orchestrator-resume-contract`: needs a resume-readiness artifact and resume read-order contract.
- `P-draft-decouple-verify-issues`: fixes a concrete `framework:verify` data-provenance defect and should not wait if main verification is broken.
- `P-draft-canonical-business-sections`: is a product/workspace capability issue, not only a coverage issue.
- `P-draft-design-system-motion`: is a design-system capability issue, not only a coverage issue.

Final implementation must produce a sibling-retirement matrix before merge. The matrix should say `delete`, `keep`, or `defer` for every current issue folder and cite the contract row or runtime implementation that justifies deletion.

## Detailed Checklist

### Workstream A - Vocabulary And Ownership

- [ ] Choose the final framework term: `phase-boundary contract coverage`, `phase contract coverage`, or a simpler local term.
- [ ] Add the term to `.claude/docs/concepts.md` or the narrowest existing vocabulary surface chosen during synthesis.
- [ ] Update `.claude/docs/llm-context.md` with one short rule for agents.
- [ ] Update `.claude/docs/framework-overview.md` only if the concept is important enough for the end-to-end overview.
- [ ] State explicitly that this is an authoring and verification discipline, not a new runtime mode.
- [ ] State explicitly that advisory prompt-facing obligations must not masquerade as blocking verification.

### Workstream B - Declaration Shape

- [ ] Decide whether declarations live as local markdown tables, frontmatter, or a central registry.
- [ ] Define the required fields for blocking contracts.
- [ ] Define the optional fields for advisory contracts.
- [ ] Define valid `enforced_by` target kinds, likely:
  - `handoff-schema`
  - `hook`
  - `deterministic-deliverable-verification`
  - `skill-gate-script`
  - `test-verify`
  - `framework-verify`
  - `advisory`
- [ ] Define how `blocks_at` names a phase, checkpoint, script, or hook boundary.
- [ ] Define the failure-code naming rule.
- [ ] Define how a contract names source and consumer paths without becoming brittle across workspace runtime paths.

### Workstream C - Static Verification

- [ ] Extend the chosen static verifier, likely `.claude/workflow/scripts/contracts-verify.ts`.
- [ ] Make malformed blocking declarations fail `contracts:verify`.
- [ ] Make missing enforcement owner fail `contracts:verify`.
- [ ] Make references to missing local verifier files, hook files, or subroutine files fail `contracts:verify` when the enforcement target is path-backed.
- [ ] Make advisory contracts explicit and non-blocking.
- [ ] Add focused fixture or test coverage for valid and invalid declarations.
- [ ] Wire no new package script unless synthesis decides `contracts:verify` is the wrong owner.

### Workstream D - Existing Layer Integration

- [ ] Document that handoff-schema checks remain the owner for invocation-shape contracts.
- [ ] Document that `test-verify` remains the owner for deeper phase-output cross-reference checks.
- [ ] Document that skill-specific gate scripts remain the owner for skill-local generated-output contracts.
- [ ] Document that deterministic deliverable verification remains infrastructure for existence, canonical deliverables, placeholder checks, and shared promotion.
- [ ] Avoid duplicating runtime checks inside the static coverage verifier.

### Workstream E - Examples And Sibling Mapping

- [ ] Add at least one valid example for a data-shape mismatch.
- [ ] Add at least one valid example for a canonical-source split.
- [ ] Add at least one valid example for a rendered-output omission.
- [ ] For each example, point to an existing enforcement owner or mark the issue that must create it.
- [ ] Revisit the sibling issue retirement guidance after both consultants and rebuttals.
- [ ] Do not delete sibling folders as part of this issue unless the final plan explicitly replaces them.

### Workstream F - Current Framework Surface Backfill

- [ ] Enumerate every workspace manifest under `.claude/workspaces/*/manifest.yaml`.
- [ ] Enumerate every blueprint under `.claude/workspaces/*/blueprints/*.md`.
- [ ] Enumerate every phase in blueprint frontmatter `phases`.
- [ ] Enumerate every documented handoff under each blueprint's `## Handoffs` section.
- [ ] Enumerate every explicit verification phase and `test-verify` subroutine in each blueprint.
- [ ] Enumerate parallel execution declarations such as `parallelizable` and `parallel-with` as phase-boundary execution contracts when downstream ordering or batching depends on them.
- [ ] Enumerate workspace-specific runtime/schema surfaces that phase boundaries consume, including `seo/satellite-network` schemas, phase input map, scripts, runbook, and examples.
- [ ] Enumerate `pitch` blueprint config and schema files that carry data from setup, outline, copy, composition, render, assemble, publish, and deploy phases.
- [ ] Update `global/blueprints/_template.md` so new blueprints inherit the selected contract coverage pattern.
- [ ] Backfill every existing blueprint with local coverage declarations beside its handoff or verification section, or record a verifier-recognized `no blocking cross-phase contract` classification where the phase has no such contract.
- [ ] Ensure every blocking current contract names an existing enforcement owner in one of the existing layers.
- [ ] If a candidate current contract has no existing enforcement owner, either add the smallest owner in the appropriate existing layer or classify it as advisory/not-yet-guaranteed, keep the sibling runtime issue open, and do not mark that contract as solved.
- [ ] Generate or verify a current-surface coverage report as part of `contracts:verify` without making `issues/` runtime data.

### Workstream G - Verification

- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run skills:scan`.
- [ ] Run `bun run hooks:typecheck` if any TypeScript verifier code changes.
- [ ] Run `bun run framework:verify` unless the final implementation plan justifies a narrower verification set.
- [ ] Confirm no runtime data is read from `issues/`.
- [ ] Confirm the verifier scanned every existing workspace, blueprint, phase, handoff, verification phase, and workspace-specific runtime/schema surface declared in Workstream F.
- [ ] Confirm every sibling issue marked for deletion has a passing contract row or implemented runtime owner proving it is redundant.

## Acceptance Criteria

- A framework author can look at a cross-phase promise and identify its source, consumer, enforcement owner, blocking point, and failure code.
- `framework:verify` fails when a blocking phase-boundary contract has no enforcement owner.
- Advisory prompt-facing obligations are explicitly marked as advisory and do not look like runtime guarantees.
- At least three historical failure classes are expressible in the chosen coverage declaration shape.
- The implementation reuses existing validation and verification surfaces instead of adding a new control plane.
- The plan records which sibling issues should be paused, folded, or kept.
- Every existing workspace and blueprint is covered by the implementation sweep.
- Every existing blueprint phase boundary is either covered by a local contract coverage declaration, explicitly advisory, or explicitly classified as not a blocking cross-phase contract.
- `global/blueprints/_template.md` teaches the chosen pattern so future blueprints inherit it.
- Workspace-specific phase-contract surfaces outside blueprint markdown are included when they feed later phases.

## Done Means

Planning is done when both consultants have written independent positions and rebuttal addendums, and synthesis selects the smallest maintainable coverage pattern with concrete target files, a full current-surface buildout, verification steps, and sibling issue retirement guidance. Implementation is not ready until the user approves the synthesized planning brief.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/scripts/generate-skill-deps.ts`

### Principles

- None consulted during the initial planning import.

### Root Artifacts

- `package.json`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`

### Workspace Artifacts

- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/workspaces/website/manifest.yaml`
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/manifest.yaml`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/manifest.yaml`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/schemas/*`
- `.claude/workspaces/seo/satellite-network/scripts/*`
- `.claude/workspaces/pitch/manifest.yaml`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json`
- `.claude/workspaces/pitch/schemas/*`

## Doc/Code Tensions

No direct contradiction observed during the planning grounding pass. The docs and live surfaces describe the current validation layers accurately. The gap is that no existing layer requires a newly authored cross-phase promise to name its enforcement owner before downstream phases rely on it.

## Addendum Log

- 2026-05-22: Imported portable seed report `issues/P-draft-phase-contract-coverage.md` into canonical planning issue structure and recorded initial sibling issue retirement guidance.
- 2026-05-22: Added operator constraint that the solution must cover all current cases and propose an implementation buildout across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.
