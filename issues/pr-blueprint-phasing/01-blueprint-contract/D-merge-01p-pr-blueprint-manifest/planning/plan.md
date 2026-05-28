# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `01-blueprint-contract`
Issue root: `issues/pr-blueprint-phasing/01-blueprint-contract/P-synth-01p-pr-blueprint-manifest/`

## User Intent Snapshot

Requested change: Create the permanent SEO-workspace blueprint manifest for data-led PR campaigns that are executed through `browser-core` against `chatgpt.com`.

Outcome sought: A reusable blueprint, not a one-off prompt run, with checkpointed phases for client intake, ChatGPT ideation, operator selection, research, research QA, press release PDF, research article markdown, journalist pitch markdown, browser recording, and verification.

Why this matters now: The current workflow depends on a single master prompt plus manual operator interventions. The framework needs a durable phase sequence that preserves quality even when each PR angle uses different research and calculations. This leaf is also the naming spine: the series dependency barrier blocks the prompt-flow leaves from hard-pinning handoff names until this manifest contract is accepted (`issues/pr-blueprint-phasing/SERIES.md`).

Constraints and exclusions: Use the current copied prompt at `issues/pr-blueprint-phasing/source-pr-prompt.md` as source material. Keep the blueprint in the `seo` workspace. Do not hard-code Good Gene Medical or the No-Relief Nights angle. Do not replace `browser-core` with Claude-in-Chrome MCP. Do not build a deterministic universal scoring calculator. Do not automate ChatGPT login.

Decision trigger: The plan is ready when it names the blueprint file, phase sequence, checkpoint boundaries, skill coverage, and Phase Contracts that implementation must create. All decisions are resolved; the phase awaits operator approval to advance to implementation.

## Scope

- Add a pure manifest at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` — frontmatter plus prose, 50-200 lines.
- Use `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, and `planning_root: .spec/workspaces/seo/`.
- Define the blueprint as a multi-phase workflow whose first phase prepares runtime folders and resolves client business context.
- Preserve the current source prompt as a blueprint input reference, then split its behavior across phases instead of embedding the whole prompt inline.
- Push every co-located domain artifact (adapted master-prompt template, per-phase prompt fragments, artifact reference shapes) into the sibling umbrella folder `.claude/workspaces/seo/data-led-pr-campaign/`, never under `blueprints/`.
- Name every client-facing phase to its materialized series leaf so downstream leaves can hard-pin the boundary.
- Include Phase Contracts for source-prompt availability, selected-angle approval, QA-approved findings, final deliverable existence, and browser-run evidence, classified by which enforcement owner can actually see them today.

## Non-Goals

- Do not create or edit the actual blueprint in this planning issue.
- Do not implement the prompt templates, PDF renderer, or browser automation here.
- Do not define a deterministic universal scoring calculator.
- Do not introduce a new workspace package when `seo` already exists.
- Do not specify the intermediate research/artifact paths in the manifest; those belong to `02p-pr-artifact-contracts`.

## Deliverables

- Planning decision for `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- Final ten-phase list, checkpoint model, and series-leaf name mapping for the future blueprint manifest.
- Phase Contract classification (blocking vs advisory) with named enforcement owners for downstream implementation.
- Preliminary Skill Gap list to be refined by the sibling skill-contract issue.

## Inputs Reviewed

- `issues/P-draft-pr-blueprint-phasing.md`
- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `issues/pr-blueprint-phasing/SERIES.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workspaces/seo/manifest.yaml`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `package.json`

## Findings

- The `seo` workspace already declares `artifact_root: seo/` and `planning_root: .spec/workspaces/seo/`, so the PR blueprint is a normal named-workspace blueprint.
- Both shipped SEO blueprints keep manifests as single markdown files under `.claude/workspaces/seo/blueprints/` with frontmatter plus a Workflow diagram, Phase Intent, Handoffs, Phase Contracts, and Skill Gap prose. The PR manifest mirrors that shape.
- The copied source prompt is too large to embed in the manifest body. The manifest references the source prompt or a future umbrella template; prompt-specific implementation belongs in prompt/skill surfaces.
- Both shipped blueprints make their setup phase a checkpoint: `backlink-preflight` is `checkpoint: true` ("Stops at the preflight checkpoint for user approval") and `seo-spider-preflight` is `checkpoint: true`. The operator's brief enumerated five client-facing checkpoints and omitted preflight; the operator resolved this (2026-05-28) by adding preflight as a sixth approval checkpoint to match shipped SEO blueprints.
- Both shipped blueprints name their manual operator-approval phase `*-review` with `scope: review` (`backlink-review`, `seo-review`). The framework concept is a "checkpoint" — "a pause where you review before continuing" (`.claude/docs/framework-overview.md`) — but the host-codebase phase-naming convention for an operator-approval phase is `*-review` + `scope: review`.
- A blueprint phase name and its contract-leaf slug are different namespaces. Downstream leaves hard-pin the blueprint's phase name as the single source of truth, so series leaf `05s-pr-angle-checkpoint` (a work-package name) can design a phase named `pr-angle-review` without runtime drift, as long as this brief records the mapping.
- Enforcement reality: `bun run contracts:verify` (`package.json:11`) rejects blocking Phase Contract rows whose `enforced_by` owner does not exist (`.claude/skills/meta-create-blueprint/SKILL.md`). Two owners exist today: `handoff-schema` (evidence `.claude/hooks/validation/validate-handoff-schema.ts`) and `deterministic-deliverable-verification` (evidence `.claude/workflow/orchestrator/verification.md`), the latter checking that declared output paths exist on disk, that canonical deliverables exist, and that they contain no placeholder text.
- `framework:verify` exists (`package.json:42`) and shells through `bun run contracts:verify` inside a broad regression suite. The targeted blueprint-contract command for this leaf is `bun run contracts:verify`; `framework:verify` is the wider regression surface, optional for this leaf.
- The operator's phrase "browser-core global plugin" maps to the framework's global `browser-core` skill plus the browser-pack layer; browser packs are not first-class blueprint phases and stay as promotion notes for stable flat operations.

## Judge Synthesis

Both consultants converged on the structural spine and, after one rebuttal round plus an operator-authorized deeper round, on every contract-classification point. Synthesis adopts the converged spine, resolves the angle-phase name on host-codebase fit, corrects one factual verifier claim, and leaves a single operator-intent fork open.

Converged and adopted:

- Pure manifest at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; domain artifacts in the sibling umbrella folder; prompt-as-input, not body (`.claude/skills/meta-create-blueprint/SKILL.md`).
- Ten phases, with the eight client-facing phases named to the series leaves and the two framework-owned phases (`pr-campaign-preflight`, `pr-final-review`) left unmapped, since series leaf `13s-pr-blueprint-integration` verifies the assembled contract rather than running as a live campaign phase (`issues/pr-blueprint-phasing/SERIES.md`).
- The brief's separate `pr-angle-ideation` phase collapses into `pr-prompt-intake` (leaf 04), which already owns submit-and-produce-angles as one unit; leaf 05 owns operator selection.
- `seo/deliverables/pr/` as the hard deliverable root; runtime evidence under `.spec/workspaces/seo/`; the memory/output split matches the `planning_root`/`artifact_root` pair (`.claude/docs/architecture.md`).
- `browser-core` as the only browser lane; pack-promotion stays as notes, not a phase.
- The monolithic single-phase alternative is rejected: it reproduces the seed's failure mode where fluent final copy arrives before calculations finish.
- Phase Contract classification (see `## Decision`): adjacent handoffs blocking via `handoff-schema` now; final-review deliverable-existence and placeholder-absence blocking via `deterministic-deliverable-verification` now; QA-verdict and PDF-styling semantic gates advisory with promotion criteria until a sibling leaf delivers an inspectable owner.

Resolved forks:

- Angle-phase name (Merged, on host-codebase fit): `pr-angle-review` with `skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`. Both shipped blueprints use `*-review` + `scope: review` for the manual operator-approval phase, and the phase-name-vs-leaf-slug distinction means there is no drift. The brief records the mapping: series leaf `05s-pr-angle-checkpoint` (work package) designs blueprint phase `pr-angle-review`.
- Verifier command (Codex correct, factual): `framework:verify` exists and shells through `contracts:verify`. Implementation runs the targeted `bun run contracts:verify` for this blueprint; `framework:verify` is available as the wider regression surface if the implementation plan wants it.

Resolved by operator (see `## Decision`): preflight is a `checkpoint: true` approval phase (six gates total), matching every shipped SEO blueprint.

## Decision

Adopt the following blueprint contract for implementation. Every item below is final; the preflight checkpoint status was the one operator decision and is resolved (Option A, 2026-05-28).

Phase spine (ten phases; series leaf in parentheses where it maps):

1. `pr-campaign-preflight` (`checkpoint: true`) — framework-owned. Resolve client business truth from `.spec/shared/business/` first then public research, verify ChatGPT login plus Pro/Extended availability and halt for operator login when absent, create `seo/deliverables/pr/`, snapshot the source prompt. Per-blueprint init is the blueprint's first phase, not a separate bootstrap skill (`.claude/skills/meta-create-blueprint/SKILL.md`). The operator approves resolved business context and verified ChatGPT readiness before ideation begins.
2. `pr-prompt-intake` (leaf 04) — fill and submit the adapted master prompt via `browser-core`, produce angle options with virality scoring; explicitly request varied data-led angles, not only "index" concepts.
3. `pr-angle-review` (leaf 05 `pr-angle-checkpoint`) — `skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`. Operator approves one angle with anti-crowding constraints or asks for more ideas; presents exactly the top three unless the operator asks for more.
4. `pr-research-build` (leaf 06) — the approved angle drives source discovery, source ledger, method, calculations or clearly-labeled proxies, and findings; does not reopen angle selection.
5. `pr-research-qa` (leaf 07) — `checkpoint: true`. A separate ChatGPT UI double-check prompt that emits approved / revise / blocked.
6. `pr-press-release` (leaf 08) — `checkpoint: true`. Raw markdown plus styled PDF under `seo/deliverables/pr/`.
7. `pr-research-article` (leaf 09) — `checkpoint: true`. Footnoted markdown.
8. `pr-journalist-pitch` (leaf 10) — `checkpoint: true`. Pitch markdown using pitching best practices; no media-list scope.
9. `pr-browser-core-recording` (leaf 11) — persist the browser-core run manifest, log, and evidence; pack-promotion stays as notes.
10. `pr-final-review` — framework-owned. Verify the three hard deliverables and the browser evidence exist, no placeholders remain, and the handoff is complete. Distinct from leaf 13 `pr-blueprint-integration`, which verifies the assembled blueprint contract rather than running as a campaign phase.

Subroutine rule: manual phases omit `subroutines` entirely; phases that will hard-pin targets carry an ordered `subroutines:` array only once the sibling skills exist, delegating to SKILL.md by omitting the key until then, and never emit an empty array (`.claude/skills/meta-create-blueprint/SKILL.md`).

Phase Contracts:

- Blocking now, `handoff-schema`: every adjacent phase boundary, evidence `.claude/hooks/validation/validate-handoff-schema.ts`.
- Blocking now, `deterministic-deliverable-verification`: `pr-final-review` blocked until the three hard deliverables under `seo/deliverables/pr/` exist and are placeholder-free, evidence `.claude/workflow/orchestrator/verification.md`.
- Advisory with `Promotion criterion:` line: research-QA-verdict-before-final-copy (owner created by `03p-pr-skill-contracts`) and design-system-styling-before-PDF (owner created by `02p-pr-artifact-contracts`). Neither current owner inspects an artifact status field, so declaring them blocking would fail `contracts:verify`.

Skill coverage: preliminary Skill Gap table only; deep skill-shape decisions deferred to `03p-pr-skill-contracts`. `manual` (exists) covers angle-review; `browser-core` (exists, global) covers every ChatGPT step; everything else is a gap. The source-prompt template and artifact paths are owned by `02p-pr-artifact-contracts`.

Preflight checkpoint (operator-resolved 2026-05-28, Option A): `pr-campaign-preflight` is `checkpoint: true`. Six operator gates total — preflight, angle-review, research-qa, press-release, research-article, journalist-pitch — matching every shipped SEO blueprint. The operator approves resolved business context and verified ChatGPT readiness before ideation begins.

## Dependencies

- This leaf is the spine; `02p-pr-artifact-contracts`, `03p-pr-skill-contracts`, and the prompt-flow leaves (`04s`-`07s`) hard-pin its phase names after acceptance (`issues/pr-blueprint-phasing/SERIES.md`).
- The two advisory Phase Contract owners are created by `03p` (QA-verdict) and `02p` (styling/artifact shape).
- Enforcement owners that already exist: `handoff-schema` and `deterministic-deliverable-verification`.

## Detailed Checklist

### Blueprint manifest shape
- [ ] Create exactly one file: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, frontmatter plus prose, 50-200 lines.
- [ ] Frontmatter carries `name`, `version`, `type: blueprint`, plus `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`, per `.claude/schemas/blueprint.schema.yaml`.
- [ ] No schemas, prompt libraries, templates, or JSON under `.claude/workspaces/seo/blueprints/`; co-located artifacts live under the sibling umbrella `.claude/workspaces/seo/data-led-pr-campaign/`.
- [ ] Manifest body sections mirror the live examples: Workflow diagram, Phase Intent, Handoffs, Phase Contracts, User Checkpoints, Skill Gap Analysis.

### Phase list and checkpoints
- [ ] Ten phases in order: `pr-campaign-preflight`, `pr-prompt-intake`, `pr-angle-review`, `pr-research-build`, `pr-research-qa`, `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, `pr-browser-core-recording`, `pr-final-review`.
- [ ] `pr-angle-review` is `skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`.
- [ ] `checkpoint: true` on preflight, angle-review, research-qa, press-release, research-article, journalist-pitch (six gates; preflight resolved as Option A).
- [ ] Record the name mapping: leaf `05s-pr-angle-checkpoint` -> blueprint phase `pr-angle-review`; leaf `11p-pr-browser-core-recording` -> blueprint phase `pr-browser-core-recording`.
- [ ] Manual phases omit `subroutines`; no phase emits an empty `subroutines` array.

### Phase Contracts classification
- [ ] Every frontmatter phase appears in exactly one of Blocking / Advisory / No Blocking Cross-Phase Contract.
- [ ] Each adjacent boundary gets a `handoff-schema` blocking row, evidence `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] `pr-final-review` deliverable-existence and placeholder-absence is a `deterministic-deliverable-verification` blocking row, evidence `.claude/workflow/orchestrator/verification.md`.
- [ ] QA-verdict-before-final-copy and design-system-styling-before-PDF are advisory rows with `owner created by issue ...` plus a `Promotion criterion:` line.

### Skill coverage (preliminary; deep decisions deferred to 03p)
- [ ] Skill Gap table marks `manual` and `browser-core` as existing and every PR-specific capability as a gap.
- [ ] Note that exact skill boundaries, inputs, outputs, and halts are owned by `03p-pr-skill-contracts`.
- [ ] Note that the source-prompt template and artifact paths are owned by `02p-pr-artifact-contracts`.

### Verification and preservation
- [ ] Implementation runs `bun run contracts:verify` and it passes for the new blueprint.
- [ ] Validate the manifest against `.claude/schemas/blueprint.schema.yaml`.
- [ ] Verify no files exist under `.claude/workspaces/seo/blueprints/` except the manifest.
- [ ] Verify no hard-coded Good Gene Medical facts or No-Relief Nights specifics in the manifest body.
- [ ] Confirm `browser-core` remains the browser lane; no Claude-in-Chrome MCP.

## Acceptance Criteria

- The future blueprint manifest can be implemented as a valid SEO-workspace blueprint.
- The phase sequence covers the operator's proposed work phases plus the framework-owned preflight, browser recording, and final review.
- Every client-facing phase name matches its series leaf, so downstream leaves hard-pin one canonical boundary name.
- The manifest preserves the current master prompt as source material without keeping the workflow monolithic.
- The blueprint has explicit checkpoints before every irreversible or client-facing deliverable step.
- The blueprint makes it impossible, by Phase Contract, to write final copy before a separate research QA phase approves the findings, and impossible for `pr-final-review` to pass with a missing or placeholder deliverable.

## Done Means

- Planning records the target blueprint path, final phase sequence, checkpoint gates, name mapping, Phase Contract classification, non-goals, and verification needs.
- Both consultant files contain substantive independent positions plus substantive rebuttal addendums.
- The preflight checkpoint decision is resolved (Option A, `checkpoint: true`); on operator approval the phase advances `P-synth -> I-draft`.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/schemas/blueprint.schema.yaml`
- `package.json` - source of the `contracts:verify` and `framework:verify` script definitions.
- `issue-series-structure.md` - referenced by the framework index but absent in this checkout.

## Doc/Code Tensions

- `issue-series-structure.md` is listed in `.claude/docs/reference-index.md` as the root artifact for complex issue series, but the file is absent. The materialized series follows the consult-skill embedded series contract and records this as documentation drift.
- The operator said "browser-core global plugin"; the framework docs describe `browser-core` as a global skill and browser packs as a framework layer above it. Resolved term: use `browser-core` as the browser automation lane and reserve browser packs for stable flat recipes.

## Addendum Log

- 2026-05-27: Materialized from the portable seed and the operator's updated blueprint proposal.
- 2026-05-28: Codex and Claude independent planning positions written; one rebuttal round plus an operator-authorized deeper round completed.
- 2026-05-28: Planning synthesis. Adopted the converged ten-phase series-aligned spine and Phase Contract classification; resolved the angle-phase name to `pr-angle-review` + `scope: review` on host-codebase fit (with the leaf-slug mapping recorded); corrected the verifier facts (`framework:verify` exists at `package.json:42` and shells through `contracts:verify`; targeted command is `bun run contracts:verify`); left preflight checkpoint status as the one open operator decision.
- 2026-05-28: Operator resolved the preflight checkpoint fork (Option A): `pr-campaign-preflight` is `checkpoint: true`, six gates total. Synthesis `## Decision` finalized; phase awaiting operator approval to advance `P-synth -> I-draft`.
