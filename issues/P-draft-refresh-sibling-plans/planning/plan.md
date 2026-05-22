# Planning Brief - Refresh Sibling Plans

## User Intent Snapshot

**Requested change.** Now that `phase-contract-coverage` has merged to `main` (commits `5ccf8722` + merge `64ddff37` + cleanup `97d0840a`) and the framework now carries a `## Phase Contracts` authoring discipline, a runtime `contracts:verify` enforcement lane, `meta-create-blueprint` / `meta-update-skill-subroutines` upkeep gates, and a sibling-retirement matrix that pre-classified every existing draft sibling, refresh every sibling `P-draft-*` / `I-draft-*` issue folder's `planning/plan.md` and independent `planning/claude.md` (plus the corresponding `implementation/` artifacts when present) so the planning brief and the independent Claude position both reflect the merged framework reality instead of the pre-merge framework state they were authored against.

**Outcome sought.** Every kept sibling carries a planning brief and a Claude independent position that explicitly names: (1) which `## Phase Contracts` sub-table row the sibling's runtime owner must land (blocking / advisory / no-blocking), (2) the canonical evidence path the row must point at (per `CANONICAL_EVIDENCE` and `CROSS_CHECK_MATRIX`), (3) the `CoverageFinding.kind` that would fire from `contracts:verify` if the sibling fails to land its owner, (4) the meta-skill upkeep gate the sibling must satisfy (`meta-create-blueprint` if it adds a blueprint; `meta-update-skill-subroutines` if it hard-pins a subroutine), and (5) the promotion criterion that flips the row from advisory to blocking when the runtime owner lands. Every deferred sibling carries a plan note recording why it is deferred until after this umbrella's merge clarifies the verifier-owner surface.

**Why this matters now.** The merged Phase Contracts discipline is enforcing — once any of the kept siblings lands its runtime owner without authoring its Phase Contracts row, `contracts:verify` will either pass silently (leaving the new owner unclassified) or fail with an unhelpful generic `unclassified-phase` finding. The sibling planning briefs need to encode the new reality so that whoever resumes a sibling next does not re-author against the pre-merge framework. Without this refresh, every sibling carries planning prose that contradicts the merged framework's authoring discipline and risks reintroducing the orphan-promise pattern Phase Contracts was created to prevent.

**Constraints and exclusions.**
- Do not advance any sibling root past `P-draft` / `I-draft` as part of this umbrella; the refresh is plan/claude content only, not phase-state promotion.
- Do not absorb any kept-with-promotion-criteria sibling into this umbrella (the seed-report constraint at `issues/P-draft-phase-contract-coverage.md` that excluded absorption still applies).
- Do not modify any sibling's `codex.md` — Codex must rewrite its own independent position in its own consult pass.
- Do not modify framework code, blueprints, the verifier, or the meta-skills as part of this umbrella; refresh is documentation-only inside `issues/`.
- Do not delete any sibling folder, including the three `defer` rows.
- Do not introduce a new `## Phase Contracts Refresh` section or any other new top-level heading inside sibling planning briefs; integrate refresh content into existing sections per the `## Plan Editing Rule`.
- Honor the `P-draft-decouple-verify-issues` merge-ordering precondition: that sibling's merge clears the pre-existing `test:satellite-network-blueprint` ENOENT, which must happen before any sibling that depends on a clean `framework:verify` can land.

**Decision trigger.** Planning synthesis completes once both consultant positions name (a) the canonical refresh template that every kept-with-promotion-criteria sibling's plan.md must adopt, (b) the canonical refresh template for the single `keep-and-unblock` sibling (`P-draft-decouple-verify-issues`), and (c) the canonical defer-note template for the three `defer` siblings, with each template tied to the merged Phase Contracts surface by file path.

## Scope

The umbrella covers the 14 sibling roots classified by the merged `D-merge-phase-contract-coverage` sibling-retirement matrix:

**Keep-and-unblock (1):**
- `P-draft-decouple-verify-issues` — owner path `.claude/workflow/scripts/contracts-verify.ts` (and `test-satellite-network-blueprint.ts` cleanup).

**Keep-with-promotion-criteria (10):**
- `P-draft-canonical-business-sections`
- `P-draft-canonical-geo-source`
- `P-draft-design-system-motion`
- `P-draft-handoff-constraint-propagation`
- `P-draft-image-prop-wiring`
- `P-draft-nav-rendering-layer`
- `P-draft-orchestrator-resume-contract`
- `P-draft-parallel-execution-mandate`
- `P-draft-section-markdown-piping`
- `P-draft-section-shape-alignment`

**Defer (3):**
- `P-draft-meta-verification-coverage`
- `P-draft-mockup-content-coverage`
- `P-draft-render-image-coverage`

The seed file `P-draft-phase-contract-coverage.md` is excluded (it is a `.md` file, not a folder root).

## Non-Goals

- No advancement of sibling phase states (no `P-draft → P-synth`, no `P-synth → I-draft`, etc.).
- No absorption of any sibling into this umbrella.
- No modifications to `.claude/` framework code, blueprints, hooks, or skills.
- No modifications to any sibling's `codex.md`.
- No new blueprint authoring, new verifier finding kinds, or new meta-skill gates.
- No deletion of deferred-sibling folders.
- No re-litigation of Planning Fork 5 sibling classifications (they are merged authority).

## Deliverables

1. Refreshed `planning/plan.md` for each of the 11 kept siblings (1 keep-and-unblock + 10 keep-with-promotion-criteria), integrating Phase Contracts reality into existing sections per `## Plan Editing Rule`. Each refreshed plan names:
   - The specific blueprint(s) under `.claude/workspaces/*/blueprints/` whose `## Phase Contracts` section will gain a row when the sibling's runtime owner lands.
   - The required `enforced_by` enum value (from `EnforcedBy` union: `handoff-schema | hook | deterministic-deliverable-verification | skill-gate-script | test-verify | framework-verify`).
   - The required `blocks_at_kind` enum value (from `BlocksAtKind` union: `phase | checkpoint | hook | verification-phase | skill-gate-script | framework-verify-script`).
   - The canonical evidence path (per `CANONICAL_EVIDENCE` map for `handoff-schema` and `deterministic-deliverable-verification`; per `CROSS_CHECK_MATRIX` predicate for the other four).
   - The `CoverageFinding.kind` that fires if the sibling lands its runtime owner without authoring the row (typically `unclassified-phase` or `evidence-not-on-disk`).
   - The promotion-criterion sentence that flips the row from advisory to blocking when the owner exists on disk.
   - The meta-skill upkeep gate (`meta-create-blueprint` when adding a blueprint; `meta-update-skill-subroutines` when hard-pinning a subroutine that touches a phase).

2. Refreshed `planning/claude.md` for each of the 11 kept siblings, restating Claude's independent planning position against the merged Phase Contracts surface. Existing `## Rebuttal Addendum` and `## Addendum Log` sections preserved; the independent position is materially rewritten, which per the Substantive Consultant File Rule resets any existing `## Rebuttal Addendum` to pending.

3. Refreshed `implementation/plan.md` and `implementation/claude.md` for any kept sibling that already has a substantive implementation phase started. Detection rule: read each sibling's `implementation/plan.md`; if it carries a User Intent or scope beyond the standard scaffold, refresh it; otherwise leave it as scaffold.

4. Defer-note paragraph appended (under existing `## Addendum Log` only — no new heading) inside `planning/plan.md` for each of the 3 deferred siblings, recording: "Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live."

5. One umbrella-level Addendum Log entry per sibling refreshed, dated, recording which sections were rewritten and which were preserved.

## Inputs Reviewed

- `issues/P-draft-phase-contract-coverage.md` (seed file; merged on main; line 122 absorption exclusion still authoritative).
- Merged Phase Contracts surface on main: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/workspaces/global/blueprints/_template.md`, every backfilled blueprint under `.claude/workspaces/*/blueprints/`, `.claude/skills/meta-create-blueprint/SKILL.md`, `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`, `.claude/skills/meta-update-skill-subroutines/SKILL.md`.
- Merged docs trio on main: `.claude/docs/concepts.md` (Phase-Boundary Contract Coverage entry), `.claude/docs/llm-context.md` (Key Rules line), `.claude/docs/framework-overview.md` (verification paragraph).
- `.claude/docs/reference-index.md` (merged; `contracts-verify.ts` row plus new `test-contracts-verify.ts` row plus meta-skill enforcement rows).
- The pre-cleanup `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` content (14 rows; preserved in this brief's `## Scope` since the source folder was removed by commit `97d0840a`).
- Each sibling root's current `planning/plan.md` and `planning/claude.md` (to be read per sibling during the refresh pass).

## Findings

- The merged Phase Contracts surface enforces per-phase classification surjection — every blueprint phase appears in exactly one of `### Blocking` / `### Advisory` / `### No Blocking Cross-Phase Contract`. The `overclassified-phase` finding kind blocks any sibling that tries to land a runtime owner without classifying its target phase.
- The `CANONICAL_EVIDENCE` map enforces canonical evidence paths for centrally-owned enforcers: any sibling whose runtime owner enforces via `handoff-schema` must point at `.claude/hooks/validation/validate-handoff-schema.ts`; any sibling enforcing via `deterministic-deliverable-verification` must point at `.claude/workflow/orchestrator/verification.md`. Naming a non-canonical path raises `non-canonical-canonical-evidence`.
- The `skill-gate-script` evidence predicate accepts both `.claude/skills/<skill>/(scripts|test)/` and `.claude/workspaces/<workspace>/<package>/scripts/`. Siblings with workspace-runtime owners (e.g., satellite-network's `scripts/orchestrator-wrapper.ts`) must point at the workspace path; siblings with skill-local owners must point at the skill-local path.
- The `meta-create-blueprint` gate now requires every new blueprint to emit `## Phase Contracts`, classify every phase, include downstream parallel-barrier rows where needed, and run `bun run contracts:verify` before success. Any sibling that adds a new blueprint must thread its runtime owner through this gate.
- The `meta-update-skill-subroutines` gate now halts with `PHASE_CONTRACT_UPDATE_REQUIRED` or `CONTRACTS_VERIFY_FAILED` when hard-pinned or phase-impacting subroutine updates do not refresh the affected blueprint's Phase Contracts rows.
- `P-draft-decouple-verify-issues` is the only `keep-and-unblock` sibling: its runtime owner is already named (the `contracts-verify.ts` lane plus the `test-satellite-network-blueprint.ts` cleanup of the `issues/satellite-network/06-integration/` read). Its plan must be refreshed to state that its merge clears the pre-existing `test:satellite-network-blueprint` ENOENT for the framework as a whole.
- The 10 `keep-with-promotion-criteria` siblings all need to be authored with an advisory row first (because the runtime owner doesn't exist yet), with the `owner created by issue <slug>` literal in `reason_blocking_not_owned` plus a written promotion criterion, then promoted to a blocking row when each runtime owner lands.
- The 3 `defer` siblings (`P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`) do not yet need a Phase Contracts row because they target either the verifier itself (meta-verification-coverage) or content classes whose owner surface is unclear. Their plans only need a defer-note paragraph.

## Decision Framing

- **Fork A: Scope of refresh per sibling.** Refresh only the sections that carry framework-contract claims (User Intent Snapshot, Scope, Findings, Decision Framing, Acceptance Criteria, Done Means) versus full plan rewrite. Default lean: minimal section-targeted refresh per the `## Plan Editing Rule`, preserving sibling-specific scope intact. Locked at synthesis once both consultants weigh in.
- **Fork B: Refresh template authority.** A single canonical refresh template applied uniformly versus per-sibling-shaped refresh notes. Default lean: one canonical paragraph template for each of the three classifications (keep-and-unblock, keep-with-promotion-criteria, defer), with sibling-specific slots for blueprint name + `enforced_by` value + canonical evidence path. Locked at synthesis.
- **Fork C: Implementation phase coverage.** Refresh implementation artifacts only for siblings where implementation has substantively started versus refresh all implementation scaffolds uniformly. Default lean: refresh only substantive implementation artifacts; leave standard scaffolds alone since scaffolds will be filled when implementation actually begins. Locked at synthesis.
- **Fork D: Claude position rebuttal-reset interaction.** Whether materially rewriting an independent claude.md position resets the existing `## Rebuttal Addendum` to pending. Per Substantive Consultant File Rule: yes — material rewrites reset rebuttals. The umbrella's planning brief should explicitly call this out so each sibling's downstream phase doesn't skip a fresh rebuttal round.
- **Fork E: Sibling-by-sibling commit shape.** Per-sibling commit versus one commit per classification group versus one umbrella commit. Default lean: one commit per sibling so that bisection is mechanical if a sibling refresh introduces a regression in that sibling's own consult workflow. Locked at synthesis.

## Detailed Checklist

### Per-sibling refresh (kept siblings: 11 total)

For each of `P-draft-decouple-verify-issues`, `P-draft-canonical-business-sections`, `P-draft-canonical-geo-source`, `P-draft-design-system-motion`, `P-draft-handoff-constraint-propagation`, `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`, `P-draft-orchestrator-resume-contract`, `P-draft-parallel-execution-mandate`, `P-draft-section-markdown-piping`, `P-draft-section-shape-alignment`:

- [ ] Read `issues/<slug>/planning/plan.md` to learn the sibling's existing scope, blueprint targets, and intended runtime owner.
- [ ] Read `issues/<slug>/planning/claude.md` to learn Claude's existing independent position.
- [ ] Identify the owning blueprint path under `.claude/workspaces/*/blueprints/`.
- [ ] Identify the target phase name(s) inside that blueprint's frontmatter `phases:` list.
- [ ] Determine the appropriate `enforced_by` value for the sibling's runtime owner (one of six enum values).
- [ ] Determine the appropriate `blocks_at_kind` value via the `CROSS_CHECK_MATRIX` constraint (centralized in `.claude/workflow/scripts/contracts-verify.ts`).
- [ ] Determine the canonical evidence path: from `CANONICAL_EVIDENCE` for `handoff-schema` / `deterministic-deliverable-verification`; from the `CROSS_CHECK_MATRIX` predicate for the other four.
- [ ] Compose the advisory-row text for the sibling: `owner created by issue <slug>` plus a one-sentence promotion criterion.
- [ ] Rewrite the sibling's `planning/plan.md` sections that carry framework-contract claims, integrating the above per the `## Plan Editing Rule`.
- [ ] Rewrite the sibling's `planning/claude.md` independent position to reflect the refreshed plan; preserve `## Rebuttal Addendum` (mark stale if present), preserve `## Addendum Log`, append one dated refresh entry to the log.
- [ ] If the sibling's `implementation/plan.md` carries substantive content beyond the scaffold, refresh it similarly.
- [ ] Append one dated entry to the sibling's `planning/plan.md` `## Addendum Log` recording the refresh.
- [ ] Commit per-sibling (one commit per sibling) so refresh regressions are bisectable.

### Defer-note pass (deferred siblings: 3 total)

For each of `P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`:

- [ ] Read `issues/<slug>/planning/plan.md`.
- [ ] Append one paragraph to the existing `## Addendum Log` (no new heading) recording: deferred per Planning Fork 5; review after umbrella merge clarifies verifier-owner surface; classification source is the now-removed `D-merge-phase-contract-coverage` sibling-retirement matrix preserved in `issues/P-draft-refresh-sibling-plans/planning/plan.md` `## Scope`.

### Cross-cutting verification

- [ ] After all sibling refreshes complete, grep each refreshed sibling's `planning/plan.md` for the phrase `## Phase Contracts` to confirm at least one mention.
- [ ] Confirm no sibling root prefix advanced (every sibling still starts with `P-draft-` or `I-draft-`).
- [ ] Confirm no sibling's `codex.md` was modified.
- [ ] Confirm no framework code or blueprint files outside `issues/` were modified by this umbrella.
- [ ] Confirm the umbrella issue's own root stays at `P-draft-refresh-sibling-plans` until both planning consultant files contain substantive independent positions plus substantive rebuttal addendums (per Substantive Consultant File Rule).

## Acceptance Criteria

- All 11 kept siblings have refreshed `planning/plan.md` and `planning/claude.md` that name the merged Phase Contracts surface.
- All 3 deferred siblings have a defer-note paragraph appended to their `planning/plan.md` `## Addendum Log`.
- No framework code, blueprints, hooks, skills, or docs outside `issues/` were modified.
- No sibling root prefix advanced.
- No sibling `codex.md` was modified.
- Each refreshed sibling's `planning/claude.md` `## Addendum Log` carries a dated entry recording the refresh and noting whether `## Rebuttal Addendum` reset is required.
- The umbrella's own planning brief (this file) and Claude independent position both reach substantive completion before the umbrella root advances past `P-draft`.

## Done Means

- The 11 kept-sibling refresh commits + 3 defer-note commits are merged into `main`.
- A subsequent `tamdoma-consult-issue` invocation against any kept sibling reads a `planning/plan.md` that already names the sibling's Phase Contracts row, canonical evidence path, and meta-skill gate.
- A subsequent `tamdoma-consult-issue` invocation against any deferred sibling sees the defer note and stops before re-litigating absorption.
- No framework runtime artifact was touched by this umbrella; `bun run contracts:verify` and `bun run framework:verify` exit codes on `main` are identical before and after this umbrella merges.

## Addendum Log

- 2026-05-22: Issue created in main checkout per operator instruction. Seeded from the now-merged `D-merge-phase-contract-coverage` implementation plan + its sibling-retirement matrix (folder removed on main by commit `97d0840a`; matrix content preserved here in `## Scope`). Planning grill gate not invoked (no grill signal in operator's invocation message). Claude's initial independent planning position written to `planning/claude.md` in the same pass per Create Flow step 9.

## Framework Anchors

### Skills
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`

### Documentation
- `.claude/docs/reference-index.md`
- `.claude/docs/concepts.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`

### Principles
- None consulted during this planning grounding pass.

### Root Artifacts
- `issues/P-draft-phase-contract-coverage.md` (seed file kept on main).
- All 14 sibling `issues/P-draft-*/` folders enumerated in `## Scope`.

## Doc/Code Tensions

None observed during the planning grounding pass. The merged Phase Contracts surface, the docs trio, and the meta-skill upkeep gates are mutually consistent on `main` after commit `97d0840a`. The only tension this umbrella resolves is between the sibling planning briefs (authored pre-merge) and the merged framework reality — that tension is the umbrella's reason for existing, not a doc/code divergence to flag for repair.
