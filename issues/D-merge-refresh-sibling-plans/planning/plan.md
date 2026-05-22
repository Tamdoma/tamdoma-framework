# Planning Brief - Refresh Sibling Plans

## User Intent Snapshot

**Requested change.** Now that `phase-contract-coverage` has merged to `main` (commits `5ccf8722` + merge `64ddff37` + cleanup `97d0840a`) and the framework now carries a `## Phase Contracts` authoring discipline, a runtime `contracts:verify` enforcement lane, `meta-create-blueprint` / `meta-update-skill-subroutines` upkeep gates, and a sibling-retirement matrix that pre-classified every existing draft sibling, refresh every sibling `P-draft-*` / `I-draft-*` issue folder's `planning/plan.md` and independent `planning/claude.md` (plus the corresponding `implementation/` artifacts when present) so the planning brief and the independent Claude position both reflect the merged framework reality instead of the pre-merge framework state they were authored against.

**Outcome sought.** Every kept sibling carries a planning brief and a Claude independent position that explicitly names: (1) which `## Phase Contracts` sub-table row the sibling's runtime owner must land (blocking / advisory / no-blocking), (2) the canonical evidence path the row must point at (per `CANONICAL_EVIDENCE` and `CROSS_CHECK_MATRIX`), (3) the `CoverageFinding.kind`(s) that would fire from `contracts:verify` if the row is missing or malformed, (4) the meta-skill upkeep gate the sibling must satisfy (`meta-create-blueprint` if it adds a blueprint; `meta-update-skill-subroutines` if it hard-pins a subroutine), and (5) the promotion criterion that flips the row from advisory to blocking when the runtime owner lands. Every deferred sibling carries a plan note recording why it is deferred until after this umbrella's merge clarifies the verifier-owner surface.

**Why this matters now.** The merged Phase Contracts discipline is enforcing — once any of the kept siblings lands its runtime owner without authoring its Phase Contracts row, `contracts:verify` will either pass silently (leaving the new owner unclassified) or fail with an unhelpful generic `unclassified-phase` finding. The sibling planning briefs need to encode the new reality so that whoever resumes a sibling next does not re-author against the pre-merge framework. Without this refresh, every sibling carries planning prose that contradicts the merged framework's authoring discipline and risks reintroducing the orphan-promise pattern Phase Contracts was created to prevent.

**Constraints and exclusions.**
- Do not advance any sibling root past `P-draft` / `I-draft` as part of this umbrella; the refresh is plan/claude content only, not phase-state promotion.
- Do not absorb any kept-with-promotion-criteria sibling into this umbrella (the seed-report constraint at `issues/P-draft-phase-contract-coverage.md` that excluded absorption still applies).
- Do not modify any sibling's `codex.md` — Codex must rewrite its own independent position in its own consult pass.
- Do not modify framework code, blueprints, the verifier, or the meta-skills as part of this umbrella; refresh is documentation-only inside `issues/`.
- Do not delete any sibling folder, including the three `defer` rows.
- Do not introduce a new `## Phase Contracts Refresh` section or any other new top-level heading inside sibling planning briefs; integrate refresh content into existing sections per the `## Plan Editing Rule`.
- Honor the `P-draft-decouple-verify-issues` merge-ordering precondition: that sibling's merge clears the pre-existing `test:satellite-network-blueprint` ENOENT, which must happen before any sibling that depends on a clean `framework:verify` can land.

**Decision trigger.** Planning synthesis is locked once both consultant positions name (a) the canonical refresh shape that every kept-with-promotion-criteria sibling's plan.md must adopt, (b) the canonical refresh shape for the single `keep-and-unblock` sibling (`P-draft-decouple-verify-issues`), and (c) the canonical defer-note shape for the three `defer` siblings, with each shape tied to the merged Phase Contracts surface by file path. Both positions plus both owned rebuttal addendums plus a second-round rebuttal exchange are now on disk; the synthesis below resolves every fork against the host-codebase reality and is awaiting operator approval before advancing to `I-draft`.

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
   - The subset of `CoverageFinding.kind` values that fire if the row is missing or malformed (typically a subset of `unclassified-phase` / `overclassified-phase` / `enforced-by-mismatch` / `evidence-not-on-disk` / `evidence-predicate-fail` / `non-canonical-canonical-evidence`, plus `sibling-advisory-missing-issue-slug` and `sibling-advisory-missing-promotion-criterion` for advisory rows).
   - The advisory-row literals required by the verifier for sibling-owned advisory rows: `reason_blocking_not_owned: "owner created by issue <slug>. Promotion criterion: <one-sentence criterion>"`.
   - The meta-skill upkeep gate (`meta-create-blueprint` when adding a blueprint; `meta-update-skill-subroutines` when hard-pinning a subroutine that touches a phase).

2. Refreshed `planning/claude.md` for each of the 11 kept siblings, restating Claude's independent planning position against the merged Phase Contracts surface. Existing `## Rebuttal Addendum` and `## Addendum Log` sections preserved; the independent position is materially rewritten, which per the Substantive Consultant File Rule resets Claude's `## Rebuttal Addendum` to pending in every sibling where it previously carried substantive content.

3. Refreshed `implementation/plan.md` and `implementation/claude.md` for any kept sibling that already has substantive implementation phase content. Detection rule (locked at synthesis): refresh implementation artifacts only when they contain non-placeholder implementation scope, deliverables, findings, checklist items, or acceptance criteria that would mislead the next implementation consultant if left in pre-merge Phase Contracts language. Inherited intent boilerplate from the create-flow seed alone is not substantive.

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
- The verifier validates table shape, evidence paths, allowed enum pairings, artifact existence, advisory issue-slug text, and promotion-criterion text. It does **not** correlate advisory rows with newly-created owner files and does **not** detect that an owner has landed. Promotion of an advisory row to a blocking row is an issue-contract obligation on the sibling's implementer, not an automatic verifier behavior. Sibling refresh prose must state the trigger as a row-shape contract, not an owner-detection trigger.
- For sibling-owned advisory rows, the verifier scans `reason_blocking_not_owned` for two literal substrings: `owner created by issue <slug>` (enforced by `sibling-advisory-missing-issue-slug`) and `Promotion criterion:` (enforced by `sibling-advisory-missing-promotion-criterion`). Both literals are non-negotiable; drift on either fires a real `contracts:verify` finding.
- The `CANONICAL_EVIDENCE` map enforces canonical evidence paths for centrally-owned enforcers: any sibling whose runtime owner enforces via `handoff-schema` must point at `.claude/hooks/validation/validate-handoff-schema.ts`; any sibling enforcing via `deterministic-deliverable-verification` must point at `.claude/workflow/orchestrator/verification.md`. Naming a non-canonical path raises `non-canonical-canonical-evidence`.
- The `skill-gate-script` evidence predicate accepts both `.claude/skills/<skill>/(scripts|test)/` and `.claude/workspaces/<workspace>/<package>/scripts/`. Siblings with workspace-runtime owners (e.g., satellite-network's `scripts/orchestrator-wrapper.ts`) must point at the workspace path; siblings with skill-local owners must point at the skill-local path.
- The `meta-create-blueprint` gate now requires every new blueprint to emit `## Phase Contracts`, classify every phase, include downstream parallel-barrier rows where needed, and run `bun run contracts:verify` before success. Any sibling that adds a new blueprint must thread its runtime owner through this gate.
- The `meta-update-skill-subroutines` gate now halts with `PHASE_CONTRACT_UPDATE_REQUIRED` or `CONTRACTS_VERIFY_FAILED` when hard-pinned or phase-impacting subroutine updates do not refresh the affected blueprint's Phase Contracts rows.
- `P-draft-decouple-verify-issues` is the only `keep-and-unblock` sibling: its runtime owner is already named (the `contracts-verify.ts` lane plus the `test-satellite-network-blueprint.ts` cleanup of the `issues/satellite-network/06-integration/` read). Its plan must be refreshed to state that its merge clears the pre-existing `test:satellite-network-blueprint` ENOENT for the framework as a whole.
- The 10 `keep-with-promotion-criteria` siblings all need to be authored with an advisory row first (because the runtime owner doesn't exist yet), carrying both required literals plus a one-sentence promotion criterion, then promoted to a blocking row when each runtime owner lands.
- The 3 `defer` siblings (`P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`) do not yet need a Phase Contracts row because they target either the verifier itself (meta-verification-coverage) or content classes whose owner surface is unclear. Their plans only need a defer-note paragraph.

## Judge Synthesis

Both consultants converged on the umbrella's spine: documentation-only refresh inside `issues/`, three classification-shaped templates, no new top-level headings inside sibling plans, preserved sibling root prefixes, no `codex.md` touches, and the preserved sibling-retirement matrix as classification authority. Three Codex tightenings landed cleanly during the rebuttal exchange (substantive-content detector for the implementation refresh; dual-literal `reason_blocking_not_owned` shape; corrected verifier-trigger phrasing) and are folded into `## Findings` and `## Deliverables` above. The remaining forks resolve as follows.

**Fork A — Refresh scope per sibling.** Section-targeted refresh per the `## Plan Editing Rule` (intent / scope / findings / decision framing / acceptance criteria / done means / addendum log), not full plan rewrite. Both consultants agreed. Inline-replacement of contradicting prose; append-around only where no existing section carries the contract claim.

**Fork B — Template authority (the cleanest remaining disagreement).** Hybrid model:
- **Required-literal layer (verifier-enforced):** the exact substrings the verifier scans for — `owner created by issue {slug}`, `Promotion criterion: {sentence}`, the canonical evidence path matching `enforced_by` per `CANONICAL_EVIDENCE` or the relevant predicate — are non-negotiable. Drift on any required literal is a regression.
- **Recommended-prose layer (template-as-default, overridable):** the full template paragraphs sit in `implementation/plan.md` `## Deliverables` as the default integration prose. They are explicitly overridable when the sibling's existing section already contains the required literals plus their surrounding context; in that case the implementer integrates the missing literals into existing prose rather than appending the template as a duplicate block. This satisfies the Plan Editing Rule's integration mandate without leaving wording free enough to drift.
- **Drift detection (mechanical):** a grep over each refreshed sibling for the required-literal set is the per-sibling regression check, replacing the "verbatim template = no drift" assumption with "required literals present = no drift."

This synthesis preserves Claude's anti-drift concern by binding it to verifier-enforced literals rather than to paragraph identity, and preserves Codex's anti-duplication concern by allowing existing prose to absorb the literals.

**Fork C — Implementation phase coverage.** Refresh implementation artifacts only when they contain non-placeholder implementation scope, deliverables, findings, checklist items, or acceptance criteria that would mislead the next implementation consultant if left in pre-merge Phase Contracts language. Inherited intent boilerplate from the create-flow seed alone is not substantive. (Codex's wording, adopted verbatim.)

**Fork D — Reset-rebuttal interaction.** Reset Claude's `## Rebuttal Addendum` in every sibling whose independent Claude position is materially rewritten (per the Substantive Consultant File Rule). For the Codex-side asymmetry: the implementation pass inspects each sibling's `planning/codex.md` and only adds a neutral addendum-log note ("Codex-owned rebuttal refresh pending in a future Codex pass") when that sibling's `codex.md` carries a substantive Codex rebuttal already on disk. Boilerplate is not added to siblings without a substantive Codex rebuttal. This avoids the umbrella making blanket state claims about a file it does not modify.

**Fork E — Commit shape.** Per-sibling commits for the 11 kept-sibling refreshes (each commit `refresh-sibling-plans: <slug>` plus a one-line section summary); one grouped commit for the 3 defer-note refreshes (`refresh-sibling-plans: defer-notes`) because the defer-note text is intentionally identical across the three siblings except for path and date. This preserves bisection where slot mistakes can hide and avoids ceremony where the edit is mechanically uniform.

**Verification gate.** Two-layer:
- **Primary, per-commit:** diff-scope verification — final diff under `issues/` only; no sibling `codex.md` changes; no root prefix changes on any sibling; grep proves the required literals are present per refreshed sibling.
- **Secondary, single end-of-umbrella:** exit-code parity (not stdout/stderr byte identity) of `bun run hooks:typecheck`, `bun run contracts:verify`, `bun .claude/hooks/tests/test-contracts-verify.ts`, and `bun run framework:verify` before umbrella merge vs after. Exit codes must not change; transient stdout/stderr differences (timestamps, walltime, per-run path noise) are tolerated. (`framework:verify` will continue to fail on the pre-existing `test:satellite-network-blueprint` ENOENT unless `P-draft-decouple-verify-issues` merges first; the parity check accommodates the documented pre-existing failure.)

**Default slot values.** Per-sibling default `enforced_by` / `blocks_at_kind` / blueprint family guesses are dropped from the execution contract. The implementation brief encodes "populate from each sibling's planning brief plus the live owning blueprint plus the verifier matrix" as the only normative instruction. Starting-hypothesis notes may live in a clearly-labeled non-authoritative appendix inside `implementation/plan.md` but the implementer must re-derive every slot value against the live surface before committing.

## Decision

The umbrella refreshes the 14 sibling roots into alignment with the merged Phase Contracts surface using the hybrid template model (required-literal layer + recommended-prose template-as-default + grep drift check), section-targeted integration per the Plan Editing Rule, per-sibling commits for the 11 kept siblings and one grouped commit for the 3 defer notes, diff-scope verification per commit plus exit-code parity at end-of-umbrella, and a substantive-only implementation-phase detector. No fork requires a user call. Synthesis complete; awaiting operator approval before advancing to `I-draft`.

## Dependencies

- `P-draft-decouple-verify-issues` merge order: the kept-sibling refreshes do not block on this, but any sibling whose implementation pass depends on a clean `framework:verify` exit code must merge after `P-draft-decouple-verify-issues` lands the `test:satellite-network-blueprint` cleanup. Recorded in each affected sibling's refreshed plan.

## Detailed Checklist

### Per-sibling refresh (kept siblings: 11 total)

For each of `P-draft-decouple-verify-issues`, `P-draft-canonical-business-sections`, `P-draft-canonical-geo-source`, `P-draft-design-system-motion`, `P-draft-handoff-constraint-propagation`, `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`, `P-draft-orchestrator-resume-contract`, `P-draft-parallel-execution-mandate`, `P-draft-section-markdown-piping`, `P-draft-section-shape-alignment`:

- [ ] Read `issues/<slug>/planning/plan.md` to learn the sibling's existing scope, blueprint targets, and intended runtime owner.
- [ ] Read `issues/<slug>/planning/claude.md` to learn Claude's existing independent position.
- [ ] Read `issues/<slug>/planning/codex.md` (read-only inspection) to determine whether a substantive Codex `## Rebuttal Addendum` is already on disk.
- [ ] Identify the owning blueprint path under `.claude/workspaces/*/blueprints/`.
- [ ] Identify the target phase name(s) inside that blueprint's frontmatter `phases:` list.
- [ ] Determine the appropriate `enforced_by` value for the sibling's runtime owner against `CROSS_CHECK_MATRIX` (centralized in `.claude/workflow/scripts/contracts-verify.ts`); do not rely on guesses.
- [ ] Determine the appropriate `blocks_at_kind` value via the `CROSS_CHECK_MATRIX` enum pairing constraint.
- [ ] Determine the canonical evidence path: from `CANONICAL_EVIDENCE` for `handoff-schema` / `deterministic-deliverable-verification`; from the `CROSS_CHECK_MATRIX` predicate for the other four `enforced_by` values.
- [ ] Determine the subset of `CoverageFinding.kind` values that would fire if the row is missing or malformed, against the sibling's intended `enforced_by` + `blocks_at_kind` pairing.
- [ ] Compose the advisory-row literals for the sibling: `reason_blocking_not_owned: "owner created by issue <slug>. Promotion criterion: <one-sentence criterion>"`.
- [ ] Integrate the refresh content into the sibling's existing sections per the Plan Editing Rule, using the recommended-prose template as the default and inlining required literals into existing prose where the section already carries the contract claim. Do not add new top-level headings.
- [ ] Rewrite the sibling's `planning/claude.md` independent position to reflect the refreshed plan. If the existing `## Rebuttal Addendum` carries substantive content, replace it with `Pending independent ... position rebuttal — reset by Refresh Sibling Plans umbrella refresh pass.` Preserve `## Addendum Log`; append one dated refresh entry recording the reset.
- [ ] If the sibling's `planning/codex.md` carries a substantive Codex rebuttal, append a neutral one-line note to the sibling's `planning/plan.md` `## Addendum Log` recording that Codex-owned rebuttal refresh is pending in a future Codex pass. If `codex.md` does not carry a substantive rebuttal, do not add any Codex-side note.
- [ ] If the sibling's `implementation/plan.md` carries non-placeholder execution detail per the Fork C detector, refresh it similarly. Inherited intent boilerplate alone is not substantive.
- [ ] Append one dated entry to the sibling's `planning/plan.md` `## Addendum Log` recording the refresh and section list.
- [ ] Run the per-commit verification gate before committing: diff is under `issues/` only; no `codex.md` changed; no root prefix changed; grep proves the required literals (`owner created by issue <slug>`, `Promotion criterion:`, the canonical evidence path, the meta-skill gate name) are present in the refreshed sibling.
- [ ] Commit per-sibling with message `refresh-sibling-plans: <slug>` plus a one-line section summary.

### Defer-note pass (deferred siblings: 3 total, one grouped commit)

For each of `P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`:

- [ ] Read `issues/<slug>/planning/plan.md`.
- [ ] Append the canonical defer-note paragraph (verbatim except for date) to the existing `## Addendum Log` — no new heading: "Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent)."
- [ ] After all 3 defer-note appends, run the per-commit verification gate (diff scope, no `codex.md` changed, no root prefix changed, grep for the defer-note opening literal).
- [ ] Commit once as `refresh-sibling-plans: defer-notes`.

### End-of-umbrella verification

- [ ] Capture baseline output of `bun run hooks:typecheck`, `bun run contracts:verify`, `bun .claude/hooks/tests/test-contracts-verify.ts`, and `bun run framework:verify` from the umbrella branch parent commit.
- [ ] After all sibling commits land, re-run the four gates and assert exit-code parity against baseline. Tolerate transient stdout/stderr differences (timestamps, walltime, per-run path noise). Treat any exit-code change as a regression and bisect.
- [ ] Confirm no sibling root prefix advanced (every sibling still starts with `P-draft-` or `I-draft-`).
- [ ] Confirm no sibling's `codex.md` was modified across the umbrella.
- [ ] Confirm no framework code or blueprint files outside `issues/` were modified by this umbrella.
- [ ] Confirm the umbrella issue's own root state matches the workflow lifecycle (`P-synth` while awaiting approval; `I-draft` once approval triggers implementation drafting).

## Acceptance Criteria

- All 11 kept siblings have refreshed `planning/plan.md` and `planning/claude.md` that name the merged Phase Contracts surface, with the required literals (`owner created by issue <slug>`, `Promotion criterion:`, canonical evidence path, meta-skill gate) present and verifiable by grep.
- All 3 deferred siblings have the canonical defer-note paragraph appended to their `planning/plan.md` `## Addendum Log`.
- No framework code, blueprints, hooks, skills, or docs outside `issues/` were modified.
- No sibling root prefix advanced.
- No sibling `codex.md` was modified.
- Each refreshed sibling's `planning/claude.md` `## Addendum Log` carries a dated entry recording the refresh and the rebuttal-reset decision.
- Codex-side asymmetry notes appear only in siblings whose `planning/codex.md` already carries substantive rebuttal content.
- Per-sibling commits land for the 11 kept siblings; one grouped commit lands for the 3 defer notes.
- Exit-code parity of `hooks:typecheck`, `contracts:verify`, `test-contracts-verify.ts`, and `framework:verify` is preserved across the umbrella (modulo the documented pre-existing satellite-network ENOENT).
- The umbrella's own planning brief (this file) and Claude independent position both have substantive completion plus substantive rebuttal addendums (already satisfied as of synthesis).

## Done Means

- The 11 kept-sibling refresh commits + 1 grouped defer-note commit merged into `main`.
- A subsequent `tamdoma-consult-issue` invocation against any kept sibling reads a `planning/plan.md` that already names the sibling's Phase Contracts row, canonical evidence path, and meta-skill gate.
- A subsequent `tamdoma-consult-issue` invocation against any deferred sibling sees the defer note and stops before re-litigating absorption.
- No framework runtime artifact was touched by this umbrella; exit codes of the four runtime gates on `main` are identical before and after this umbrella merges (modulo the pre-existing ENOENT).

## Addendum Log

- 2026-05-22: Issue created in main checkout per operator instruction. Seeded from the now-merged `D-merge-phase-contract-coverage` implementation plan + its sibling-retirement matrix (folder removed on main by commit `97d0840a`; matrix content preserved here in `## Scope`). Planning grill gate not invoked (no grill signal in operator's invocation message). Claude's initial independent planning position written to `planning/claude.md` in the same pass per Create Flow step 9.
- 2026-05-22: Codex independent planning position written against `planning/plan.md` and the merged Phase Contracts surface; peer consultant file not read.
- 2026-05-22: Claude rebuttal addendum written against Codex's independent position. Three Codex tightenings accepted (substantive-content detector for the implementation refresh; dual-literal `reason_blocking_not_owned` shape; corrected verifier-trigger phrasing). Per-classification-group commit shape rejected on bisection grounds.
- 2026-05-22: Codex rebuttal addendum written against Claude's independent position. Argued for required-clause checklist over verbatim template paragraphs; argued against per-commit byte-identity verification; preferred grouped commits by classification.
- 2026-05-22: Second-round Claude rebuttal written per operator's explicit deeper-debate request. Two Codex pushbacks accepted cleanly (drop speculative default slot values from the execution contract; narrow rebuttal-reset logging to actually-performed Claude reset). Verification gate accepted in part (diff-scope per commit + exit-code parity end-of-umbrella, dropping per-commit stdout/stderr byte identity). Verbatim-template vs required-clause fork refined into a hybrid (required-literal layer + recommended-prose template-as-default + grep drift check). Per-sibling commits held.
- 2026-05-22: Second-round Codex rebuttal written. Restated required-clause preference; refined commit shape to per-sibling for 11 kept siblings + one grouped commit for 3 identical defer notes; added inspection-conditional rule for Codex-rebuttal asymmetry notes (only when sibling `codex.md` already carries substantive rebuttal).
- 2026-05-22: Planning synthesis pass. Both consultant positions plus both owned rebuttal addendums plus the second-round exchange evaluated. Three Codex tightenings folded into `## Findings` and `## Deliverables`. Five forks resolved: section-targeted refresh (both agreed); hybrid template model (synthesis path between locked paragraphs and required clauses); substantive-only implementation refresh detector (Codex wording adopted); inspection-conditional Codex-side asymmetry notes (Codex second-round wording adopted); per-sibling commits for 11 kept + one grouped commit for 3 defer notes (Codex second-round compromise adopted). Verification gate: diff-scope primary per-commit + exit-code parity end-of-umbrella. Default slot values dropped from execution contract. No fork requires a user call. Phase advancing to `P-synth-refresh-sibling-plans`; awaiting operator approval before `I-draft`.
- 2026-05-22: Operator approved the synthesized planning brief. Root advanced from `P-synth-refresh-sibling-plans` to `I-draft-refresh-sibling-plans`. Defer-note canonical text in `## Detailed Checklist` `### Defer-note pass` tightened to reference git history (`97d0840a`'s parent) rather than a slug-prefixed path, so the reference stays valid across future umbrella cleanup. Next durable step: write Claude's initial independent implementation position against the migrated `implementation/plan.md`.
- 2026-05-22: Implementation synthesis pass landed in `implementation/plan.md`. Both implementation consultant positions (Claude and Codex) plus both owned rebuttal addendums evaluated; convergence on the spine confirmed; one host-codebase-fit fork resolved (no temporary working files — slot inventory and baseline-exit-codes table live inline in the implementation brief per Tamdoma's canonical `plan.md` / `claude.md` / `codex.md` file model). Commit count finalized at 14: 1 pre-flight-baseline + 11 per-sibling + 1 grouped defer-note + 1 umbrella-summary. Root advanced from `I-draft-refresh-sibling-plans` to `I-synth-refresh-sibling-plans`.
- 2026-05-22: Operator approved the synthesized implementation brief. Root advanced from `I-synth-refresh-sibling-plans` to `I-ready-refresh-sibling-plans`. Next durable step: implementer invokes `tamdoma-implement-issue` against `issues/I-ready-refresh-sibling-plans/implementation/` to begin execution at the Pre-flight-Baseline commit (populate the 13-column slot inventory inline in the implementation brief, capture baseline exit codes of the four runtime gates from the umbrella branch's parent, and commit as `refresh-sibling-plans: pre-flight-baseline`).
- 2026-05-22: Umbrella implementation summary. Refreshed 11 kept siblings, appended defer notes to 3 deferred siblings, reset 11 Claude planning rebuttal addendums, added 0 Codex-asymmetry notes because no sibling `planning/codex.md` rebuttal addendum carried substantive pre-refresh content, and preserved exit-code parity against baseline: hooks:typecheck 0, contracts:verify 0, test-contracts-verify 0, framework:verify 1 with the same pre-existing `test:satellite-network-blueprint` ENOENT.
- 2026-05-22: Implementation completed with QA pass. Root advanced from `I-ready-refresh-sibling-plans` to `C-ready-refresh-sibling-plans`. Next durable step: run `tamdoma-check-issue` against `issues/C-ready-refresh-sibling-plans`.
- 2026-05-22: Codex check-issue review found no contract findings. Root advanced from `C-ready-refresh-sibling-plans` to `D-merge-refresh-sibling-plans`; review details and verification evidence are recorded in `implementation/plan.md` `## Review Addendum`.
- 2026-05-22: Second-opinion `tamdoma-check-issue` pass by Claude Opus 4.7 (1M context) against the same `refresh-sibling-plans:` range. Confirms Codex's findings: no file outside `issues/` modified, no sibling `codex.md` modified, no sibling root prefix advanced, all required literals present per slot row, defer notes present in all 3 deferred siblings, and runtime-gate exit codes re-verified live at the umbrella tip with identical parity to the recorded baseline. Observation only, not a finding: the working tree carries an unstaged CRLF normalization noise diff on `.claude/hooks/tests/context-loading-coverage.md` from prior session activity unrelated to this umbrella; recommend the operator drop it before the merge step. Next durable step: run `tamdoma-merge-issue` against `issues/D-merge-refresh-sibling-plans`.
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
