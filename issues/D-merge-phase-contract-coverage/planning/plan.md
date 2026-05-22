# Planning Brief - Phase Contract Coverage

## User Intent Snapshot

**Requested change.** Convert the portable seed report at `issues/P-draft-phase-contract-coverage.md` into a canonical planning issue. The operator wants the common framework execution-time failure pattern named and solved without bloating the framework or adding a mental model that is hard to maintain. The solution must cover every current phase-boundary case and the implementation plan must include a full buildout across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.

**Outcome sought.** Framework authors should have a small, enforceable rule for cross-phase promises: when one blueprint phase produces something another phase relies on, the promise must name its source, consumer, enforcement owner, blocking point, and failure code before runtime can treat it as reliable. Every existing blueprint phase boundary must either declare that coverage locally or be explicitly classified as having no blocking cross-phase contract.

**Why this matters now.** The current issue folder set shows repeated defects where phase contracts exist in prose, naming, or orchestrator discipline, but no handoff schema field, hook, deterministic verification check, skill gate, or explicit `test-verify` phase owns the blocking check. Those failures surface late as silent suppression, fallback rendering, flattened typed data, delayed SEO findings, or verification data stored under `issues/`.

**Constraints and exclusions.** Prefer the lowest net complexity change that satisfies the issue. Reuse existing surfaces: `contracts:verify`, `skills:scan`, handoff validation, skill-specific gate scripts, and `test-verify`. Do not introduce a new runtime mode, new orchestration service, global contract database, catch-all LLM review gate, fallback conversion layer, or any dependency on `issues/` as runtime data. **Do not collapse all existing issue folders into this issue** - this umbrella names the shared execution-pattern failure; siblings keep their own lifecycles.

**Decision trigger.** All five planning forks are resolved in `## Decision` below. The plan is execution-ready pending user approval.

## Scope

In scope:

- A lightweight phase-boundary contract coverage pattern for framework-owned promises that cross blueprint phase boundaries.
- A static authoring check extending `contracts-verify.ts`, fired through the existing `framework:verify` lane, that fails when a blocking cross-phase contract lacks an enforcement owner or a resolvable evidence path.
- Documentation updates that explain the rule in framework vocabulary: workspace, blueprint, phase, skill, subroutine, handoff, deterministic verification, verification phase, and checkpoint.
- A small set of fixture examples proving the model can express representative historical failure classes: data-shape mismatch, canonical-source split, and rendered-output omission.
- A full current-surface backfill across every existing workspace, blueprint, phase frontmatter declaration, handoff section, verification phase, workspace template, and workspace-specific runtime/schema surface that declares phase contracts.
- Guidance on which existing issue folders defer, unblock, or keep.

Out of scope:

- Implementing every concrete sibling issue's runtime fix inside this issue.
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
- No deletion of sibling issue folders until their runtime owner lands and `framework:verify` proves the relevant phase-boundary contract has been promoted from advisory to blocking.

## Deliverables

1. A framework vocabulary entry: **phase-boundary contract coverage**, distinct from handoff-shape validation, deterministic deliverable verification, `test-verify` cross-reference checks, and skill-shape conformance.
2. A `## Phase Contracts` section convention with three sub-tables (`### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`) that lives inside each blueprint markdown file.
3. A static verification extension to `.claude/workflow/scripts/contracts-verify.ts` that runs through the existing `framework:verify` chain (no new `package.json` script).
4. Documentation updates in `.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, and a one-paragraph mention in `.claude/docs/framework-overview.md`.
5. At least three worked examples or fixtures covering:
   - data-shape mismatch
   - canonical-source split
   - rendered-output omission
6. Sibling issue retirement matrix produced before merge: `defer`, `keep-and-unblock`, or `keep-with-promotion-criteria` for every current issue folder.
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
- `.claude/hooks/validation/validate-parallel-execution.ts`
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

1. The framework already has the execution hierarchy this issue needs to respect: workspace, blueprint, phase, skill, and subroutine. The solution attaches to that hierarchy rather than introducing a new control plane.

2. The verification model already has two runtime layers: hook-owned deterministic deliverable verification and explicit blueprint-authored `test-verify` phases. This issue decides how contract coverage points into those layers, not replaces them.

3. `handoff-v1` already validates invocation shape, path-backed inputs, selected subroutines, and outputs. It is appropriate for invocation contracts, but not every cross-phase promise belongs inside handoff JSON.

4. `test-verify` already owns narrow cross-reference checks after lossy transformations or fidelity-sensitive builds. It is the natural home for many phase-boundary checks.

5. `contracts:verify` already exists as a static framework contract verifier in `framework:verify`. Extending it is the least surprising place to catch missing coverage declarations.

6. `skills:scan` already proves the framework accepts static markdown/filesystem scanning for authoring contracts. This issue follows that pattern without adding a new mental model.

7. The existing issue set splits into two classes: process gaps where check-owner discipline may be the main fix, and concrete runtime defects that still need their own implementation even after coverage discipline exists. The seed-report exclusion at line 122 (`Do not collapse all existing issue folders into this issue. This issue names the shared execution-pattern failure.`) forbids absorbing those concrete runtime defects into this umbrella.

8. Current blueprint files already expose the right local attachment points: frontmatter `phases`, `## Phases` or `## Phase Intent`, `## Handoffs`, `## Verification Strategy`, and explicit `test-verify` phases. The all-case buildout annotates or verifies those surfaces instead of adding a detached registry.

9. Some workspaces have phase-contract surfaces outside blueprint markdown. `seo/satellite-network` owns a runbook, phase input map, schemas, scripts, examples, and ledger concepts; `pitch` owns blueprint config and schemas. The implementation sweep includes those surfaces when they define data that later phases consume.

10. Markdown tables hold scalars per cell. Encoding the typed blocker as a nested YAML object inside one cell is brittle for `contracts-verify.ts` to parse and awkward for authors; encoding it as two flat columns preserves the typed semantics while honoring host-codebase parsing patterns established by `scan-skill-shape.ts` and the existing `contracts-verify.ts`.

## Decision

### Fork 1 - Where coverage declarations live

**Decision: Local `## Phase Contracts` section in each blueprint markdown file.**

Three sub-tables: `### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`. The blueprint markdown is the single source of truth for phase ownership, handoffs, parallel-with declarations, and verification sub-phases (`.claude/docs/llm-context.md`); contract coverage attaches to that same surface. A central registry or skill-frontmatter approach would force operators to maintain two parallel control planes for the same blueprint. The third sub-table classifies manual/system/prep phases (e.g., `project-init`, `info-gathering`, `deployment`) without per-row scaffolding.

### Fork 2 - Which verifier enforces authoring coverage

**Decision: Extend `.claude/workflow/scripts/contracts-verify.ts`.** No new `package.json` script.

`contracts-verify.ts` is already wired into `framework:verify`, already mixes generated-artifact freshness checks with subroutine-shape warnings, and is the named home for static framework contract checks. Adding blueprint phase-contract scanning is the same category. Fragmenting verification across additional entrypoints would harm the single-checker discoverability the framework currently has.

### Fork 3 - Row shape for blocking and advisory contracts

**Decision: Merged - Claude's three-sub-table visual structure with Codex's broader row semantics and Codex's two-column blocker encoding.**

Blocking-row fields:

| Field | Required | Notes |
|---|---|---|
| `id` | yes | `<blueprint-name>.<short-slug>` |
| `produced_by` | yes | exact phase name from the same blueprint's frontmatter `phases:` array |
| `consumed_by` | yes | exact phase name from the same blueprint's frontmatter `phases:` array |
| `source_artifact` | conditional | repo-relative path; required when the promise is carried by a concrete file (schema, config, runbook, script); null when the promise is purely phase-to-phase |
| `consumer_artifact` | conditional | repo-relative path; paired with `source_artifact` |
| `enforced_by` | yes | enum (see Fork 4) |
| `blocks_at_kind` | yes | enum (see Fork 4) |
| `blocks_at_target` | yes | repo-relative path or in-blueprint name matching `blocks_at_kind` |
| `failure_code` | yes | `UPPER_SNAKE_CODE` |
| `evidence` | yes | repo-relative path that resolves on disk; for centrally-owned enums, must match the verifier-owned canonical map exactly |

Advisory-row fields: `id`, `produced_by`, `consumed_by`, `reason_blocking_not_owned` (required). When the advisory row exists because a sibling issue must create the runtime owner, `reason_blocking_not_owned` takes the form `"owner created by issue <slug>"` and the row also carries a written promotion criterion stating what must land before the row promotes to blocking.

`evidence: null` is rejected as maintainer-hostile. The verifier carries a canonical enum-to-path map so authors of centrally-owned enums (e.g., `handoff-schema`) name the path verbatim. Path-backed enforcement is the host-codebase norm: `validate-handoff-schema.ts` enforces path-backed input existence, `scan-skill-shape.ts` enforces subroutine file existence.

### Fork 4 - Fixed enums and cross-checks

**Decision: Fixed `enforced_by` enum with mandated `blocks_at_kind` mapping.**

`enforced_by` enum:

- `handoff-schema`
- `hook`
- `deterministic-deliverable-verification`
- `skill-gate-script`
- `test-verify`
- `framework-verify`

`blocks_at_kind` enum:

- `phase`
- `checkpoint`
- `hook`
- `verification-phase`
- `skill-gate-script`
- `framework-verify-script`

Cross-check rules the verifier enforces:

| `enforced_by` | required `blocks_at_kind` | required `evidence` shape |
|---|---|---|
| `handoff-schema` | `hook` | canonical: `.claude/hooks/validation/validate-handoff-schema.ts` |
| `hook` | `hook` | path to the hook file under `.claude/hooks/validation/` |
| `deterministic-deliverable-verification` | `phase` | canonical: `.claude/workflow/orchestrator/verification.md` |
| `test-verify` | `verification-phase` | path to a subroutine under `.claude/skills/test-verify/subroutines/verify/<name>.md` |
| `skill-gate-script` | `skill-gate-script` | path to a script under `.claude/skills/<skill>/scripts/` or `.claude/workspaces/<workspace>/<package>/scripts/` |
| `framework-verify` | `framework-verify-script` | path to a script invoked by the `framework:verify` chain in `package.json` |

Adding a new `enforced_by` value is a framework contract amendment, not a per-blueprint choice. The fixed set keeps the runtime surface stable and forces every author to choose an existing layer.

### Fork 5 - Sibling issue retirement shape

**Decision: Keep-most with promotion criteria; defer the three coverage-allocation siblings; keep-and-unblock `P-draft-decouple-verify-issues`.**

The seed report's `## Constraints And Exclusions` at line 122 explicitly states: *"Do not collapse all existing issue folders into this issue. This issue names the shared execution-pattern failure."* That direct operator exclusion overrides any reading of the all-case constraint as a license to absorb sibling runtime issues. The all-case constraint means **every blueprint phase boundary is classified now**, not every sibling runtime owner is implemented in one PR.

- **Defer** (do not start until this umbrella synthesizes the verifier-owner placement decision): `P-draft-meta-verification-coverage`, `P-draft-render-image-coverage`, `P-draft-mockup-content-coverage`. The umbrella may genuinely subsume these when synthesis decides where their verifier owners live; starting them in parallel risks duplicate placement decisions.
- **Keep-and-unblock**: `P-draft-decouple-verify-issues`. It fixes a `framework:verify` data-provenance defect; the umbrella's verifier lane depends on `framework:verify` being trustworthy, so this sibling unblocks first.
- **Keep-with-promotion-criteria**: `P-draft-section-shape-alignment`, `P-draft-section-markdown-piping`, `P-draft-canonical-geo-source`, `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`, `P-draft-parallel-execution-mandate`, `P-draft-handoff-constraint-propagation`, `P-draft-orchestrator-resume-contract`, `P-draft-canonical-business-sections`, `P-draft-design-system-motion`. Each owns concrete runtime behavior (Astro generation and leak gate; typed header rendering; `validate-parallel-execution.ts` hardening; resume-readiness artifact; canonical data-source wiring; design-system motion). The umbrella backfill creates an **advisory row** in the relevant blueprint with `reason_blocking_not_owned: "owner created by issue <slug>"` and a written promotion criterion stating what must land. The sibling lifecycle remains the canonical source of truth for that runtime work; when the sibling merges, its closing checklist promotes the umbrella's advisory row to blocking and points `evidence` at the new owner path.

Final implementation produces a sibling-retirement matrix as a merge prerequisite, with each row citing the contract row or runtime implementation that justifies `defer` / `keep-and-unblock` / `keep-with-promotion-criteria`.

### Block-mode landing

`contracts:verify` lands **already enabled in block mode** in the same PR as the full backfill. A warn-only stage would guarantee drift. The strict cutover keeps the truth in the verifier from day one. The backfill is the implementation.

## Detailed Checklist

### Workstream A - Vocabulary And Ownership

- [ ] Add `phase-boundary contract coverage` to `.claude/docs/concepts.md` with a one-paragraph definition distinguishing it from handoff validation, deterministic deliverable verification, `test-verify` cross-reference checks, and skill-shape conformance.
- [ ] Add one rule line to `.claude/docs/llm-context.md` under Key Rules: "Every cross-phase promise in a blueprint must be declared in the blueprint's `## Phase Contracts` section and owned by an existing enforcement layer."
- [ ] Add a one-paragraph mention to `.claude/docs/framework-overview.md` near the verification description; do not bloat the overview.
- [ ] State explicitly in the new doc text that this is an authoring discipline scanned by `framework:verify`, not a new runtime mode.
- [ ] State explicitly that advisory prompt-facing obligations must not masquerade as blocking verification.

### Workstream B - Declaration Shape

- [ ] Lock the three-sub-table shape: `### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract`.
- [ ] Lock the blocking-row column set: `id`, `produced_by`, `consumed_by`, `source_artifact`, `consumer_artifact`, `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, `evidence`.
- [ ] Lock the advisory-row column set: `id`, `produced_by`, `consumed_by`, `reason_blocking_not_owned`, and (when the advisory is sibling-owned) a written promotion criterion.
- [ ] Lock the `enforced_by` enum: `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify`.
- [ ] Lock the `blocks_at_kind` enum: `phase`, `checkpoint`, `hook`, `verification-phase`, `skill-gate-script`, `framework-verify-script`.
- [ ] Lock the `enforced_by` → `blocks_at_kind` → `evidence` cross-check matrix from Fork 4.
- [ ] Document that `produced_by`, `consumed_by`, and (when `blocks_at_kind: phase` or `verification-phase`) `blocks_at_target` must be exact phase names from the same blueprint's frontmatter `phases:` array.
- [ ] Document the verifier-owned canonical-path map for centrally-owned enums (`handoff-schema` → `.claude/hooks/validation/validate-handoff-schema.ts`; `deterministic-deliverable-verification` → `.claude/workflow/orchestrator/verification.md`); reject `evidence: null`.

### Workstream C - Static Verification

- [ ] Extend `.claude/workflow/scripts/contracts-verify.ts` to walk `.claude/workspaces/*/blueprints/*.md`.
- [ ] Parse blueprint frontmatter `phases:` into the canonical phase set.
- [ ] Parse the `## Phase Contracts` section into the three sub-tables.
- [ ] Fail when:
  - a phase in `phases:` does not appear in any sub-table or in `### No Blocking Cross-Phase Contract`.
  - a blocking row names a `produced_by`, `consumed_by`, or in-blueprint `blocks_at_target` that does not match a phase in the same blueprint.
  - a blocking row's `enforced_by` is not in the fixed enum.
  - a blocking row's `blocks_at_kind` does not match the `enforced_by` cross-check matrix.
  - a blocking row's `evidence` path does not resolve on disk.
  - a blocking row uses a centrally-owned `enforced_by` whose `evidence` does not match the canonical-path map.
  - an advisory row lacks `reason_blocking_not_owned`.
- [ ] Emit `skills:scan`-style structured findings so the failure surface stays consistent with `.claude/hooks/scripts/scan-skill-shape.ts`.
- [ ] Add fixture coverage under the existing `contracts-verify` tests directory for: valid blueprint, missing-coverage blueprint, dangling-phase-reference blueprint, unknown-enforcer blueprint, missing-evidence blueprint, non-canonical centrally-owned evidence path, satellite-network workspace-specific evidence path.
- [ ] Do not add a new `package.json` script.

### Workstream D - Existing Layer Integration

- [ ] Document that `handoff-schema` rows do not duplicate the runtime check performed by `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] Document that `test-verify` rows must reference an actual subroutine file under `.claude/skills/test-verify/subroutines/verify/<name>.md` and that the subroutine itself is responsible for the runtime check.
- [ ] Document that `skill-gate-script` rows must reference an actual script file under `.claude/skills/<skill>/scripts/` or `.claude/workspaces/<workspace>/<package>/scripts/`.
- [ ] Document that `deterministic-deliverable-verification` rows acknowledge the post-skill verification chain at `.claude/workflow/orchestrator/verification.md` without duplicating it.
- [ ] Document that `framework-verify` rows reference a script in the `framework:verify` chain in `package.json`.
- [ ] Document that `evidence` proves an owner surface exists; it does not prove the owner is strong enough. When the owner is a verifier, fixture or test coverage is still required to prove the verifier checks the promised contract.

### Workstream E - Examples And Sibling Mapping

- [ ] Add a worked example for **data-shape mismatch** using composition-map → component-coverage; document how it covers the `section-shape-alignment` failure class.
- [ ] Add a worked example for **canonical-source split** using IA/navigation → composition-map → render; document how it covers the `canonical-geo-source` failure class.
- [ ] Add a worked example for **rendered-output omission** using composition-map → render-coverage; document how it covers the `render-image-coverage` and `section-markdown-piping` failure classes.
- [ ] Each example names exact `produced_by`, `consumed_by`, `source_artifact`, `consumer_artifact`, `enforced_by`, `blocks_at_kind`, `blocks_at_target`, and `evidence` values that match the backfilled blueprint.
- [ ] Produce the sibling-retirement matrix listing `defer` / `keep-and-unblock` / `keep-with-promotion-criteria` for every current issue folder, with the umbrella's blocking or advisory row cited as justification.

### Workstream F - Current-Surface Backfill

- [ ] Add `## Phase Contracts` skeleton to `.claude/workspaces/global/blueprints/_template.md` with all three sub-tables and inline authoring guidance.
- [ ] Backfill `.claude/workspaces/website/blueprints/technical-seo-fix.md`.
- [ ] Backfill `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Backfill `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] Backfill `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Backfill `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- [ ] Backfill `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
- [ ] Backfill `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- [ ] Backfill `.claude/workspaces/seo/blueprints/satellite-network.md`, including rows whose `source_artifact` / `consumer_artifact` / `evidence` paths reach into `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`, `runbook.md`, `phase-input-map.json`, and `schemas/*.schema.json` where those files define data later phases consume.
- [ ] Backfill `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, including rows whose `source_artifact` / `consumer_artifact` / `evidence` paths reach into `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` and `.claude/workspaces/pitch/schemas/*`.
- [ ] For every blocking row created during backfill: if the named `evidence` path does not yet exist (because a sibling runtime issue must create it), mark the row **advisory** with `reason_blocking_not_owned: "owner created by issue <slug>"`, keep the sibling open, and record the row's pending promotion in the sibling-retirement matrix.
- [ ] Generate a verifier-visible current-surface coverage result as part of `contracts:verify` without making `issues/` runtime data.

### Workstream G - Verification

- [ ] Run `bun run contracts:verify` and confirm the new lane fails on seeded broken fixtures and passes on the backfilled real blueprints.
- [ ] Run `bun run skills:scan` to confirm no regression in skill-shape findings.
- [ ] Run `bun run hooks:typecheck` since `contracts-verify.ts` is TypeScript.
- [ ] Run `bun run framework:verify` end-to-end as the merge gate.
- [ ] Confirm the new scanner reads only `.claude/workspaces/*/manifest.yaml`, `.claude/workspaces/*/blueprints/*.md`, and declared `evidence` paths; no `.spec/`, no `issues/`.
- [ ] Confirm every blueprint enumerated in Workstream F appears in the scanner's parsed-blueprint list.
- [ ] Attach the sibling-retirement matrix to the merge readiness artifacts.

## Acceptance Criteria

- A framework author can look at a cross-phase promise and identify its source, consumer, enforcement owner, blocking point, and failure code from the blueprint's `## Phase Contracts` section without reading verifier source.
- `framework:verify` fails when a blocking phase-boundary contract has no enforcement owner, has a missing evidence path, has a mismatched `enforced_by` / `blocks_at_kind` pairing, or names a centrally-owned enum with a non-canonical evidence path.
- Advisory prompt-facing obligations are explicitly classified under `### Advisory` with `reason_blocking_not_owned` and do not look like runtime guarantees.
- At least three historical failure classes are expressible in the chosen coverage declaration shape with worked examples.
- The implementation reuses existing validation and verification surfaces; no new `package.json` script, no new runtime mode, no new control plane.
- Every existing workspace and blueprint is covered by the implementation sweep.
- Every existing blueprint phase boundary is either covered by a local blocking row, classified under `### Advisory`, or classified under `### No Blocking Cross-Phase Contract`.
- `.claude/workspaces/global/blueprints/_template.md` teaches the chosen pattern so future blueprints inherit it.
- Workspace-specific phase-contract surfaces outside blueprint markdown (`seo/satellite-network` runtime, `pitch` config and schemas) are included when they feed later phases.
- The sibling-retirement matrix is present and every kept sibling that owns runtime work has a corresponding advisory row in the umbrella's backfill with a written promotion criterion.

## Done Means

Planning is done when this synthesized brief is approved by the operator. Implementation begins by running `consult-issue` against `implementation/plan.md` for both consultants.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`
- `.claude/docs/concepts.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/scripts/generate-skill-deps.ts`

### Principles

- None consulted during the synthesis pass.

### Root Artifacts

- `package.json`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-parallel-execution.ts`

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

No direct contradiction observed during the planning grounding pass. The docs and live surfaces describe the current validation layers accurately. The gap is that no existing layer requires a newly authored cross-phase promise to name its enforcement owner before downstream phases rely on it; this synthesis closes that gap by adding the `## Phase Contracts` authoring surface and extending `contracts-verify.ts` to enforce it.

## Addendum Log

- 2026-05-22: Imported portable seed report `issues/P-draft-phase-contract-coverage.md` into canonical planning issue structure and recorded initial sibling issue retirement guidance.
- 2026-05-22: Added operator constraint that the solution must cover all current cases and propose an implementation buildout across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.
- 2026-05-22: Synthesized both consultant positions and both rebuttal rounds (including the operator-invoked deeper-debate round). Locked all five forks: local `## Phase Contracts` section in blueprint markdown; extend `contracts-verify.ts`; merged row shape with `source_artifact`/`consumer_artifact` plus two-column `blocks_at_kind`/`blocks_at_target`; fixed enums with mandated cross-checks and verifier-owned canonical-path map; keep-most sibling retirement with promotion criteria, anchored on seed-report line 122. Block-mode landing in same PR as full backfill.
