# 06 Design Skill Migrations Implementation

## Inherited Intent Snapshot

**Requested change:** Execute the synthesized planning brief — migrate `design-create-mockup` then `design-create-components` to the proof-case skill shape.

**Execution outcome sought:** Both `SKILL.md` files match the proof-case shape and are ≤ 500 lines on disk; both manifests use the plural `subroutines` field per the issue 01 contract; both skills advertise whole-skill phase subroutines so omitted-target Direct Mode handoffs route correctly; every named validation gate, HALT reason code, and output-file contract is relocated verbatim into a named owner subroutine; the four `default_load: true` libraries on `design-create-mockup` survive verbatim.

**Why this implementation matters now:** Planning synthesis is approved. The implementation phase is the largest design-skill migration work in the framework — `design-create-components` (769 lines) is the single largest remaining oversized non-proof-case skill. Issue 08 is gated on this one finishing.

**Constraints and exclusions:** Migrate only the two named skills. No framework-wide `_shared/design/` abstraction. Observational-only audit of blueprint and workflow doc references — out-of-scope callers are recorded as findings, not fixed here. The four `default_load: true` libraries and `context_loading.mode: legacy_full` are preserved verbatim unless an unrelated context-loading owner has explicitly retired them.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. This is a **preservation migration with mechanical gates** — every relocated procedure, gate, HALT reason code, and output contract must exist in a better-shaped location after the migration. Verbatim relocation is the discipline; paraphrase is the silent-degradation channel. Reuse, reshape, or remove existing code only when the migration touches it.

**Execution trigger:** Planning synthesis approved by user; implementation synthesis complete; advance to `I-ready` when this brief is approved for execution.

## Implementation Scope

- `.claude/skills/design-create-mockup/` (SKILL.md, frontmatter, manifests, subroutines, libraries, kit).
- `.claude/skills/design-create-components/` (SKILL.md, frontmatter, manifests, subroutines, libraries, kit).
- `issues/skill-shape-migration/README.md` (`## Migration Status` and `## Subissue Status` rows).
- Implementation artifacts under `issues/skill-shape-migration/I-synth-06-design-skill-migrations/implementation/` (folder name advances with the issue prefix as work progresses).
- In-scope blueprint references that block migrated manifest validation (see Workstream 4).

## Non-Goals

- Migrating any other skill in this issue (`test-audit-technical-seo`, `meta-create-skill`, `arch-design-landing-wireframe` belong to issues 07/08).
- Introducing a new framework-wide `_shared/design/aesthetic-doctrine.md` shared library. Skill-local relocation only; cross-skill consolidation is deferred to issue 08.
- Rewriting blueprint phase callers that reference these two skills with the singular `subroutine:` field. Audit and report only; in-scope fixes are limited to references required for the migrated manifests to validate.
- Reducing or conditionalizing `design-create-mockup`'s four `default_load: true` libraries unless the context-loading owning issue has already made that safe.
- Upgrading subroutine body frontmatter for files this issue does not touch (deferred to issue 08 schema cleanup).
- Prescribing git topology (commit count, commit message conventions). Implementer git workflow is preference, not contract.
- Running `bun run framework:verify` after every intermediate procedure move (see Verification Cadence).

## Deliverables

### Skill-tree deliverables

- Slim `.claude/skills/design-create-mockup/SKILL.md` matching the proof-case shape, ≤ 500 lines on disk.
- Slim `.claude/skills/design-create-components/SKILL.md` matching the proof-case shape, ≤ 500 lines on disk.
- `subroutines/phases/whole-skill-homepage-variants.md` (mockup, mode 1).
- `subroutines/phases/whole-skill-page-mockups.md` (mockup, mode 2).
- `subroutines/phases/whole-skill-default.md` (components, single-mode whole-skill fallback).
- Skill-local `libraries/` files holding relocated doctrine under each named skill (`tailwind-rule.md`, `component-taxonomy.md`, `aesthetic-doctrine.md`, `naming-convention.md`, `variant-html-template.md`, etc., as the relocation tables determine).
- Updated `inputs:` manifests: plural `subroutines` everywhere; `subroutine_inputs:` block on `design-create-mockup` resolved by relocating each entry's contents into the corresponding subroutine body's Inputs section, then deleting the block from the manifest.
- Tracker `## Migration Status` rows: both design skills move from `oversized` to `migrated` with line-budget `-`.

### Implementation artifacts (the contract)

These artifacts are the durable execution contract. They live under the issue's `implementation/` folder regardless of git topology and survive through `C-ready` and `D-merge` per the umbrella close rule.

- `implementation/baseline-scanner.json` — `bun run skills:scan --json` output captured once at Workstream 0 start. The closed singular-residue inventory for both skills.
- `implementation/relocation-mockup.md` — four-column table: `Current obligation | Keep in SKILL.md | Move to subroutine/library/kit | Verification`. Verification column records the first distinctive sentence used as the `grep -F` literal anchor and the destination file's pass/fail for each row.
- `implementation/relocation-components.md` — same shape for components.
- `implementation/subroutine-disposition.md` — per-file decision: touched vs untouched, plus the schema decision (upgraded / preserved / deferred to issue 08) with one-line rationale per row.
- `implementation/mockup-checkpoint-evidence.md` — six-condition checkpoint artifact; precondition for Workstream 3.
- `implementation/blueprint-audit-findings.md` — observational audit of blueprint and workflow doc references; in-scope vs out-of-scope classification with the owning issue named per finding.
- `implementation/cross-skill-verification-evidence.md` — final verification artifact recording scanner output, typecheck result, framework:verify result, residue grep results, and Direct Mode paper-handoff routes for both skills. Precondition for advancing to `C-ready`.

## Inputs Reviewed

- `issues/skill-shape-migration/README.md` (umbrella tracker).
- `issues/skill-shape-migration/I-synth-06-design-skill-migrations/planning/plan.md` (synthesized planning brief).
- `.claude/workflow/skill-shape-contract.md` — anchors `#mode-independent-dispatch`, `#direct-mode-preservation`, `#omitted-target-local-planning`, `#plural-subroutines-field`, `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`.
- `.claude/skills/dev-build-astro/SKILL.md` (290 lines) — proof-case shape reference.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — proof-case subroutine body schema template.
- `.claude/skills/design-create-components/SKILL.md` (769 lines, pre-migration).
- `.claude/skills/design-create-mockup/SKILL.md` (667 lines, pre-migration).
- `.claude/skills/_shared/common-boilerplate.md` (`#dispatch-contract`, `#subroutine-execution-contract`).
- `.claude/hooks/scripts/scan-skill-shape.ts` (`HARD_THRESHOLD = 500`, residue check schema).
- `issues/skill-shape-migration/I-synth-06-design-skill-migrations/implementation/claude.md` (Claude's independent position + rebuttal addendum + counter-rebuttal).
- `issues/skill-shape-migration/I-synth-06-design-skill-migrations/implementation/codex.md` (Codex's independent position + rebuttal addendum).

## Findings

1. **Both consultant positions converged on artifact-driven evidence as the implementation contract.** The original implementation plan was a 10-step pre-synthesis stub. Both rounds agreed it must be rewritten to inherit the planning brief. The disagreement was about grain size — Claude prescribed git topology, edit order, and verification cadence; Codex pushed back that those are implementer preference and the contract should be artifacts plus final-state verification. The counter-rebuttal conceded five of six pushbacks. The synthesis lands at: artifacts under `implementation/` are the durable contract; git topology is implementer choice; final-state verification gates control progression.

2. **Verbatim relocation is the discipline; the relocation tables are the audit surface.** Both rounds agreed that procedure text, gate wording, HALT reason codes, and output-file contracts must be moved verbatim. The mechanical check is `grep -F` against the destination file using the first distinctive sentence as anchor — recorded in the relocation table's Verification column. The originally-proposed `git show HEAD: | sed -n '<start>,<end>p'` line-range extraction was dropped because line numbers drift during long migrations; the relocation table itself records stable anchors (heading name, first distinctive sentence, destination file).

3. **The mockup checkpoint enforcement strength survives the loss of commit boundaries via the `mockup-checkpoint-evidence.md` artifact precondition.** Workstream 3 (components migration) cannot start until that artifact exists with all six conditions named and populated. This converts "implementer claims they checked" into "implementer wrote it down with scanner output" — same enforcement strength as a commit gate, no git prescription.

4. **Schema upgrade for touched subroutines is conditional, recorded in `subroutine-disposition.md`.** The minimal-diff principle applies: if a gate can be relocated into `build/component-construction.md` without changing its frontmatter, no schema upgrade is needed. The disposition file records the decision per file with rationale (upgraded / preserved / deferred to issue 08).

5. **`framework:verify` cadence is gate-driven, not workstream-driven.** Codex's three-gate cadence (skills:scan baseline at W0, skills:scan + hooks:typecheck after each skill migration, full framework:verify at cross-skill verification) is the right balance. Claude's counter-rebuttal added one refinement: also run `framework:verify` at the mockup checkpoint, because the checkpoint is where mockup migration mistakes would otherwise propagate to components migration.

6. **Codex named output-file contracts that the planner did not.** `_component-library.html`, `_component-map.json`, and `_component-notes.md` for `design-create-components` are explicit verbatim preservation targets. Equivalent named artifacts for `design-create-mockup` (variant HTML files, motion.json, composition-map.json, etc.) must be pulled from the legacy `SKILL.md` during Workstream 0 inventory.

7. **`INVALID_HANDOFF: subroutine required` is the named Direct Mode regression symptom.** Both `SKILL.md` files currently HALT with this reason code when no subroutine is supplied; the issue 01 plural contract requires omitted/empty `handoff.subroutines` to be the canonical Direct Mode path. Workstream 0 inventory must grep both SKILL.md files for this literal string; Workstream 1 and Workstream 3 acceptance requires its removal.

8. **`subroutine_inputs:` resolution is by relocation, not by `variants:` expansion.** The non-contract `subroutine_inputs:` block on `design-create-mockup` keys per-subroutine required inputs off singular subroutine names. Resolution: move each entry's contents into the corresponding subroutine body's Inputs section (subroutines as execution procedures declare their own inputs in their own bodies; the manifest's job is dispatch metadata only), then delete the block from the manifest.

## Judge Synthesis

The two consultant positions diverged on grain size, not direction. Both treated the migration as preservation work, both demanded mockup-first sequencing with the mechanical checkpoint, both pinned verbatim gate preservation, both kept doctrine skill-local. The synthesis lands at:

- **Artifact-driven contract** (Codex's grain on git topology, Claude's grain on artifact paths). The implementer commits as they prefer; the durable contract is the named artifacts under `implementation/` and the final-state verification gates.
- **Default order with workstream-end validation** (Codex's grain on edit-order rigidity, Claude's grain on default ordering). Subroutine bodies → SKILL.md → manifest is the default; the binding rule is that at workstream end the catalog paths resolve, the manifest validates, the scanner reports clean, and the typecheck passes.
- **Conditional schema upgrade** (Codex's minimal-diff posture, Claude's named control surface). The `subroutine-disposition.md` artifact records the per-file schema decision; the schema is upgraded only when the touched section would otherwise conflict with the contract or scanner.
- **`grep -F` against destination as the verbatim verification recipe** (Codex's anchor-based verification, Claude's mechanical check). The relocation tables record heading name and first distinctive sentence as stable anchors; the `grep -F` literal hit is the pass condition; line-range extraction is dropped.
- **Three-gate verification cadence with mockup-checkpoint refinement** (Codex's lower-friction cadence, Claude's targeted-gate addition). Scanner baseline at W0; scanner + typecheck after each skill migration; full framework:verify at the mockup checkpoint and at cross-skill verification.
- **Mockup checkpoint artifact precondition** (Claude's enforcement-strength preservation under Codex's git-topology removal). `mockup-checkpoint-evidence.md` with all six conditions populated is the gate against Workstream 3.
- **Codex's named output-file contracts and `INVALID_HANDOFF: subroutine required` framing**. Adopted verbatim into Workstream 0 inventory and Workstream 1/3 acceptance.

No real fork remains. The decision is final pending user approval to advance to `I-ready`.

## Decision

Execute the implementation as five workstreams (W0–W4) with the mockup checkpoint sitting between W1 and W3, driven by artifacts under `implementation/` and gated by a three-gate verification cadence (with one refinement: also run `framework:verify` at the mockup checkpoint). The artifact contract — not commit boundaries — is the enforcement surface. Verbatim relocation is the discipline; the relocation tables are the audit record.

**Sequencing (mandatory):**
- W0 (inventory + plan ingestion) → W1 (mockup migration) → W2 (mockup checkpoint, artifact precondition for W3) → W3 (components migration) → W4 (cross-skill verification + observational blueprint audit + Direct Mode preservation gates + tracker reconciliation).

**Verification cadence (mandatory):**
- After W0: `bun run skills:scan --json > implementation/baseline-scanner.json`. No other commands.
- After W1: `bun run skills:scan --json` and `bun run hooks:typecheck`. Both must pass for W1 to be considered complete.
- At W2 (mockup checkpoint): all six checkpoint conditions populated in `mockup-checkpoint-evidence.md`; `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` all pass. The `framework:verify` run at this gate catches manifest-validation regressions before they propagate to components migration.
- After W3: `bun run skills:scan --json` and `bun run hooks:typecheck`. Both must pass for W3 to be considered complete.
- At W4: full `bun run framework:verify`; `cross-skill-verification-evidence.md` populated; tracker rows updated.

**Edit-order default (within each skill workstream):**
- Subroutine bodies → SKILL.md → manifest. Default, not invariant. Final-state validation at workstream end is the binding rule.

**Verbatim relocation discipline (mandatory):**
- Procedure text, gate wording, HALT reason codes, output-file contract language, and contract phrasing move literally. Only `SKILL.md` framing is rewritten.
- Relocation table records: heading name, first distinctive sentence (long enough to be unique), destination file, `grep -F "<first distinctive sentence>" <destination>` pass/fail.
- A `grep -F` miss is evidence of paraphrase and must be fixed before the workstream is considered complete.

**Default gate owners (overrides allowed only with one-line rationale in the relocation table's Verification column):**

| Gate | Default owner |
|---|---|
| mockup Per-Variant Validation | `subroutines/build/variant-builder.md` plus `subroutines/finalize/variant-assembler.md` |
| mockup Photo Path Resolution containment check | `subroutines/build/variant-builder.md` |
| mockup Photo Treatment Deliverable | `subroutines/finalize/variant-assembler.md` |
| mockup Industry Research checks | `subroutines/prep/variant-planner.md` plus `subroutines/research/industry-trends.md` |
| components Tailwind Utility Gate | `subroutines/build/component-construction.md` |
| components Content Shape Coverage Gate | `subroutines/build/component-construction.md` or `subroutines/analysis/gap-analysis.md` |
| components IA Navigation Coverage Gate | `subroutines/analysis/gap-analysis.md` |
| components Image Variants Independence Test | `subroutines/build/component-construction.md` |
| components Paragraph Census | `subroutines/validation/visual-validation.md` |
| components Photo Integration checks | `subroutines/validation/visual-validation.md` |

**Direct Mode whole-skill phase subroutines (mandatory):**
- `design-create-components`: `subroutines/phases/whole-skill-default.md` capturing Step 0 → Step 9 verbatim. Catalog row: `multi-fit: yes`, `use when: full design component library extraction or omitted-target whole-skill default path`.
- `design-create-mockup`: two siblings — `subroutines/phases/whole-skill-homepage-variants.md` (Step 0 → Step 8 homepage flow) and `subroutines/phases/whole-skill-page-mockups.md` (Page Mockups Mode prep → build → finalize). Mutually exclusive `use when` text on `chosen_variant_path` + `composition_maps_path` presence. Exception: if live inventory proves an existing phase subroutine provides equivalent unambiguous mode selection after relocation, reuse that route; record the reuse decision in `subroutine-disposition.md`.

**Subroutine body schema:** Match `dev-build-astro/subroutines/phases/whole-skill-default.md` verbatim for new files. For pre-existing subroutine bodies the migration touches, schema upgrade is conditional — only when the touched section would otherwise conflict with the contract or scanner. Decision recorded per file in `subroutine-disposition.md` (upgraded / preserved / deferred).

**Manifest cleanup (mandatory):** Replace singular `subroutine` with plural `subroutines` (array) in `inputs.optional` and in every `variants:` `when:` clause. Resolve `subroutine_inputs:` on `design-create-mockup` by relocating each entry's contents into the corresponding subroutine body's Inputs section, then deleting the block. Confirm the issue 03 manifest validator accepts the rewritten shape (the validator runs as part of `bun run framework:verify`).

**Library-loading preservation (mandatory):** `design-create-mockup` frontmatter `libraries:` block (four `default_load: true` entries — `design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`), `_schema_version`, and `context_loading.mode: legacy_full` survive the migration verbatim unless the context-loading owning issue has explicitly retired them.

**Mockup checkpoint conditions (all six must hold; recorded in `mockup-checkpoint-evidence.md`):**
1. Scanner JSON output for `design-create-mockup` showing `size: ok` and `exempt_via: null`.
2. Scanner JSON `singular_residue` finding list against any file inside `.claude/skills/design-create-mockup/` is empty.
3. Both whole-skill phase subroutine paths (or validated reuse equivalent) plus their `use when` text from the migrated catalog, with mutual exclusivity demonstrated on `chosen_variant_path` + `composition_maps_path` presence.
4. Migrated frontmatter `libraries:` block excerpt showing all four `default_load: true` entries, plus `_schema_version` and `context_loading.mode: legacy_full` unchanged.
5. Migrated `SKILL.md` line count via `wc -l` evidence, ≤ 500.
6. Two paper-handoff routing walks (one per mode), each recording `Inputs given` / `Subroutine selected` / `Rationale`.

**Cross-skill verification conditions (recorded in `cross-skill-verification-evidence.md`):**
- `bun run skills:scan --json` output showing both skills with `size: ok`, `exempt_via: null`, zero `singular_residue` and zero `legacy_shape` findings.
- `bun run hooks:typecheck` exit 0.
- `bun run framework:verify` exit 0.
- Grep results for `subroutine:` (singular YAML key) referencing either skill: zero hits inside either skill's tree.
- Grep results for `INVALID_HANDOFF: subroutine required` in either `SKILL.md`: zero hits.
- Blueprint and workflow doc audit findings classified into in-scope (fixed in this issue) vs out-of-scope (recorded against owning issue) in `blueprint-audit-findings.md`.
- Three Direct Mode paper-handoff routes (one for components, two for mockup modes), each recording `Inputs given` / `Subroutine selected` / `Rationale`.

## Dependencies

- **Blocked by:** Issue 05 (`dev-build-astro` proof case) merged. Confirmed `D-merge` in the tracker.
- **Blocks:** Issue 08 (remaining cleanup) — design-skill consolidation candidates depend on issue 06 finishing.
- **Coordinates with:** Issue 03 (runtime validation owns plural `subroutines` schema). Migrated manifests must validate against the issue 03 schema. Out-of-scope blueprint callers using singular `subroutine:` against either design skill are recorded in `blueprint-audit-findings.md` as findings against the blueprint's owning issue, not fixed here.

## Detailed Checklist

### Workstream 0 — Inventory and synthesis-driven plan ingestion

- [x] Run `bun run skills:scan --json > issues/skill-shape-migration/I-synth-06-design-skill-migrations/implementation/baseline-scanner.json`. Confirm both `design-create-mockup` and `design-create-components` appear with their current `singular_residue` finding lists. This file is the closed-inventory anchor.
- [x] Read `.claude/skills/dev-build-astro/SKILL.md` and `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` once. Capture the proof-case `SKILL.md` shape and the proof-case subroutine body schema as the templates.
- [x] Build `implementation/relocation-mockup.md` four-column table for `design-create-mockup`. Columns: `Current obligation | Keep in SKILL.md | Move to subroutine/library/kit | Verification`. Verification column lists the first distinctive sentence used as the `grep -F` anchor and the destination file.
- [x] Build `implementation/relocation-components.md` four-column table for `design-create-components` with the same shape.
- [x] Inventory both skills' `subroutines/` trees. Build `implementation/subroutine-disposition.md` with one row per existing subroutine file: classify as touched (will be edited in this issue) or untouched (deferred to issue 08); record schema decision (upgraded / preserved / deferred) with one-line rationale per row.
- [x] Grep both `SKILL.md` files for `HALT:`, `BLOCKING`, `Gate`, `Census`, `Independence Test`. Add each named safety check to the relocation table with default owner pre-assigned per the Decision section.
- [x] Grep both `SKILL.md` files for `INVALID_HANDOFF: subroutine required`. Record each occurrence in the relocation table with destination = "removed (no longer required under plural contract)".
- [x] Grep both `SKILL.md` files, both manifests, and both `kit/` trees for the literal token `subroutine:` (singular YAML key). List every occurrence; cross-check against the scanner baseline `singular_residue` findings (the scanner is the authoritative inventory; `Grep` catches creative formulations the scanner regex may miss).
- [x] For `design-create-components`: identify named output-file contracts in the legacy `SKILL.md` — `_component-library.html`, `_component-map.json`, `_component-notes.md`, plus any others. Add each to `relocation-components.md` as an explicit verbatim preservation target.
- [x] For `design-create-mockup`: identify named output-file contracts in the legacy `SKILL.md` (variant HTML files, motion.json, composition-map.json, photo-treatment artifacts, etc.). Add each to `relocation-mockup.md` as an explicit verbatim preservation target.

### Workstream 1 — `design-create-mockup` migration

Edit-order default: subroutine bodies → SKILL.md → manifest. Final-state validation at workstream end is the binding rule.

- [x] For each row in `relocation-mockup.md`: capture the legacy text from the live `SKILL.md` as source. Move the captured text verbatim into the destination file. Record the `grep -F "<first distinctive sentence>" <destination>` result in the Verification column. A miss = paraphrase, fix and re-verify.
- [x] Create `subroutines/phases/whole-skill-homepage-variants.md` with captured Step 0 → Step 8 homepage flow as inline procedure. Frontmatter matches the proof-case template. `use when` text: `homepage variant exploration when chosen_variant_path and composition_maps_path are both absent`.
- [x] Create `subroutines/phases/whole-skill-page-mockups.md` with captured Page Mockups Mode prep → build → finalize procedure as inline single-agent procedure. Frontmatter matches the proof-case template. `use when` text: `page mockups composition when chosen_variant_path and composition_maps_path are both present`.
- [x] Exception only: if live inventory proves an existing phase subroutine provides equivalent unambiguous mode selection after relocation, reuse that route and skip the duplicate file. Record the reuse decision in `implementation/subroutine-disposition.md` with one-line rationale.
- [x] Create skill-local `libraries/aesthetic-doctrine.md` with captured "Design Thinking" and "Frontend Aesthetics Guidelines" prose. No framework-wide consolidation.
- [x] Create skill-local `libraries/variant-html-template.md` (or `kit/pattern-mockup-template.html` if more appropriate) with captured "HTML Format" template.
- [x] Push captured Validation Checklist gates verbatim into default owners per the Decision section's table. Override allowed only with one-line rationale recorded in `relocation-mockup.md` Verification column.
- [x] For every touched subroutine body: confirm frontmatter against `subroutine-disposition.md`'s schema decision (upgrade / preserve); confirm body contains no inspection of `handoff.subroutines` (leaf-executor rule); confirm no `Task`/`Agent` spawn against another skill.
- [x] Move "Three-Phase Parallel Flow" orchestrator-flow prose out of `SKILL.md`. Destination is `kit/orchestration.md` or the relevant blueprint phase frontmatter — record the chosen destination in `relocation-mockup.md`. `SKILL.md` does not narrate orchestrator behavior.
- [x] Move the "Page Mockups Mode" mode-discrimination table out of `SKILL.md` into `kit/mode-discrimination.md` or into the two whole-skill subroutine bodies.
- [x] Rewrite `SKILL.md` to the proof-case shape: slim frontmatter, one-line purpose, startup contract paragraph, `## Subroutines` catalog with all required columns (id, purpose, use when, multi-fit, key inputs, key outputs), `## Dispatch and Local Planning` referencing `_shared/common-boilerplate.md` anchors, `## Universal Rules` table, `## Prohibited Operations` table, `## Final Verification` paragraph, `## Sources`.
- [x] Pin the `libraries:` block verbatim — all four `default_load: true` entries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`) survive without demotion. Pin `_schema_version` and `context_loading.mode: legacy_full` unchanged.
- [x] Update the `inputs:` manifest. Replace singular `subroutine` with plural `subroutines` in `inputs.optional` and in every `variants:` `when:` clause. Resolve the non-contract `subroutine_inputs:` block by relocating each entry's contents into the corresponding subroutine body's Inputs section, then deleting the block from the manifest.
- [x] Confirm `INVALID_HANDOFF: subroutine required` no longer appears in `SKILL.md` (the omitted-target path now routes to the whole-skill phase subroutines).
- [x] Verify on-disk `SKILL.md` line count ≤ 500 via `wc -l`.
- [x] Run `bun run skills:scan --json`. Confirm `design-create-mockup` shows `size: ok`, `exempt_via: null`, zero `singular_residue` findings.
- [x] Run `bun run hooks:typecheck`. Confirm exit 0.

### Workstream 2 — Mockup checkpoint (artifact precondition for Workstream 3)

The components migration cannot start until `mockup-checkpoint-evidence.md` exists with all six conditions populated.

- [x] Create `implementation/mockup-checkpoint-evidence.md`. Populate all six conditions:
  - [x] **Condition 1**: paste the relevant `bun run skills:scan --json` output excerpt for `design-create-mockup` showing `size: ok` and `exempt_via: null`.
  - [x] **Condition 2**: paste the scanner JSON `singular_residue` finding list against `.claude/skills/design-create-mockup/`. Must be empty.
  - [x] **Condition 3**: paste both whole-skill phase subroutine paths (or validated reuse equivalent) and their `use when` text from the migrated catalog. Demonstrate mutual exclusivity on `chosen_variant_path` + `composition_maps_path` presence.
  - [x] **Condition 4**: paste the migrated frontmatter `libraries:`, `_schema_version`, and `context_loading.mode` blocks verbatim. Confirm against the legacy frontmatter byte-equivalence (aside from comment whitespace).
  - [x] **Condition 5**: paste `wc -l .claude/skills/design-create-mockup/SKILL.md` output. Confirm ≤ 500.
  - [x] **Condition 6**: walk paper-handoff #1 — `chosen_variant_path` + `composition_maps_path` both absent, `handoff.subroutines` omitted, `handoff.objective` populated (e.g., "explore homepage variants for finance vertical"). Record `Inputs given` / `Subroutine selected` / `Rationale`. Confirm route is `phases/whole-skill-homepage-variants`.
  - [x] Also under Condition 6: walk paper-handoff #2 — `chosen_variant_path` + `composition_maps_path` both present, `handoff.subroutines` omitted, `handoff.objective` populated (e.g., "compose page mockups from chosen variant"). Record same blocks. Confirm route is `phases/whole-skill-page-mockups`.
- [x] Run `bun run framework:verify`. Confirm exit 0. Record the result in `mockup-checkpoint-evidence.md`. (This run catches manifest-validation regressions before they propagate to components migration.)
- [x] If any condition fails, return to Workstream 1 and fix. Do not advance to Workstream 3.

### Workstream 3 — `design-create-components` migration

Edit-order default: subroutine bodies → SKILL.md → manifest. Final-state validation at workstream end is the binding rule.

- [x] For each row in `relocation-components.md`: capture the legacy text from the live `SKILL.md` as source. Move verbatim into the destination file. Record the `grep -F` Verification result.
- [x] Create `subroutines/phases/whole-skill-default.md` with captured Step 0 → Step 9 procedure verbatim (handoff load, business data discovery, photo inventory load, input validation, variant read, token read, content-driven section inventory, IA navigation cross-reference, gap analysis, image-eligibility classification, component-library construction, component-map generation, content specimen, validation gates, log write). Frontmatter matches the proof-case template. `use when`: `full design component library extraction or omitted-target whole-skill default path`. Catalog row: `multi-fit: yes`.
- [x] Preserve named output-file contracts verbatim — `_component-library.html`, `_component-map.json`, `_component-notes.md` — in the relevant owner subroutine bodies. Each is recorded as an explicit row in `relocation-components.md` Verification column.
- [x] Create skill-local `libraries/component-taxonomy.md` with captured 10-category Atomic Design table and category assignment rules.
- [x] Create skill-local `libraries/tailwind-rule.md` with captured Tailwind-Only Rule prose.
- [x] Create skill-local `libraries/naming-convention.md` (or fold into `kit/contracts.md`) with captured Naming Convention table and design-vs-Astro terminology.
- [x] Create skill-local `libraries/aesthetic-doctrine.md` with captured "Design Thinking" and "Frontend Aesthetics Guidelines" prose. No framework-wide consolidation; cross-skill consolidation deferred to issue 08.
- [x] Push captured Validation Checklist gates verbatim into default owners per the Decision section's table. Override allowed only with one-line rationale in `relocation-components.md` Verification column.
- [x] For every touched subroutine body: confirm frontmatter against `subroutine-disposition.md`'s schema decision; confirm no inspection of `handoff.subroutines`; confirm no `Task`/`Agent` spawn.
- [x] Rewrite `SKILL.md` to the proof-case shape (same structure as Workstream 1). Reference `libraries/component-taxonomy.md`, `libraries/tailwind-rule.md`, `libraries/aesthetic-doctrine.md` from `## Universal Rules`.
- [x] Update the `inputs:` manifest. Replace singular `subroutine` with plural `subroutines` (type: array). Rewrite every `variants:` `when:` clause from `subroutine: "<id>"` to `subroutines: ["<id>"]`.
- [x] Confirm `INVALID_HANDOFF: subroutine required` no longer appears in `SKILL.md`.
- [x] Verify on-disk `SKILL.md` line count ≤ 500 via `wc -l`.
- [x] Run `bun run skills:scan --json`. Confirm `design-create-components` shows `size: ok`, `exempt_via: null`, zero `singular_residue` findings against the skill tree.
- [x] Run `bun run hooks:typecheck`. Confirm exit 0.

### Workstream 4 — Cross-skill verification, observational blueprint audit, Direct Mode preservation gates, tracker reconciliation

- [x] Create `implementation/cross-skill-verification-evidence.md`. Populate the following sections:
  - [x] **Scanner**: paste full `bun run skills:scan --json` output. Confirm both skills `size: ok`, `exempt_via: null`, zero `singular_residue`, zero `legacy_shape`.
  - [x] **Typecheck**: paste `bun run hooks:typecheck` exit code and any output.
  - [x] **Framework verify**: paste `bun run framework:verify` exit code. Must be 0.
  - [x] **Singular residue final grep**: paste results of grepping both skills' trees for `subroutine:` (singular YAML key). Zero hits required.
  - [x] **HALT residue grep**: paste results of grepping both `SKILL.md` files for `INVALID_HANDOFF: subroutine required`. Zero hits required.
  - [x] **Direct Mode paper-handoffs**: walk three paper-handoffs (one for components whole-skill-default, two for mockup modes). Record `Inputs given` / `Subroutine selected` / `Rationale` for each. Confirm all three route correctly.
- [x] Audit blueprint and workflow doc references. Grep `.claude/workflow/` and all blueprint files for both skill names. Classify each reference into `blueprint-audit-findings.md`:
  - In-scope: required for migrated manifests to validate. Fix in this workstream.
  - Out-of-scope: broader blueprint usage. Record as dependency finding against the blueprint's owning issue (issue 03 or issue 08). Do not fix here.
- [x] Update `issues/skill-shape-migration/README.md`:
  - `## Migration Status` row for `design-create-mockup`: status `migrated`, line-budget `-`.
  - `## Migration Status` row for `design-create-components`: status `migrated`, line-budget `-`.
  - `## Subissue Status` row for issue 06: state-prefix advances along the workflow as work progresses (`I-synth → I-ready → C-ready → D-merge`); done-evidence text reflects the current state.
- [x] Apply every issue-root rename in both the worktree and the main checkout per the Issue State Sync Rule.

## Verification Cadence (mandatory; restated for emphasis)

| Gate | Commands | Artifact updated |
|---|---|---|
| After Workstream 0 | `bun run skills:scan --json > implementation/baseline-scanner.json` | `baseline-scanner.json`, `relocation-*.md`, `subroutine-disposition.md` |
| After Workstream 1 | `bun run skills:scan --json` + `bun run hooks:typecheck` | (results pasted into `mockup-checkpoint-evidence.md` at W2) |
| At Workstream 2 (mockup checkpoint) | `bun run skills:scan --json` + `bun run hooks:typecheck` + `bun run framework:verify` | `mockup-checkpoint-evidence.md` (six conditions) |
| After Workstream 3 | `bun run skills:scan --json` + `bun run hooks:typecheck` | (results pasted into `cross-skill-verification-evidence.md` at W4) |
| At Workstream 4 (cross-skill verification) | `bun run skills:scan --json` + `bun run hooks:typecheck` + `bun run framework:verify` | `cross-skill-verification-evidence.md`, `blueprint-audit-findings.md`, tracker README |

## Regression Checklist

- [x] Mockup variant HTML output paths and shape unchanged.
- [x] Mockup motion.json / composition-map.json schema and contents unchanged.
- [x] Mockup four `default_load: true` libraries survive verbatim.
- [x] Mockup `_schema_version` and `context_loading.mode: legacy_full` unchanged unless context-loading owner has explicitly retired them.
- [x] Component library `_component-library.html` output contract preserved verbatim in owner subroutine.
- [x] Component map `_component-map.json` schema and shape preserved verbatim.
- [x] Component notes `_component-notes.md` deliverable contract preserved verbatim.
- [x] Tailwind-Only Rule still enforces (now via `libraries/tailwind-rule.md` referenced from `SKILL.md` Universal Rules).
- [x] Component Taxonomy 10-category table still applies (now via `libraries/component-taxonomy.md`).
- [x] Naming Convention still applies (now via `libraries/naming-convention.md` or `kit/contracts.md`).
- [x] Every BLOCKING gate from pre-migration `SKILL.md` files exists verbatim (gate name + HALT reason code + BLOCKING wording) in its named owner subroutine.
- [x] Direct Mode handoffs with `handoff.subroutines` omitted route to whole-skill phase subroutines (no `INVALID_HANDOFF` HALT).
- [x] Existing unit/parallel execution behavior unchanged on both skills.
- [x] Handoff and execution log return shape unchanged on both skills.

## Acceptance Criteria

- Both `SKILL.md` files match the proof-case shape and are ≤ 500 lines on disk.
- Both files advertise a complete `## Subroutines` catalog with all required columns and `multi-fit` populated.
- Both files include at least one `phases/whole-skill-*` subroutine satisfying omitted-target Direct Mode local planning. `design-create-mockup` has both modes routable, exercised on paper, and recorded.
- Both manifest `inputs:` blocks use plural `subroutines` everywhere; no singular `subroutine` field, variant clause, or `subroutine_inputs:` residue remains.
- Every BLOCKING gate from pre-migration `SKILL.md` files is relocated **verbatim** by name into a default owner subroutine (or a recorded override), with HALT reason codes and BLOCKING wording preserved literally.
- The four `default_load: true` libraries on `design-create-mockup` survive the migration verbatim, and `_schema_version` and `context_loading.mode: legacy_full` are unchanged.
- Named output-file contracts (`_component-library.html`, `_component-map.json`, `_component-notes.md`, plus any mockup output-file contracts identified during W0 inventory) are preserved verbatim in their owner subroutines.
- `bun run skills:scan --json` reports both skills as `size: ok` and `exempt_via: null`, with zero `singular_residue` and zero `legacy_shape` findings against either skill's tree.
- `bun run hooks:typecheck` and `bun run framework:verify` both pass.
- `INVALID_HANDOFF: subroutine required` is absent from both `SKILL.md` files.
- All seven implementation artifacts exist under `implementation/` with their required content populated: `baseline-scanner.json`, `relocation-mockup.md`, `relocation-components.md`, `subroutine-disposition.md`, `mockup-checkpoint-evidence.md`, `blueprint-audit-findings.md`, `cross-skill-verification-evidence.md`.
- Tracker `## Migration Status` and `## Subissue Status` rows for issue 06 are current and synced between the worktree and main checkout.

## Done Means

Implementation is complete when all five workstreams have produced their required artifacts, all verification gates have passed, both `SKILL.md` files are at the proof-case shape ≤ 500 lines, both manifests use the plural `subroutines` field, every named gate is preserved verbatim in its owner subroutine, the four `default_load: true` libraries on mockup are preserved verbatim, `INVALID_HANDOFF: subroutine required` is gone, and the tracker rows are current. The seven implementation artifacts together form the durable execution record that the `C-ready` checker audits — they are not deleted by this issue (umbrella close rule owns artifact lifecycle at `D-merge`).

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Review Addendum

- Last review date: 2026-04-28
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-06-design-skill-migrations
- Summary: Independent re-check confirms Codex's C-fix repairs landed cleanly. All seven prior Fix Checklist items verified at destination with `grep -F` anchors hitting; live `skills:scan`, `hooks:typecheck`, and `framework:verify` all green; both target skills COMPLIANT with zero findings. Issue is merge-ready.

### Fix Checklist

- [x] Restore the full legacy procedure detail required by the whole-skill phase contract.
  - [x] `design-create-components/subroutines/phases/whole-skill-default.md` inlines Step 0 -> Step 9 verbatim including Step 4a/4b/4c/4d/4e, Step 5.5 image-eligibility category lists, Step 6 nine sub-steps, Step 7 full JSON schema with `imageVariant`/`imageVariantOf`/`requiresImage`/`imageTreatment`/`contentArea`, Step 7b `pageComposition` schema with composition generation rules, Step 8 Tier 1/Tier 2 Content Specimen, and Step 9 `HALT: TAILWIND_GATE_FAILED` BLOCKING gate (verified at destination by Claude re-check).
  - [x] `design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md` preserves Step 6 variant notes requirements (DNA dimension table), Step 7 mockup notes detail (design source / tokens / industry trends / per-variant decisions / handoff notes), and the full validation checklist with Per-Variant Validation, Photo Treatment Deliverable, and Photo Path Resolution sections.
  - [x] `design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` contains the inline single-agent Step 0 -> final execution path (load handoff, validate locked-aesthetic inputs, read IA inventory, read component library, extract locked aesthetic, load tokens, write `_page-assignments.yaml`, compose each page HTML with `HALT: MISSING_COMPONENT`, validate, write notes, write log).
- [x] Three-Phase Parallel Flow orchestrator-flow prose lives in `kit/orchestration.md`; `Phase 1: PREP (1 agent)` anchor confirmed absent from `subroutines/phases/whole-skill-page-mockups.md` and present in `kit/orchestration.md`; `relocation-mockup.md` records the move with explanatory note.
- [x] `relocation-components.md` and `relocation-mockup.md` Verification columns now anchor on detailed procedural / gate text (`HALT: TAILWIND_GATE_FAILED ...`, `### Step 6: Write _page-assignments.yaml`, `### Step 5.5: Classify Image Eligibility`, `### Step 7b: Build Page Composition Specs`, etc.) instead of summary anchors.
- [x] Components context-loading rationale recorded in `subroutine-disposition.md` under a `## Context-loading Decision` section: the four `default_load: true` libraries are intentional under `context_loading.mode: legacy_full` per the framework context-loading coverage test.
- [x] Tailwind Utility Gate canonical owner is `subroutines/build/component-construction.md` Step 6 with the full `HALT: TAILWIND_GATE_FAILED` body; `libraries/tailwind-rule.md` reduced to rule vocabulary; `validation/visual-validation.md` records evidence without duplicating the HALT body.
- [x] Live verification gates re-run by Claude on 2026-04-28: `bun run skills:scan --json` reports both skills COMPLIANT (lines=183/184, size=ok, exempt_via=null, all 5 shape_checks ok, zero findings, zero regressions, zero tracker_orphans); `bun run hooks:typecheck` exit 0; `bun run framework:verify` exit 0 (compliant=12, exempt=0, failures=0, regressions=0, orphans=0). `cross-skill-verification-evidence.md` reflects the post-repair state.

## Addendum Log

- Created as the second-wave design migration issue.
- 2026-04-27: C-fix repair pass by Codex using Codex GPT-5. Fixed Codex and Claude addendum findings: restored missing whole-skill procedure detail, moved page orchestration prose to `kit/orchestration.md`, refreshed relocation anchors, recorded component default-load rationale, reconciled Tailwind Utility Gate ownership to `subroutines/build/component-construction.md`, refreshed cross-skill verification evidence, and reran `skills:scan`, `hooks:typecheck`, and `framework:verify` successfully. Issue advanced to `C-ready-06-design-skill-migrations` for independent re-check.
- 2026-04-27: Implementation synthesis. Folded Claude's independent position, Codex's independent position, both rebuttal addendums, and Claude's counter-rebuttal into one coherent execution brief. Adopted Codex's "preservation migration with mechanical gates" framing, named output-file contracts (`_component-library.html`, `_component-map.json`, `_component-notes.md`), `INVALID_HANDOFF: subroutine required` as named risk and W0 inventory item, three-gate verification cadence, drop-commit-boundary discipline (artifacts are the contract), conditional schema upgrade for touched subroutines, and `grep -F` against destination as the verbatim verification recipe (line-range extraction dropped). Adopted Claude's named implementation artifact paths, default gate owner table, mockup checkpoint artifact precondition (`mockup-checkpoint-evidence.md` with six populated conditions as the W3 gate), `subroutine_inputs:` resolution by relocation into subroutine bodies, edit-order default with workstream-end final-state validation as the binding rule, and the `framework:verify` refinement to also run at the mockup checkpoint. No remaining user-decision fork — `## Decision` is final pending approval to advance to `I-ready`.
- 2026-04-27: QA reviewer pass by Codex using Codex GPT-5. Verified the active implementation against the plan, main risk list, regression checklist, evidence artifacts, tracker rows, and live commands. No implementation-blocking findings remain; implement-issue finalized the active issue root to `C-ready-06-design-skill-migrations`.
- 2026-04-27: Independent check-issue review by Codex using Codex GPT-5. Found contract-blocking whole-skill preservation gaps: phase subroutines are scanner-clean but summarize required legacy procedure text instead of preserving the detailed Step 0 -> Step 9 / Step 0 -> Step 8 / page prep -> build -> finalize flows. Moved issue to `C-fix-06-design-skill-migrations`.
- 2026-04-28: Final independent re-check by Claude Opus 4.7 (1M context). Verified Codex's C-fix repairs against all seven prior Fix Checklist items: Step 0 -> Step 9 components procedure restored verbatim with Step 4a/4b/4c/4d/4e, Step 5.5 category lists, Step 6 nine sub-steps, Step 7 JSON schema, Step 7b `pageComposition`, Step 8 Tier 1/2 Content Specimen, and Step 9 `HALT: TAILWIND_GATE_FAILED` all present at destination; mockup `whole-skill-homepage-variants.md` Step 6 variant notes / Step 7 mockup notes / Step 8 validation checklist preserved; mockup `whole-skill-page-mockups.md` now executes the page composition flow inline; Three-Phase Parallel Flow `Phase 1: PREP (1 agent)` lives only in `kit/orchestration.md` (zero hits in the leaf-static phase subroutine); both relocation tables anchor on detailed procedural / gate text; `subroutine-disposition.md` records the components context-loading rationale; Tailwind Utility Gate canonical owner is `subroutines/build/component-construction.md` Step 6. Live gates re-run: scanner reports `design-create-mockup` lines=183 size=ok and `design-create-components` lines=184 size=ok, both with all five shape_checks ok and zero findings; `hooks:typecheck` exit 0; `framework:verify` exit 0 with summary `compliant=12 exempt=0 failures=0 regressions=0 orphans=0`; both target skills `COMPLIANT`. `INVALID_HANDOFF: subroutine required` absent from both `SKILL.md`. Singular `subroutine:` YAML key absent from both skill trees. Issue is merge-ready; advanced to `D-merge-06-design-skill-migrations` in both worktree and main checkout.
- 2026-04-27: Independent re-check by Claude Opus 4.7 (1M context). Concurs with Codex's preservation findings against all three whole-skill phase subroutines and against the relocation-table Verification anchors. Confirmed against legacy `git show HEAD:.claude/skills/design-create-{components,mockup}/SKILL.md` source: components Step 4a/4b/4c/4d/4e, Step 5 detail, Step 5.5 category lists, Step 6's nine sub-steps, Step 7's full JSON schema with `imageVariant`/`imageVariantOf`/`requiresImage`/`imageTreatment`/`contentArea`, Step 7b's `pageComposition` schema with composition-generation rules, Step 8's Tier 1/Tier 2 Content Specimen detail, and Step 9's `HALT: TAILWIND_GATE_FAILED` BLOCKING gate are missing inline from `whole-skill-default.md`; mockup `whole-skill-page-mockups.md` has no inline Step-0/Step-1 procedural body at all (only a mode-discrimination table and orchestrator-spawn outline). Added three further findings: (1) the Three-Phase Parallel Flow orchestrator prose belongs in `kit/orchestration.md` per the planning brief's named destinations, not inside a leaf-static phase subroutine; (2) `design-create-components` silently expanded context loading from `libraries: required: []` to four `default_load: true` libraries (~12 KB) without an authorizing planning decision — either demote to `default_load: false` or record the context-loading expansion rationale in `subroutine-disposition.md`; (3) Tailwind Utility Gate landed in two files (`validation/visual-validation.md` and `libraries/tailwind-rule.md`) instead of the planned default owner `subroutines/build/component-construction.md` — pick one canonical owner and record the override rationale. Live verification gates remain green: scanner shows both target skills COMPLIANT, `hooks:typecheck` exits 0, `framework:verify` exits 0. Issue stays at `C-fix-06-design-skill-migrations`; rename already in sync between worktree and main checkout from Codex's prior pass.
