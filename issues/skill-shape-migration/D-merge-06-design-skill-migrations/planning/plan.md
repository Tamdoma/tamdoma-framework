# 06 Design Skill Migrations Planning

## User Intent Snapshot

**Requested change:** Migrate the design skills after the proof-case migration.
**Outcome sought:** Bring `design-create-components` and `design-create-mockup` into the agreed skill shape.
**Why this matters now:** These are large user-facing skills that should follow the same contract once proven, and `design-create-components` is the single largest remaining oversized non-proof-case skill in the framework.
**Constraints and exclusions:** Migrate only the two named design skills. Preserve every existing design output, validation gate, and library-loading behavior. Do not introduce framework-wide shared-doctrine abstractions in this issue.
**Decision trigger:** Approve design-skill migration after the proof case (`dev-build-astro`, issue 05) is validated.

## Scope

- Migrate `design-create-mockup` first, then `design-create-components`, with an evidence-based checkpoint between them.
- Bring both `SKILL.md` files to the proof-case shape (slim catalog + universal rules + dispatcher), at or below the 500-line `HARD_THRESHOLD`.
- Add concrete `phases/whole-skill-*` subroutines so omitted-target Direct Mode handoffs route correctly.
- Convert both manifests' singular `subroutine` surface to plural `subroutines` per the issue 01 contract.
- Preserve every named validation gate and HALT/BLOCKING reason code by relocating it verbatim to a named owner subroutine.
- Update the tracker `## Migration Status` rows for both skills in the same commit as the skill edits.

## Non-Goals

- Migrating any other skill in this issue (`test-audit-technical-seo`, `meta-create-skill`, `arch-design-landing-wireframe` belong to issues 07/08).
- Introducing a new framework-wide `_shared/design/aesthetic-doctrine.md` shared library. Skill-local relocation only; cross-skill consolidation is deferred to issue 08.
- Rewriting blueprint phase callers that reference these two skills with the singular `subroutine` field. Audit and report only; in-scope fixes are limited to references required for the migrated manifests to validate.
- Reducing or conditionalizing `design-create-mockup`'s four `default_load: true` libraries unless the context-loading owning issue has already made that safe.

## Deliverables

- Slim `.claude/skills/design-create-components/SKILL.md` matching the proof-case shape, on disk ≤ 500 lines.
- Slim `.claude/skills/design-create-mockup/SKILL.md` matching the proof-case shape, on disk ≤ 500 lines.
- `subroutines/phases/whole-skill-default.md` for `design-create-components` (single-mode whole-skill fallback).
- `subroutines/phases/whole-skill-homepage-variants.md` and `subroutines/phases/whole-skill-page-mockups.md` for `design-create-mockup` (two siblings, mode-discriminated by `chosen_variant_path` + `composition_maps_path` presence).
- Skill-local `libraries/` files holding relocated doctrine (`tailwind-rule.md`, `component-taxonomy.md`, `aesthetic-doctrine.md`, etc.) under each named skill.
- Updated `inputs:` manifests with plural `subroutines` everywhere; non-contract `subroutine_inputs:` block on `design-create-mockup` resolved per issue 03 schema.
- Per-skill obligation relocation table (`Current obligation | Keep in SKILL.md | Move to subroutine | Verification`) saved with the implementation plan.
- Pre-implementation scanner output capture used as the closed singular-residue inventory.
- Updated `issues/skill-shape-migration/README.md` `## Migration Status` rows: both design skills move to `migrated` with line-budget `-` in the same commit as the skill edits.

## Inputs Reviewed

- `issues/skill-shape-migration/README.md` (umbrella tracker, current `P-synth` row for issue 06).
- `.claude/workflow/skill-shape-contract.md` — anchors `#mode-independent-dispatch`, `#direct-mode-preservation`, `#omitted-target-local-planning`, `#plural-subroutines-field`, `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`.
- `.claude/skills/dev-build-astro/SKILL.md` (290 lines, proof-case reference shape).
- `.claude/skills/design-create-components/SKILL.md` (769 lines, pre-migration).
- `.claude/skills/design-create-mockup/SKILL.md` (667 lines, pre-migration).
- `.claude/skills/_shared/common-boilerplate.md` (`#dispatch-contract`, `#subroutine-execution-contract`).
- `.claude/hooks/scripts/scan-skill-shape.ts` (`HARD_THRESHOLD = 500`, residue check schema).
- `issues/skill-shape-migration/P-synth-06-design-skill-migrations/planning/claude.md`.
- `issues/skill-shape-migration/P-synth-06-design-skill-migrations/planning/codex.md`.

## Findings

1. **Both skills are pre-contract, not "almost there".** Both already carry `subroutines/` directories yet still embed the bulk of execution procedure, doctrine prose, and validation gates inside `SKILL.md`. Both still expose the legacy singular `subroutine` field in `inputs.optional` and in `variants:` `when:` clauses. `design-create-mockup` additionally carries a non-contract `subroutine_inputs:` block keyed off singular subroutine names.
2. **Direct Mode is currently broken for `design-create-components`.** The skill HALTs with `INVALID_HANDOFF: subroutine required` when no subroutine is supplied. Under the issue 01 contract, omitted/empty `handoff.subroutines` is the canonical Direct Mode path; the skill must local-plan or run a whole-skill/default path. Both design skills must add a whole-skill phase subroutine.
3. **`design-create-mockup` operates in two distinct modes.** Homepage variant exploration (`pages` + no chosen variant) and page mockups composition (`chosen_variant_path` + `composition_maps_path` present) have different inputs, different outputs, and different failure modes. A single branching whole-skill default would muddy the leaf-executor contract; two mode-specific siblings with mutually exclusive `use when` text is the more defensible answer. The exception clause: if live inventory proves an already-existing phase subroutine provides equivalent unambiguous mode selection after relocation, that route may be reused instead of a duplicate file.
4. **Library-loading preservation is a first-class risk.** `design-create-mockup` has four `default_load: true` libraries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`) plus `_schema_version` and `context_loading.mode: legacy_full` in its frontmatter. The migration must pin these verbatim. The four libraries are part of the skill's quality contract; silently demoting them is a quality regression.
5. **Validation gates must be relocated by name, not by category.** Pre-migration `SKILL.md` files contain BLOCKING gates (Tailwind Utility Gate, Content Shape Coverage Gate, IA Navigation Coverage Gate, Image Variants Independence Test, Paragraph Census, Photo Path Resolution containment check, Per-Variant Validation, Photo Treatment Deliverable, Industry Research checks). Each gate must move verbatim — including HALT reason codes — into a named owner subroutine. The slim `SKILL.md` retains only a `## Final Verification` paragraph naming the subroutines that run the gates.
6. **Orchestrator-flow prose is a category error in `SKILL.md`.** Both skills currently narrate orchestrator behavior ("Three-Phase Parallel Flow", "Spawn prep agent ... Read assignments ... Spawn build agents") inside `SKILL.md`. That belongs in blueprint phase frontmatter or a kit-level orchestration note, not in a leaf skill. Leaf-executor cleanup is in scope for this migration.
7. **Singular-residue inventory must come from the scanner, not hand-grep.** `bun run skills:scan --json` already enumerates `singular_residue` findings per file. Run the scanner once before implementation begins and treat that finding list as the closed inventory of what must be cleaned up. Anything found later is a finding against the planner.
8. **Tracker transitions must be atomic with skill edits.** The `## Migration Status` rows for both skills move from `oversized` (with line-budget) to `migrated` (with `-`). Splitting that across commits either leaves the scanner permissive (silent regression risk) or fails CI prematurely.

## Judge Synthesis

The two consultant positions converge on direction and differ on grain size. Both agree: the proof-case shape is the target, Direct Mode must keep working, output quality must not regress, the tracker must move in lockstep. The synthesizer's job is to land the brief at the **right grain size for each surface**:

- **Acceptance, risks, and gate inventory: Claude's grain size.** Named gates, named files, scanner-gated thresholds, explicit whole-skill/default artifacts, explicit singular-to-plural manifest cleanup. "Preserve output quality rules" is not execution-grade; "Tailwind Utility Gate moves verbatim to `build/component-construction.md` with HALT reason code preserved" is.
- **Sequencing and scope boundary: Codex's grain size.** Sequential migration (mockup first, then components), library-loading preservation as an explicit workstream, observational-only blueprint audit, deferred cross-skill doctrine consolidation, softened done condition ("no fresh planning decisions" not "no re-reading").
- **Mockup→components checkpoint: Codex's evidence-based formulation, refined.** "Sequential" without enumerated checkpoint conditions is exactly the soft framing that lets a discretionary pause turn into an open-ended review. The checkpoint must be a tight pass/fail on mechanical conditions. Codex's deeper round phrased it precisely; the synthesis adopts it verbatim with one append (both modes exercised on paper).
- **Gate ownership: middle ground.** Pure default-naming (Claude) constrains the implementer; pure invariant-only (Codex's deeper round) defers planning into implementation. The synthesis names a default owner per gate and allows the implementer to override the default *only* when the override is recorded in the relocation table's Verification column with a one-line rationale.
- **Three principles neither round had pinned down**: (a) verbatim relocation of procedure, gate wording, and HALT reason codes — paraphrase is the silent-degradation channel; (b) scanner-driven residue inventory from the captured pre-implementation `bun run skills:scan --json` output; (c) the mockup checkpoint must exercise both modes on paper, not just the homepage path.

No real fork remains. The synthesis writes `## Decision` directly without user escalation.

## Decision

Proceed with the two named design skill migrations sequentially: `design-create-mockup` first, then `design-create-components`. The migrations follow the proof-case (`dev-build-astro`) shape verbatim and treat the migration as user-facing workflow preservation, not line-count cleanup.

**Migration shape (both skills):** Each post-migration `SKILL.md` contains only frontmatter, one-line purpose, startup contract paragraph, `## Subroutines` catalog with all required columns (id, purpose, use when, multi-fit, key inputs, key outputs), `## Dispatch and Local Planning` referencing `_shared/common-boilerplate.md` anchors, `## Universal Rules` table, `## Prohibited Operations` table, `## Final Verification` paragraph, `## Sources`. No execution prose. No per-step procedure. No validation checklist body. No orchestrator-flow narration.

**Direct Mode preservation:**
- `design-create-components`: one `subroutines/phases/whole-skill-default.md` capturing the original Step 0 → Step 9 procedure verbatim as a single inline procedure. Catalog row `multi-fit: yes`, `use when: full design component library extraction or omitted-target whole-skill default path`.
- `design-create-mockup`: two siblings — `subroutines/phases/whole-skill-homepage-variants.md` (current Step 0 → Step 8 homepage flow) and `subroutines/phases/whole-skill-page-mockups.md` (current Page Mockups Mode prep → build → finalize as inline single-agent procedure). Both advertised, with mutually exclusive `use when` text keyed on `chosen_variant_path` + `composition_maps_path` presence. Exception: if live inventory proves an already-existing phase subroutine provides equivalent unambiguous mode selection after relocation, that route may be reused.
- Neither `SKILL.md` HALTs with `INVALID_HANDOFF: subroutine required` when `handoff.subroutines` is omitted. The HALT path is reserved for `NEEDS_CLARIFICATION` when the objective is genuinely unparseable.

**Doctrine relocation:** Skill-local only. Each skill gets its own `libraries/` files for relocated doctrine. No new framework-wide `_shared/design/` abstraction in this issue. An already-existing shared design library may be reused if already present and in scope. Cross-skill consolidation is deferred to issue 08.

**Manifest cleanup:** Replace singular `subroutine` with plural `subroutines` (array) in `inputs.optional`, in every `variants:` `when:` clause, and in the `subroutine_inputs:` block on `design-create-mockup` (resolve per issue 03 schema — fold into `variants:` clauses or document inputs in subroutine bodies). Confirm the issue 03 manifest validator accepts the rewritten shape.

**Validation gate relocation:** Verbatim. Procedure text, gate wording, HALT reason codes, and contract phrasing move literally — only `SKILL.md` framing is rewritten. Default owner assignments below; overrides allowed only with a recorded one-line rationale in the relocation table's Verification column.

**Mockup→components checkpoint conditions (all must hold before component migration starts):**
- `bun run skills:scan --json` reports `design-create-mockup` with `size: ok` and `exempt_via: null`.
- The same scan reports zero `singular_residue` findings against any file inside `.claude/skills/design-create-mockup/`.
- Both whole-skill phase subroutines exist on disk and appear in the `## Subroutines` catalog with non-empty `use when` text mutually exclusive on `chosen_variant_path` + `composition_maps_path` presence.
- The four `default_load: true` libraries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`) survive verbatim in the migrated frontmatter. `_schema_version` and `context_loading.mode: legacy_full` survive unchanged unless an unrelated context-loading issue has already retired them.
- Migrated `SKILL.md` line count recorded and ≤ 500.
- Direct-mode dry-run handoff with `chosen_variant_path` + `composition_maps_path` present routes to `phases/whole-skill-page-mockups`; handoff with both absent routes to `phases/whole-skill-homepage-variants`. Walk on paper, no live skill spawn required.

## Dependencies

- **Blocked by:** Issue 05 (`dev-build-astro` proof case) merged. Confirmed `D-merge` in the tracker.
- **Blocks:** Issue 08 (remaining cleanup) — design-skill consolidation candidates depend on issue 06 finishing.
- **Coordinates with:** Issue 03 (runtime validation owns plural `subroutines` schema). Migrated manifests must validate against the issue 03 schema. Out-of-scope blueprint callers using singular `subroutine:` against either design skill are recorded as findings against the blueprint's owning issue, not fixed here.

## Detailed Checklist

### Workstream 0 — Pre-implementation inventory (run once, before any skill edits)

- [ ] Run `bun run skills:scan --json` against the current state. Capture the per-skill `singular_residue` finding list for both `design-create-components` and `design-create-mockup`. Save the captured output as the **closed inventory** of singular-residue cleanup. Anything discovered later is a finding against the planner, not a free-fire scope expansion.
- [ ] For each skill, build the four-column obligation relocation table: `Current obligation | Keep in SKILL.md | Move to subroutine | Verification`. The Verification column names how the obligation is re-tested after relocation. Save the table as part of the implementation plan.
- [ ] Open both `design-create-components/SKILL.md` (769) and `design-create-mockup/SKILL.md` (667). For each `## Heading` and `### Step N`, assign one of: `keep in SKILL.md`, `move to subroutines/<partition>/<name>.md`, `move to libraries/<name>.md`, `move to kit/<name>.md`.
- [ ] Enumerate every existing subroutine file under each skill's `subroutines/` tree. Confirm the list matches the catalog row plan.
- [ ] Grep both `SKILL.md` files for `HALT:`, `BLOCKING`, `Gate`, `Census`, `Independence Test`. List every safety check by name and pre-assign a default owner subroutine using the assignments below.
- [ ] Confirm issue 05 (`dev-build-astro`) is merged or sufficiently validated as proof of pattern.

### Workstream 1 — `design-create-mockup` migration (FIRST)

- [ ] Rewrite `SKILL.md` to the proof-case shape: slim frontmatter, one-line purpose, startup contract, `## Subroutines` catalog with all required columns, `## Dispatch and Local Planning` referencing `_shared/common-boilerplate.md` anchors, `## Universal Rules` table, `## Prohibited Operations` table, `## Final Verification` paragraph, `## Sources`.
- [ ] Pin the `libraries:` block verbatim — all four `default_load: true` libraries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`) survive without demotion. Confirm `_schema_version` and `context_loading.mode: legacy_full` survive unchanged.
- [ ] Update the `inputs:` manifest. Replace singular `subroutine` with plural `subroutines` in `inputs.optional` and in every `variants:` `when:` clause. Resolve the non-contract `subroutine_inputs:` block per the issue 03 schema (fold into `variants:` `when:` clauses or relocate the per-subroutine required inputs to subroutine bodies). Confirm the issue 03 manifest validator accepts the rewritten shape.
- [ ] Add `subroutines/phases/whole-skill-homepage-variants.md` capturing the current Step 0 → Step 8 homepage flow as a single inline procedure. Verbatim relocation of procedure text, gate wording, and HALT reason codes. Catalog row: `multi-fit: yes`, `use when: homepage variant exploration when chosen_variant_path and composition_maps_path are both absent`.
- [ ] Add `subroutines/phases/whole-skill-page-mockups.md` capturing the current Page Mockups Mode prep → build → finalize as inline single-agent procedure. Verbatim relocation. Catalog row: `multi-fit: yes`, `use when: page mockups composition when chosen_variant_path and composition_maps_path are both present`.
- [ ] Exception only: if the live inventory proves an already-existing phase subroutine provides equivalent unambiguous mode selection after relocation, reuse that route instead of creating a duplicate file. Record the reuse decision in the relocation table.
- [ ] Move "Three-Phase Parallel Flow" orchestrator-flow prose out of `SKILL.md`. Either to `kit/orchestration.md` or to the relevant blueprint phase frontmatter. `SKILL.md` does not narrate orchestrator behavior.
- [ ] Move the "Page Mockups Mode" mode-discrimination table out of `SKILL.md` into a kit document or into the two whole-skill subroutine bodies.
- [ ] Move "Design Thinking" and "Frontend Aesthetics Guidelines" prose to skill-local `libraries/aesthetic-doctrine.md`. No framework-wide consolidation in this issue.
- [ ] Move "HTML Format" template to skill-local `libraries/variant-html-template.md` or `kit/pattern-mockup-template.html` if not already there.
- [ ] Push every Validation Checklist gate verbatim into its default owner (override allowed only with recorded one-line rationale):
  - Per-Variant Validation → `build/variant-builder.md` plus `finalize/variant-assembler.md`.
  - Photo Path Resolution containment check → `build/variant-builder.md`.
  - Photo Treatment Deliverable → `finalize/variant-assembler.md`.
  - Industry Research checks → `prep/variant-planner.md` plus `research/industry-trends.md`.
- [ ] Update each `subroutines/**/*.md` body to reference plural `handoff.subroutines` semantics where applicable. Confirm none inspect `handoff.subroutines` to switch behavior, and none spawn `Task`/`Agent` against another skill (leaf-executor rule).
- [ ] Verify on-disk `SKILL.md` line count ≤ 500. Record the post-migration count in the implementation log.
- [ ] Confirm `## Subroutines` catalog includes both whole-skill phase rows with `multi-fit: yes`.

### Workstream 2 — Mockup→components checkpoint (gate before Workstream 3 starts)

All conditions below must hold. The checkpoint is mechanical pass/fail, not a discretionary review:

- [ ] `bun run skills:scan --json` reports `design-create-mockup` with `size: ok` and `exempt_via: null`.
- [ ] The same scan reports zero `singular_residue` findings against any file inside `.claude/skills/design-create-mockup/`.
- [ ] Both whole-skill phase subroutines (or the validated reuse equivalent) exist on disk and appear in the catalog with non-empty `use when` text mutually exclusive on `chosen_variant_path` + `composition_maps_path` presence.
- [ ] All four `default_load: true` libraries survive verbatim in the migrated frontmatter; `_schema_version` and `context_loading.mode` unchanged.
- [ ] Migrated `SKILL.md` line count recorded and ≤ 500.
- [ ] Paper handoff #1: `chosen_variant_path` + `composition_maps_path` present, `handoff.subroutines` omitted → routes to `phases/whole-skill-page-mockups`.
- [ ] Paper handoff #2: both paths absent, `handoff.subroutines` omitted → routes to `phases/whole-skill-homepage-variants`.

### Workstream 3 — `design-create-components` migration (SECOND, after checkpoint passes)

- [ ] Rewrite `SKILL.md` to the proof-case shape (same structure as Workstream 1).
- [ ] Update the `inputs:` manifest. Replace the singular `subroutine` optional input with plural `subroutines` (type: array, description aligned with the proof case). Rewrite every `variants:` `when:` clause from `subroutine: "<id>"` to `subroutines: ["<id>"]`. Confirm the issue 03 manifest validator accepts the rewritten shape.
- [ ] Add `subroutines/phases/whole-skill-default.md` capturing the original Step 0 → Step 9 procedure verbatim (handoff load, business data discovery, photo inventory load, input validation, variant read, token read, content-driven section inventory, IA navigation cross-reference, gap analysis, image-eligibility classification, component-library construction, component-map generation, content specimen, validation gates, log write).
- [ ] Move the "Component Taxonomy (Framework Standard)" 10-category table and category assignment rules to skill-local `libraries/component-taxonomy.md`. Reference from `SKILL.md` Universal Rules.
- [ ] Move the "Tailwind-Only Rule" prose to skill-local `libraries/tailwind-rule.md`. Reference from `SKILL.md` Universal Rules.
- [ ] Move the "Naming Convention" table and the design-vs-Astro terminology block to skill-local `libraries/naming-convention.md` or `kit/contracts.md`.
- [ ] Move "Design Thinking" and "Frontend Aesthetics Guidelines" prose to skill-local `libraries/aesthetic-doctrine.md`. No framework-wide consolidation in this issue.
- [ ] Push every Validation Checklist gate verbatim into its default owner (override allowed only with recorded one-line rationale):
  - Tailwind Utility Gate → `build/component-construction.md`.
  - Content Shape Coverage Gate → `build/component-construction.md` or `analysis/gap-analysis.md`.
  - IA Navigation Coverage Gate → `analysis/gap-analysis.md`.
  - Image Variants Independence Test → `build/component-construction.md`.
  - Paragraph Census → `validation/visual-validation.md`.
  - Photo Integration checks → `validation/visual-validation.md`.
- [ ] Update each `subroutines/**/*.md` body that references singular `subroutine` semantics. Confirm none inspect `handoff.subroutines` to switch behavior (leaf-executor rule).
- [ ] Verify on-disk `SKILL.md` line count ≤ 500. Record the post-migration count.
- [ ] Ensure the `## Subroutines` catalog row for `phases/whole-skill-default` carries `multi-fit: yes` and `use when: full design component library extraction or omitted-target whole-skill default path`.

### Workstream 4 — Cross-skill verification and tracker reconciliation

- [ ] Run `bun run skills:scan --json` from repo root. Confirm both skills appear with `size: ok` and `exempt_via: null` (no longer exempt). Confirm zero `singular_residue` or `legacy_shape` shape findings against either skill.
- [ ] Run `bun run hooks:typecheck`. Confirm no regressions.
- [ ] Run `bun run framework:verify`. Confirm exit 0.
- [ ] Update `issues/skill-shape-migration/README.md` `## Migration Status`: both `design-create-components` and `design-create-mockup` rows move to status `migrated` with line-budget `-`. Land the tracker edit in the same commit as the skill edits.
- [ ] Update `## Subissue Status` row for issue 06: state-prefix advances along the workflow (`P-synth → I-draft → I-synth → I-ready → C-ready → D-merge`), with done-evidence text describing the migration outcome at each transition.
- [ ] Re-grep the framework for `subroutine:` (singular YAML key) referencing either design skill in any non-test surface. Confirm zero remaining hits inside either skill's tree.
- [ ] Audit blueprint and workflow doc references to either skill. Grep across `.claude/workflow/` and blueprint files for both skill names. **Observational only:** record findings of out-of-scope singular-`subroutine:` callers as dependency findings against the blueprint's owning issue. Fix only the references required for the migrated manifests to validate.

### Workstream 5 — Direct Mode preservation gates (final)

- [ ] Manually construct a Direct Mode handoff for each design skill with `handoff.subroutines` omitted and `handoff.objective` populated. Walk the local-planning branch on paper. Confirm the planner picks `phases/whole-skill-default.md` (components) or the right `phases/whole-skill-*` sibling (mockup) without ambiguity.
- [ ] Confirm `SKILL.md` records the chosen plan and rationale in the execution log even when the plan is empty (whole-skill path), per `#omitted-target-local-planning`.
- [ ] Confirm neither `SKILL.md` HALTs with `INVALID_HANDOFF: subroutine required` when `handoff.subroutines` is omitted. The HALT path is reserved for `NEEDS_CLARIFICATION` when the objective is genuinely unparseable.

## Acceptance Criteria

- Both `SKILL.md` files match the proof-case shape and are ≤ 500 lines on disk.
- Both files advertise a complete `## Subroutines` catalog with all required columns and `multi-fit` populated.
- Both files include at least one `phases/whole-skill-*` subroutine that satisfies omitted-target local planning. `design-create-mockup` has a routable answer for both modes (homepage variants and page mockups), with the both-modes paper-handoff routing exercised and recorded.
- Both manifest `inputs:` blocks use plural `subroutines` everywhere; no singular `subroutine` field, variant clause, or `subroutine_inputs:` residue remains.
- Every BLOCKING gate from the pre-migration `SKILL.md` files is relocated **verbatim** by name into a default owner subroutine (or a recorded override), with HALT reason codes preserved literally. No silent loss; no paraphrase.
- The four `default_load: true` libraries on `design-create-mockup` survive the migration verbatim.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` all pass.
- Scanner output reports both skills as `size: ok` and `exempt_via: null`, and reports zero `singular_residue` or `legacy_shape` findings against either skill's tree.
- The tracker `## Migration Status` and `## Subissue Status` rows for issue 06 are current in the same commit as the skill edits.
- The mockup→components checkpoint conditions all hold before the component migration starts.

## Done Means

Planning is complete when the implementation phase can carry out the relocation without making any **new planning decisions** after reading the legacy `SKILL.md` files. The relocation map, the gate inventory, the whole-skill/default decision, the manifest cleanup, the library-loading preservation, the mode discrimination, the checkpoint conditions, and the tracker transitions are all named in this brief. The implementer must read the legacy files as source material to extract procedure verbatim, but no fresh strategy choice is required during that read.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Design skill migrations must preserve Direct Mode by exposing advertised subroutine catalogs and encouraging best-fit local planning across one or multiple design subroutines.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Migrated design SKILL.md local-planning instructions reference the plural field name. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-27: Planning synthesis. Folded Claude's independent position, Codex's independent position, both rebuttal addendums, and Claude's counter-rebuttal into one coherent decision brief. Adopted Claude's grain size for acceptance/risks/gate inventory; adopted Codex's grain size for sequencing/scope/blueprint discipline; adopted Codex's evidence-based mockup→components checkpoint verbatim with both-modes-exercised condition appended; refined gate ownership into "named default + recorded override"; added three principles (verbatim relocation, scanner-driven residue inventory, both-modes-exercised checkpoint). No remaining user-decision fork — `## Decision` is final pending approval to advance to `I-draft`.
