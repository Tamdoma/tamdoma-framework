# Position

The current planning brief states the right outcome — bring `design-create-components` and `design-create-mockup` into the agreed shape — but it understates the actual surface area. Both skills are not "almost there" partitioned skills with a few overweight sections. They are pre-contract skills that already carry `subroutines/` directories yet still embed the bulk of their execution procedure, doctrine prose, and validation gates inside `SKILL.md`. They also still expose the legacy singular `subroutine` field in their input manifest variant rules, which issue 01 retired in favor of a plural `subroutines` array. A migration that only "moves specific procedures into subroutines" without naming these other corrections will leave both skills in a partially-migrated state that the scanner cannot mark `migrated`.

Concretely, the line budgets must collapse from 769 -> ≤500 (`design-create-components`) and 667 -> ≤500 (`design-create-mockup`), and that collapse only happens if the planning brief commits to four parallel motions per skill: relocate per-subroutine procedure into existing `subroutines/<partition>/<name>.md` files, relocate skill-internal doctrine (Design Thinking, Frontend Aesthetics, Tailwind-Only, Atomic Design taxonomy, mode-specific orchestrator flows) into `libraries/` or `kit/` documents that `SKILL.md` references, relocate the "Validation Checklist" gates into the build/finalize subroutines that actually own them, and add a `phases/whole-skill-default.md` (or a small set of them, for `design-create-mockup`'s two modes) so that Direct Mode local planning has a real whole-skill fallback when `handoff.subroutines` is omitted or empty.

The proof-case migration (`dev-build-astro`, now merged at 290 lines) shows the pattern: slim catalog-shaped `SKILL.md`, a `phases/whole-skill-default.md` for the omitted-target path, validation gates owned by the executing subroutines, and a `Universal Rules` plus `Prohibited Operations` table on `SKILL.md` for skill-wide invariants. The design migration should follow that pattern verbatim, plus address two design-specific complications the proof case did not face: (a) `design-create-mockup` operates in two modes (homepage variant exploration and page mockups composition), so the whole-skill/default path needs to either branch internally on intent or be split into two advertised whole-skill subroutines that the local planner can pick between; and (b) the existing `subroutine: <singular>` literal in both manifests' `variants:` blocks must be rewritten to `subroutines: ["..."]` to align with the issue 01 contract.

Finally, the planning brief currently defers the tracker update to a one-line "Tracker Update Imperative" but does not enumerate which tracker rows change. Both `design-create-components` and `design-create-mockup` rows in `## Migration Status` will move from `oversized` (with line-budget) to `migrated` (with `-` for line-budget) at end of implementation, and that transition is itself contract-meaningful: the scanner stops allowing the line-budget exemption and starts enforcing the 500-line cap. Implementation cannot finish until both skills actually fit under that cap.

# Recommended Direction

Rewrite the planning brief so the implementation phase has an unambiguous, file-by-file relocation map and an explicit Direct Mode preservation answer for each skill. Specifically:

1. **Adopt the proof-case shape verbatim.** Each post-migration `SKILL.md` should contain only: frontmatter (input manifest, kit/libraries, parallel/CC2.x flags), one-line purpose, startup contract paragraph, `## Subroutines` catalog with all required columns (id, purpose, use when, multi-fit, key inputs, key outputs), `## Dispatch and Local Planning` section (referencing the shared boilerplate anchors), `## Universal Rules` table, `## Prohibited Operations` table, `## Final Verification` paragraph, `## Sources` block. No execution prose. No per-step procedure. No validation checklist. The two design `SKILL.md` files should land at roughly the same length the proof case did (~280–330 lines including frontmatter), comfortably under 500.

2. **Introduce a `phases/whole-skill-default.md` for each design skill.** For `design-create-components` it captures the existing Step 0 → Step 9 monolithic procedure as a single inline procedure. For `design-create-mockup` either one combined `phases/whole-skill-default.md` that branches on intent (homepage variants vs page mockups) or two siblings — `phases/whole-skill-homepage-variants.md` and `phases/whole-skill-page-mockups.md` — both advertised in the catalog, with `use when` rules tight enough that the local planner can pick correctly from `handoff.objective`. The two-sibling option is preferable because it keeps each subroutine single-purpose and matches the leaf-executor rule cleanly.

3. **Relocate doctrine into `libraries/`.** Pull "Design Thinking", "Frontend Aesthetics Guidelines", "Tailwind-Only Rule", "Naming Convention", "Component Taxonomy" (the 10-category Atomic Design table), "HTML Format" template, and the bulk of the "Process" prose out of `SKILL.md`. These belong in `libraries/aesthetic-doctrine.md`, `libraries/tailwind-rule.md`, `libraries/component-taxonomy.md`, and similar. `SKILL.md` keeps only a one-line invariant that points at the library file (e.g., a Universal Rules row "All visual properties expressed as Tailwind utility classes — see `libraries/tailwind-rule.md`"). Where the same doctrine appears in both skills (Design Thinking, Frontend Aesthetics, Tailwind-Only), introduce a single `_shared/design/aesthetic-doctrine.md` and reference it from both `SKILL.md` files to avoid drift.

4. **Push validation gates into the subroutines that own them.** The Tailwind Utility Gate, the Image Variants Independence Test, the IA Navigation Coverage Gate, the Content Shape Coverage Gate, and the Paragraph Census all currently sit in `SKILL.md`'s "Validation Checklist". Move them into `subroutines/build/component-construction.md`, `subroutines/validation/visual-validation.md`, `subroutines/finalize/variant-assembler.md`, etc. The slim `SKILL.md` retains only a "Final Verification" paragraph that names which subroutines run the gates.

5. **Clean up the singular `subroutine` residue in both manifests.** In `design-create-components/SKILL.md` lines 77–92 and `design-create-mockup/SKILL.md` lines 58–61, replace `subroutine: <string>` with `subroutines: <array>` everywhere — including the `inputs.optional` entry and every `variants:` `when:` clause. Match the schema the issue 01 implementation enforces. Confirm the manifest validator accepts the rewritten shape before declaring done.

6. **Encode whole-skill default and ordered recipes in the catalog.** Each `## Subroutines` table row gets `multi-fit: yes` for ordered recipes and `use when` text concrete enough to drive a local plan. Add an explicit "Local planning recipes" subsection in `SKILL.md` that names the canonical orderings — for `design-create-mockup` homepage mode that is `prep/variant-planner`, then either `build/variant-builder` (single variant inline) or the whole-skill homepage path; for `design-create-components` that is `prep/compute-batch-assignments` → (single inline) `prep/content-shape-extraction` → `analysis/section-extraction` → `analysis/shape-merge` → `analysis/gap-analysis` → `build/component-construction` → `validation/visual-validation`.

7. **Make the tracker update concrete and gated on the scanner.** When implementation completes, both skill rows in `## Migration Status` move to status `migrated` with `line-budget: -`. The implementation phase only signs off when `bun run skills:scan --json` returns `compliant=N` (no `exempt_via` for the two skills) and when both skill files are at or below the 500-line `HARD_THRESHOLD`. Tie acceptance to scanner output, not to a hand-counted estimate.

8. **Preserve every pre-migration safety check by name.** The planning brief should require the implementer to grep the current `SKILL.md` files for every `HALT:` reason code, every `BLOCKING:` label, every "Independence Test", every "Coverage Gate", and every "Census" rule, then confirm — by checklist item — that each one survives in its new home. The migration must not silently drop any blocking gate, even if the gate's wording moves from `SKILL.md` prose into a subroutine's procedure body.

# Risks

1. **Doctrine drift if shared library fragments split between two `SKILL.md` files.** If "Design Thinking" and "Frontend Aesthetics" doctrine ends up duplicated in two different relocated files, the next migration that touches one will desync from the other. The brief must mandate a single `_shared/design/aesthetic-doctrine.md` (or equivalent) and require both `SKILL.md` files to reference it.

2. **Lost validation gates.** Both current SKILL.md files end in long Validation Checklist sections that include BLOCKING gates (Tailwind Utility Gate, Content Shape Coverage Gate, IA Navigation Coverage Gate, Paragraph Census, Independence Test). If the migration treats those as "boilerplate to delete" instead of "procedure to relocate", the design pipeline silently weakens. Mitigation: enumerate every gate, name its new owner subroutine, and require an inventory diff in implementation review.

3. **Direct Mode regression.** `design-create-components` currently HALTs with `INVALID_HANDOFF: subroutine required` when no subroutine is supplied. Under the issue 01 contract, omitted/empty `handoff.subroutines` is the normal Direct Mode path and the skill must local-plan or run a whole-skill/default path. Migrating without adding `phases/whole-skill-default.md` leaves Direct Mode broken. The proof case dev-build-astro added one; both design skills must add one (or two, for mockup's two modes).

4. **Mode discrimination for `design-create-mockup`.** The skill currently overloads `pages` and `chosen_variant_path`/`composition_maps_path` to discriminate between homepage-variant and page-mockup modes. After migration, the local planner must pick the right whole-skill/default subroutine from `handoff.objective` plus the resolved inputs. If the planner heuristic is fuzzy ("homepage" string match), it will mis-route. Two distinct advertised whole-skill subroutines with `use when` text keyed off explicit input presence (`chosen_variant_path` and `composition_maps_path` present → page mockups; both absent → homepage variants) is more defensible than a single branching subroutine.

5. **Singular field residue in non-`SKILL.md` surfaces.** Issue 01 retired the singular `subroutine` field, but design subroutine bodies and `kit/quickref.md` files may still reference `subroutine: <singular>` semantics in their procedure narration. The scanner's "singular residue" check may flag them. Migration scope must include the kit and subroutine bodies, not just `SKILL.md`.

6. **Orchestrator-flow prose in `SKILL.md` is a category error.** Both files currently describe orchestrator behavior ("Orchestrator flow", "Spawn prep agent ... Read assignments ... Spawn build agents") inside `SKILL.md`. That belongs in the blueprint phase definition or in a kit-level orchestration note, not in a leaf skill. If the migration leaves it in `SKILL.md`, the slim shape is broken and the leaf-executor contract is muddied. Mitigation: extract orchestrator flow to `kit/orchestration.md` or to the relevant blueprint phase frontmatter.

7. **Scanner exemption removal happens twice.** The tracker exemption uses `Migration Status: oversized (owner=06, line-budget=N)`. Once both skills are `migrated`, the row's line-budget becomes `-`. If implementation forgets to flip both rows in the same change, the scanner either remains permissive (silent regression risk) or starts failing prematurely (CI noise). The planning brief must require the tracker edit and the SKILL.md edits to land in the same commit.

8. **Blueprint phase callers may still encode singular targets.** Any blueprint phase that spawns these two skills via `subroutine: <singular>` will break when the manifest is migrated to plural. Issue 03 owns that migration globally, but issue 06 should at least audit which blueprints reference `design-create-components` and `design-create-mockup` and confirm those phases already use the plural shape.

# Simpler Alternative

A genuinely simpler path exists: declare both design skills `intentionally-deferred` for now, postpone the migration until issues 07 and 08 are also queued, and let a single later issue migrate all four oversized non-proof-case skills in one batch. That avoids the per-skill tracker churn and lets shared-doctrine extraction (`_shared/design/aesthetic-doctrine.md`) happen once across all design skills.

I do not recommend this path. Issue 05 already proved the shape, the tracker is sequenced (06 → 07 → 08), and `design-create-components` is the largest remaining oversized skill (769 lines). Each additional week of delay is another week of "report-only" scanner findings on the two largest design skills. The proper sequence is the one the tracker already encodes: 06 first, then 07, then 08 cleanup. The simpler-alternative impulse here is just slippage.

A second, narrower simplification is real and worth taking: do **not** introduce a brand-new `_shared/design/aesthetic-doctrine.md` in this issue if neither skill currently shares the file. Instead, make the relocation per-skill in issue 06, then let issue 08 (remaining cleanup) consolidate doctrine across all design skills once 07 has also migrated. That keeps issue 06 scope tight to the two named skills and avoids cross-skill blast radius mid-migration.

# Checklist

## Pre-implementation inventory

- [ ] Open both `design-create-components/SKILL.md` (769) and `design-create-mockup/SKILL.md` (667). For each, build a section-by-section relocation table: every `## Heading` and `### Step N` is either `keep in SKILL.md`, `move to subroutines/<partition>/<name>.md`, `move to libraries/<name>.md`, or `move to kit/<name>.md`. Save the table as part of the implementation plan.
- [ ] Enumerate every existing subroutine file under each skill's `subroutines/` tree. Confirm the list matches the catalog row plan.
- [ ] Grep both `SKILL.md` files for `HALT:`, `BLOCKING`, `Gate`, `Census`, `Independence Test`. List every safety check by name and pre-assign an owner subroutine.
- [ ] Grep both `SKILL.md` files and `kit/` files for the literal token `subroutine:` (singular) and list every occurrence that must move to plural.

## design-create-components migration

- [ ] Rewrite `SKILL.md` to the proof-case shape: slim frontmatter, one-line purpose, startup contract, `## Subroutines` catalog with all required columns, `## Dispatch and Local Planning` referencing `_shared/common-boilerplate.md` anchors, `## Universal Rules` table, `## Prohibited Operations` table, `## Final Verification` paragraph, `## Sources`.
- [ ] Update the `inputs:` manifest. Replace the singular `subroutine` optional input with the plural `subroutines` (type: array, description aligned with the proof case). Rewrite every `variants:` `when:` clause from `subroutine: "<id>"` to `subroutines: ["<id>"]`.
- [ ] Add `subroutines/phases/whole-skill-default.md` capturing the original Step 0 → Step 9 procedure (handoff load, business data discovery, photo inventory load, input validation, variant read, token read, content-driven section inventory, IA navigation cross-reference, gap analysis, image-eligibility classification, component-library construction, component-map generation, content specimen, validation gates, log write).
- [ ] Move the "Component Taxonomy (Framework Standard)" 10-category table and category assignment rules to `libraries/component-taxonomy.md`. Reference from `SKILL.md` Universal Rules.
- [ ] Move the "Tailwind-Only Rule" prose to `libraries/tailwind-rule.md`. Reference from `SKILL.md` Universal Rules.
- [ ] Move the "Naming Convention" table and the design-vs-Astro terminology block to `libraries/naming-convention.md` or to `kit/contracts.md`.
- [ ] Move the "Design Thinking" and "Frontend Aesthetics Guidelines" prose to `libraries/aesthetic-doctrine.md` (skill-local for now; consolidation across skills deferred to issue 08 if needed).
- [ ] Push every Validation Checklist gate into its owning subroutine: Tailwind Utility Gate -> `build/component-construction.md`, Content Shape Coverage Gate -> `build/component-construction.md` or `analysis/gap-analysis.md`, IA Navigation Coverage Gate -> `analysis/gap-analysis.md`, Image Variants Independence Test -> `build/component-construction.md`, Paragraph Census -> `validation/visual-validation.md`, Photo Integration checks -> `validation/visual-validation.md`.
- [ ] Update each `subroutines/**/*.md` body that references singular `subroutine` semantics. Confirm none of them inspect `handoff.subroutines` to switch behavior (per the leaf-executor rule).
- [ ] Verify the on-disk `SKILL.md` line count is ≤ 500 after the rewrite. Record the post-migration count in the implementation log.
- [ ] Ensure the `## Subroutines` catalog row for `phases/whole-skill-default` carries `multi-fit: yes` and `use when: full design component library extraction or omitted-target whole-skill default path`.

## design-create-mockup migration

- [ ] Rewrite `SKILL.md` to the proof-case shape (same structure as design-create-components above).
- [ ] Update the `inputs:` manifest. Replace singular `subroutine` with plural `subroutines`. Rewrite the `subroutine_inputs:` block — currently keyed off singular subroutine names — into the contract-aligned shape (either fold into `variants:` `when: subroutines: [...]` clauses, or document the per-subroutine required inputs inside the subroutine bodies). The current `subroutine_inputs:` block is non-contract surface; confirm what the issue 03 schema validator accepts before keeping or removing it.
- [ ] Decide and execute the whole-skill default approach. Recommended: two siblings — `subroutines/phases/whole-skill-homepage-variants.md` (Step 0 → Step 8 of the current homepage flow) and `subroutines/phases/whole-skill-page-mockups.md` (Page Mockups Mode prep → build → finalize as inline single-agent procedure). Both advertised in the catalog with mutually exclusive `use when` text keyed on `chosen_variant_path` + `composition_maps_path` presence.
- [ ] Move the "Three-Phase Parallel Flow" orchestrator-flow prose out of `SKILL.md`. Either to `kit/orchestration.md` or to the relevant blueprint phase frontmatter (and let issue 03/issue 08 reconcile the location). `SKILL.md` should not narrate orchestrator behavior.
- [ ] Move the "Page Mockups Mode" mode-discrimination table out of `SKILL.md` into a kit document or into the two whole-skill subroutine bodies.
- [ ] Move the "Design Thinking" and "Frontend Aesthetics Guidelines" prose to `libraries/aesthetic-doctrine.md` (skill-local; cross-skill consolidation deferred to issue 08).
- [ ] Move the "HTML Format" template to `libraries/variant-html-template.md` or `kit/pattern-mockup-template.html` if it isn't already there.
- [ ] Push every Validation Checklist gate into its owning subroutine: Per-Variant Validation -> `build/variant-builder.md` plus `finalize/variant-assembler.md`, Photo Path Resolution containment check -> `build/variant-builder.md`, Photo Treatment Deliverable -> `finalize/variant-assembler.md`, Industry Research checks -> `prep/variant-planner.md` plus `research/industry-trends.md`.
- [ ] Update each `subroutines/**/*.md` body to reference the plural `handoff.subroutines` semantics where applicable. Confirm none of them spawn `Task`/`Agent` against another skill (leaf-executor rule).
- [ ] Verify the on-disk `SKILL.md` line count is ≤ 500. Record the post-migration count.
- [ ] Confirm the `## Subroutines` catalog includes both whole-skill phase rows with `multi-fit: yes`.

## Cross-skill verification

- [ ] Run `bun run skills:scan --json` from repo root. Confirm both skills appear with `size: ok` and `exempt_via: null` (no longer exempt). Confirm there are no `singular_residue` or `legacy_shape` shape findings against either skill.
- [ ] Run `bun run hooks:typecheck`. Confirm no regressions.
- [ ] Run `bun run framework:verify`. Confirm exit 0.
- [ ] Update `issues/skill-shape-migration/README.md` `## Migration Status` table: both `design-create-components` and `design-create-mockup` rows move to status `migrated` with line-budget `-`. Land the tracker edit in the same commit as the skill edits.
- [ ] Update `## Subissue Status` row for issue 06: state-prefix moves from `P-draft` (current) to `D-merge` after the consult/implement/check loop, with done-evidence text describing the migration outcome.
- [ ] Re-grep the framework for `subroutine:` (singular YAML key) referencing either design skill. Confirm zero remaining hits.
- [ ] Spot-check at least one blueprint that consumes `design-create-components` or `design-create-mockup`. Confirm phase frontmatter uses plural `subroutines:` (issue 03 contract). If a blueprint still uses singular, raise the finding to that blueprint's owning issue rather than fixing it here.

## Direct Mode preservation gates

- [ ] Manually construct a Direct Mode handoff for each design skill with `handoff.subroutines` omitted and `handoff.objective` populated. Walk the local-planning branch on paper. Confirm the planner picks `phases/whole-skill-default.md` (components) or the right `phases/whole-skill-*` sibling (mockup) without ambiguity.
- [ ] Confirm `SKILL.md` records the chosen plan and rationale in the execution log even when the plan is empty (whole-skill path), per `#omitted-target-local-planning`.
- [ ] Confirm neither `SKILL.md` HALTs with `INVALID_HANDOFF: subroutine required` when `handoff.subroutines` is omitted. The HALT path is reserved for `NEEDS_CLARIFICATION` when the objective is genuinely unparseable, not for the omitted-target case.

# Acceptance Criteria

- Both `SKILL.md` files match the proof-case shape and are ≤ 500 lines on disk.
- Both files advertise a complete `## Subroutines` catalog with all required columns and `multi-fit` populated.
- Both files include at least one `phases/whole-skill-*` subroutine that satisfies omitted-target local planning. `design-create-mockup` has a routable answer for both modes.
- Both manifest `inputs:` blocks use plural `subroutines` everywhere; no singular `subroutine` field or variant remains.
- Every BLOCKING gate from the pre-migration `SKILL.md` files is relocated by name into a subroutine body, with no silent loss.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` all pass.
- The tracker `## Migration Status` and `## Subissue Status` rows for issue 06 are current in the same commit as the skill edits.

# Done Means

Planning is complete when implementation can carry out the relocation without re-reading the legacy `SKILL.md` files for context — the relocation map, the gate inventory, the whole-skill/default decision, the manifest cleanup, and the tracker transitions are all in `plan.md`. The implementation phase should not need to re-derive any of the above.

## Rebuttal Addendum

Codex's independent position and mine agree on the substance — both skills must hit the proof-case shape, Direct Mode must keep working, output quality must not regress, and the tracker must move in lockstep with the skill edits. The disagreements are mostly about specificity and sequencing, not direction. Where Codex pulls toward a softer framing ("preserve output quality rules") my position pulls toward named files and named gates; where Codex defaults toward sequential safety my position defaults toward concrete acceptance criteria. Both shapes deserve to land in the synthesized brief.

### Where Codex's position improves on mine

1. **Sequential migration order, mockup first.** Codex recommends migrating `design-create-mockup` before `design-create-components`. I accept this. It is the better order for two reasons Codex did not fully spell out: (a) `design-create-mockup` has the harder shape decision in this issue (two operating modes → two whole-skill-default subroutines), so resolving that first de-risks the harder pattern before applying it to the larger but structurally simpler `design-create-components`; and (b) `design-create-mockup` has four `default_load: true` libraries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`) that the migration must not silently demote, and exercising the library-preservation discipline first means the second skill inherits a proven recipe. The synthesized brief should adopt sequential ordering as a workstream sequence with an explicit checkpoint between the two skills.

2. **The "Verification" column on the obligation table.** My checklist asked the implementer to build a section-by-section relocation table with three buckets (`keep in SKILL.md` / `move to subroutines/...` / `move to libraries/...`). Codex's proposed shape — `Current obligation | Keep in SKILL.md | Move to subroutine | Verification` — adds a fourth column that names how the obligation will be re-tested after relocation. That fourth column is genuinely valuable and the synthesis should adopt it. Without it the brief lets the implementer move an obligation without committing to how its survival is proven. With it, every relocated row carries a built-in regression check.

3. **Library-loading preservation as a first-class concern.** I treated `libraries/` mostly as a destination for relocated doctrine. Codex correctly flags the inverse risk: the four already-required libraries on `design-create-mockup` must keep their `default_load: true` behavior through the migration. My checklist did not protect this explicitly. The synthesized brief should add a workstream item that pins the existing `libraries:` block in the manifest verbatim, plus a regression item that confirms `_schema_version` and `context_loading.mode: legacy_full` survive unchanged unless an unrelated context-loading issue has already retired them.

4. **Don't atomize universal rules into tiny subroutines.** Codex cautions against creating one subroutine per design rule. I agree, and my recommendation already routed doctrine into `libraries/` rather than into subroutines, but the synthesis should make this constraint explicit so the implementer does not over-decompose. The proof-case `dev-build-astro` Universal Rules table is the model: short rule name in `SKILL.md`, executable owner pointing at the subroutine or library that enforces it, no procedural body in the rule row itself.

5. **Stale references in workflow docs and blueprints.** My checklist had one bullet on blueprint phase callers; Codex names the broader risk that user-facing docs may reference these skills. The synthesis should expand my "spot-check at least one blueprint" item into a grep across `.claude/workflow/`, blueprint files, and any tracker README that mentions either skill, with a regression line that broken navigation is a finding.

### Where Codex's position is too soft and the synthesis should hold my line

1. **"Preserve output quality rules" is not execution-grade.** Codex's checklist contains items like "Preserve mockup fidelity rules" and "Preserve component output contracts." Those are categories, not contracts. The synthesis should keep my gate-by-name inventory: Tailwind Utility Gate, Content Shape Coverage Gate, IA Navigation Coverage Gate, Image Variants Independence Test, Paragraph Census, Photo Path Resolution containment check. Each gate must be relocated to a named owner subroutine and verified to exist there. "Preserve" without enumeration is how gates silently disappear.

2. **Scanner-gated acceptance, not implementer judgment.** Codex's final-verification list says "scanner exceptions are reduced or updated" — passive voice, no threshold. My position ties acceptance to a concrete `bun run skills:scan --json` shape: both skills `size: ok`, both `exempt_via: null`, no `singular_residue` or `legacy_shape` findings against either skill. The synthesis should keep that concreteness; "scanner exceptions are reduced" leaves room for declaring the work done while the skills are still over budget.

3. **The whole-skill/default decision must be in the brief, not deferred to the implementer.** Codex agrees in principle that Direct Mode needs a local planning path, but its recommendation does not commit to a concrete artifact. My position commits: one `phases/whole-skill-default.md` for `design-create-components`; for `design-create-mockup`, two siblings (`phases/whole-skill-homepage-variants.md` and `phases/whole-skill-page-mockups.md`) chosen by the local planner from `chosen_variant_path` + `composition_maps_path` presence. The synthesis should keep that decision named in the brief so the implementer does not re-litigate it under time pressure.

4. **Singular `subroutine` cleanup is in scope, not a footnote.** Codex's checklist does not name the singular-to-plural manifest cleanup explicitly. Both skills currently expose `subroutine: <singular>` in their `inputs.optional` block and in `variants:` `when:` clauses, and `design-create-mockup` additionally has a non-contract `subroutine_inputs:` block keyed off singular subroutine names. The issue 01 contract retired all of those surfaces. The synthesis must require that cleanup as a workstream, not assume it folds into "preserve unit execution."

5. **Reject the "split into two issues" simpler alternative.** Codex offers splitting issue 06 into per-skill issues as a fallback. I do not see a real reason to take it. The two skills share doctrine, share the relocation pattern, share the singular-to-plural cleanup, and share the tracker rows. Splitting doubles the consult/implement/check/merge overhead without changing the underlying work. Sequential migration *within* one issue (mockup first, components second, with a checkpoint between) gives Codex's safety without paying the issue-split tax. Codex's "smallest acceptable" path of migrating only one skill and leaving the other as a scanner exception is even less attractive — it preserves the largest oversized non-proof-case skill in the framework as a permanent exception, which is exactly the report-only-noise outcome the tracker was built to retire.

### Where Codex's narrowing is fair and I should pull mine back

1. **Defer cross-skill `_shared/design/aesthetic-doctrine.md` consolidation to issue 08.** My initial position floated a single `_shared/design/aesthetic-doctrine.md` referenced by both `SKILL.md` files. On further reflection, that reaches beyond the two named skills. The synthesis should follow the narrower path I already conceded in my own Simpler Alternative section: relocate doctrine to skill-local `libraries/` files in issue 06, and let issue 08 do framework-wide consolidation if it remains warranted after `test-audit-technical-seo` and `meta-create-skill` migrate.

2. **Soften the "implementation must not re-read the legacy `SKILL.md`" done condition.** Codex's framing — "implementation should not need to make new planning decisions after reading those files" — is more accurate than mine. The implementer obviously must read the legacy text while extracting procedure verbatim into subroutines and libraries. The point of a strong plan is that no fresh planning decision is required during that read, not that the read itself is forbidden. The synthesis should adopt Codex's wording.

3. **Keep blueprint-caller reconciliation observational, not corrective.** Codex draws a tighter scope boundary on blueprints: audit, raise findings, but do not rewrite blueprints inside this issue if a broader fix is owned by issue 03 or 08. I agree. My checklist already says "raise the finding to that blueprint's owning issue rather than fixing it here," but the synthesis should make that scope discipline explicit at the workstream level, not buried in a single bullet.

### Net synthesis position

The synthesized planning brief should keep Claude's specificity (named gates, named files, scanner-gated acceptance, explicit whole-skill/default artifacts, explicit singular-to-plural manifest cleanup) and incorporate Codex's safety controls (sequential migration order, Verification column on the obligation table, named library-loading preservation, explicit doc/blueprint reference audit, deferred cross-skill doctrine consolidation, softened done condition). The two positions are not in real conflict on direction; they differ on grain size. The synthesis should land at Claude's grain size for Acceptance Criteria and Risks, and at Codex's grain size for sequencing and scope boundary.

## Counter-Rebuttal

The user explicitly requested a deeper debate round. Codex's `## Rebuttal of Rebuttal Addendum` is short, substantively endorses my position, and offers two refinements rather than fresh disputes. I'll engage honestly with both, accept the stronger one in full, refine the weaker one, and add three principles that neither round has yet pinned down. Most of the remaining content is convergence.

### Convergence acknowledgment

Codex's deeper round agrees with: Claude's grain size for acceptance criteria; Codex's grain size for sequencing and scope; mockup-first ordering; named validation-gate inventory as a planning requirement; scanner-gated acceptance; whole-skill/default artifact decisions named in the brief; deferral of cross-skill `_shared/design/aesthetic-doctrine.md`; softened "no new planning decisions" done condition; observational-only blueprint scope. The synthesizer should treat all of those as settled.

### Where Codex's deeper refinement is correct and the synthesis should adopt it verbatim

**Evidence-based mockup→components checkpoint, not a subjective review pause.** Codex is right that "checkpoint between the two skills" without enumerated conditions is exactly the kind of soft language I argued against earlier in my own rebuttal. The synthesis should specify the checkpoint as a list of mechanical conditions on the migrated `design-create-mockup` state, not as a discretionary gate. Concretely the checkpoint should require all of:

- `bun run skills:scan --json` reports `design-create-mockup` with `size: ok` and `exempt_via: null`.
- The same scan reports zero `singular_residue` findings against any file inside `.claude/skills/design-create-mockup/`.
- Both whole-skill phase subroutines (`subroutines/phases/whole-skill-homepage-variants.md` and `subroutines/phases/whole-skill-page-mockups.md`) exist on disk and appear in the `## Subroutines` catalog with non-empty `use when` text that is mutually exclusive on `chosen_variant_path` + `composition_maps_path` presence.
- The four `default_load: true` libraries (`design-dna.md`, `motion-patterns.md`, `gsap-patterns.md`, `animation-strategy.md`) survive verbatim in the migrated frontmatter.
- The migrated `SKILL.md` line count is recorded and ≤ 500.
- A direct-mode dry-run handoff with `chosen_variant_path` + `composition_maps_path` present routes to `phases/whole-skill-page-mockups`, and a handoff with both absent routes to `phases/whole-skill-homepage-variants`. (Walk on paper, no live skill spawn required.)

That converts "validate before moving on" into a tight pass/fail. Adopt it as written.

### Where Codex's deeper refinement is partly right and the synthesis should refine, not adopt verbatim

**Don't hard-code gate owners — but do name them as defaults with a recorded-override rule.** Codex's argument: in planning, it is enough to require each named gate to have *exactly one owner file and one verification method*; the implementer's relocation table may pick a different existing subroutine when the live procedure shows a tighter fit. I accept the underlying point — the planner cannot perfectly know the tightest owner without reading every line of every existing subroutine — but I do not accept dropping the named defaults entirely. Two reasons:

1. The planning brief's job is to remove planning decisions from implementation, not to defer them. Saying "each gate must have one owner" without naming the candidate owner forces the implementer to re-derive the owner from procedure inspection, which is the work the planner already did.
2. Without a named default, the relocation table becomes the place where the gate's destination is decided silently. There is no anchor to compare against if the implementer's choice turns out wrong.

The synthesized rule should be: name a default owner subroutine for each gate based on current procedural fit (Tailwind Utility Gate → `build/component-construction.md`, Content Shape Coverage Gate → `build/component-construction.md` or `analysis/gap-analysis.md`, IA Navigation Coverage Gate → `analysis/gap-analysis.md`, Image Variants Independence Test → `build/component-construction.md`, Paragraph Census → `validation/visual-validation.md`, Photo Path Resolution containment check → `build/variant-builder.md`, etc.). Allow the implementer to override the default *only* by recording the override in the relocation table's Verification column with a one-line rationale. That keeps the planner doing its job, keeps the implementer free to find a tighter owner, and keeps the override visible to the checker.

This middle ground also fits Codex's own framing: "the invariant is preservation and verifiability, not the exact guessed destination." Naming defaults plus requiring recorded overrides preserves both invariants without losing the planner's anchor.

### Three principles neither round has pinned down — propose for the synthesis

**1. Verbatim relocation, not paraphrase.** Codex's deeper round and mine both implicitly assume verbatim text moves, but neither says so explicitly. The migration must move procedure text, gate wording, HALT reason codes, and contract phrasing **verbatim** from `SKILL.md` into the new owner files. Paraphrase is the silent-degradation channel: "HALT: TAILWIND_GATE_FAILED — component library contains no Tailwind utility classes" cannot become "HALT if no Tailwind classes are found" because the reason code is a contract surface. Same for "Independence Test (BOTH directions)" wording, "Paragraph census passed" wording, and the exact `subroutines: ["..."]` shape in variant clauses. The synthesis should add a one-line workstream rule: relocated procedure, gate wording, and reason codes are verbatim; only the surrounding `SKILL.md` framing is rewritten.

**2. Scanner-driven residue inventory, not hand-grep inventory.** I asked the implementer to grep both `SKILL.md` files and `kit/` files for the literal token `subroutine:` (singular). Codex's deeper round mentions "no singular residue for that skill" as a checkpoint condition. Both are correct, but the *authoritative* source for the singular-residue inventory should be `bun run skills:scan --json` itself, captured before implementation begins. That converts the inventory from "what Claude or Codex remembered to grep" into "what the scanner actually flags." The synthesis should require: run the scanner on the current state, capture the per-skill `singular_residue` finding list, and treat that list as the closed inventory of what must be cleaned up. Anything else found later is a finding against the planner, not a free-fire scope expansion.

**3. The mockup checkpoint must exercise both modes, not just the homepage path.** A subtle risk in Codex's evidence-based checkpoint as I phrased it above: an implementer under time pressure could migrate only the homepage-variants flow, declare mockup "done" by passing scanner + library checks, and defer the page-mockups flow to a later iteration. The checkpoint must explicitly require both whole-skill defaults exist AND both `use when` rules are testable on a paper handoff (the last bullet I added to the checkpoint above). The synthesis should pin this so the mockup migration is not declared complete with one mode unmigrated.

### Net counter-rebuttal position

Codex's deeper round and mine converge cleanly. The synthesizer should:

- Adopt Codex's evidence-based checkpoint specification verbatim, with the both-modes condition appended.
- Refine Codex's gate-owner softening into "named default owner + recorded-override rule," not "no named owner."
- Add three principles (verbatim relocation, scanner-driven residue inventory, both-modes-exercised checkpoint) that neither round has yet stated explicitly.
- Otherwise treat the substance as settled and write `plan.md` directly from the merged result.

I do not see a real fork remaining that requires user decision. The synthesis should finalize `## Decision` without escalating.

## Addendum Log

- 2026-04-27: Initial independent Claude planning position written from `planning/plan.md` and live repo context only. `codex.md` not read.
- 2026-04-27: Claude rebuttal addendum written. Read `claude.md`, `plan.md`, and Codex's independent position in `codex.md` (above its Rebuttal Addendum). Did not read or answer Codex's rebuttal.
- 2026-04-27: Claude counter-rebuttal written at user request for a deeper debate round. Read Codex's `## Rebuttal Addendum` and `## Rebuttal of Rebuttal Addendum`. Accepts Codex's evidence-based checkpoint verbatim, refines the gate-owner softening into "named default + recorded override," adds three principles (verbatim relocation, scanner-driven residue inventory, both-modes-exercised checkpoint).
