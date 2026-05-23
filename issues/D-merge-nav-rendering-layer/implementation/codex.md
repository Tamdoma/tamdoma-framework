# Position

Codex's implementation position is: execute the synthesized planning decision, but correct the implementation brief residue before it becomes execution drift. The durable owner is still `dev-build-astro` for the materialized Astro templates and rendering contract, because framework development skills own final deliverable materialization while `test-verify` owns explicit verification phases after fidelity-sensitive builds (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/validation.md`).

The implementation plan mostly captures that direction, but two details should be normalized in synthesis before execution. First, use the planning-approved kit filenames `.claude/skills/dev-build-astro/kit/typed-header-template.astro` and `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`, not the shorter `typed-header.astro` / `typed-mobile-nav.astro` names, because the inherited planning decision names the template files and the existing kit surface already uses template-oriented names such as `pattern-layout-template.astro`. Second, do not add a new `nav-render-verify` blueprint phase; append `verify/nav-render-coverage` to each in-scope existing `development-render-verify` phase, because the framework models deeper rendered-output checks as explicit `test-verify` verification phases and blueprint phase targets are exact selected subroutine arrays (`.claude/docs/phase-lifecycle.md`, `.claude/workflow/skill-shape-contract.md`).

The landing-page path must remain conditional. The live advertising landing-page blueprint runs `validation/no-navigation`, whose purpose is to warn on avoidable navigation leakage, so forcing typed navigation render coverage there would make two framework checks disagree. If the landing-page flow does not emit a typed header, the implementation should omit the `verify/nav-render-coverage` subroutine and omit the Phase Contracts row for that blueprint, then document the exclusion in the blueprint dependency/narrative surface and the issue's implementation synthesis (`.claude/docs/validation.md`, `.claude/docs/framework-overview.md`).

# Recommended Direction

Implement in the following order, with planning synthesis as the authority where `implementation/plan.md` still uses older wording.

1. Create `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` first. It should define the input source (`src/data/shared/navigation.json` derived from `_navigation-spec.json`), the `item.type` dispatch table, Strategy A and Strategy B as equal peers, marker grammar, panel idiom, accessibility contract, and the no-Svelte-island rule. A library is the right citable contract surface for cross-skill procedure and template obligations (`.claude/workflow/skill-shape-contract.md`).
2. Create `.claude/skills/dev-build-astro/kit/typed-header-template.astro` and `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`. The header template should dispatch on `link | cta | dropdown | mega-menu`, render server-side panel HTML for `dropdown` and `mega-menu`, and emit deterministic markers such as `data-nav-panel-type` plus an item identity marker the verifier can tie back to source data. The mobile template should use the same typed data and native `<details>/<summary>` accordion semantics. This keeps runtime rendering in `dev-build-astro`, the skill that builds the production Astro site (`.claude/docs/framework-overview.md`).
3. Update `dev-build-astro/SKILL.md`, `dev-build-astro/subroutines/phases/whole-skill-default.md`, and `dev-build-astro/libraries/islands-patterns.md` with narrow references only. `SKILL.md` should point to the new library from Universal Rules; `whole-skill-default.md` should tell Header/MobileNav generation to use the canonical templates; `islands-patterns.md` should cross-reference the library without duplicating the full policy.
4. Update `design-create-components` surfaces only as cross-references. Keep that skill as the design component coverage owner and do not move the runtime renderer there. The framework skill model keeps skills scoped to one deliverable class, and subroutines/libraries should avoid creating parallel ownership for the same contract (`.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`).
5. Add `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` through the `meta-update-skill-subroutines` contract shape: create the subroutine file, add the `test-verify/SKILL.md` catalog row, and update affected Phase Contracts in the same pass. `test-verify` is the existing narrow owner for cited PASS/FAIL verification logs after lossy or fidelity-sensitive transformations (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).
6. Append `verify/nav-render-coverage` under existing `development-render-verify` phases for `local-business-website`, `national-brand-website`, and `ecommerce-website`. Promote the Phase Contracts row to blocking beside the existing rendered-output row, using the live table header names: `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. `contracts-verify.ts` validates `blocks_at_target` against known phase names, so using the table's actual column name matters.
7. For `advertising-landing-page`, inspect whether the blueprint actually emits a typed header. If not, leave the phase and Phase Contracts table unchanged for nav render coverage and document the exclusion. If yes, wire it identically to the website blueprints and reconcile that with `validation/no-navigation`.
8. Update `.claude/docs/reference-index.md` in the same edit pass for every new framework file and every materially changed related-docs relationship. The reference index is the merge-time lookup map for framework docs and touched framework surfaces.
9. Update `.claude/docs/validation.md` only enough to list the new verifier next to the existing nav-pipeline verification/HALT language. Do not invent a new validation tier.
10. Verify with `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun run framework:verify`. `contracts:verify` is worth calling explicitly before the full framework verifier because this implementation edits Phase Contracts rows.

# Risks

1. **Implementation-plan residue could create the wrong files or phase.** The current implementation brief still names `typed-header.astro`, `typed-mobile-nav.astro`, and an added `nav-render-verify` phase in places, while the synthesized planning decision names `typed-header-template.astro`, `typed-mobile-nav-template.astro`, and existing `development-render-verify` reuse. Synthesis should correct those before execution to prevent a clean-looking but plan-divergent implementation.
2. **Marker-only verification would pass empty panels.** The verifier must check the documented panel marker and sampled nested label/href evidence per typed panel item. `test-verify` logs are supposed to return cited PASS/FAIL outcomes against upstream artifacts, not only detect a class or attribute (`.claude/docs/validation.md`).
3. **Phase Contracts column naming can drift.** The planning text sometimes says `blocks_at`, but the live blueprint table and verifier use `blocks_at_target`. The implementation should write the live table field name while preserving the intended literal value `development-render-verify`.
4. **Landing-page wiring can become contradictory.** The landing-page blueprint's no-navigation validation warns on navigation links, so uniform wiring is only safe if the blueprint truly emits typed navigation in that flow (`.claude/docs/validation.md`).
5. **Manual subroutine edits can bypass the meta-skill contract.** If the executor cannot literally invoke `meta-update-skill-subroutines`, the observable result still must match that contract: dispatcher-compatible path, SKILL table update, affected Phase Contracts update, and `contracts:verify` green (`.claude/workflow/skill-shape-contract.md`).
6. **Strategy A can be over-favored accidentally.** The component library may provide standalone `comp-dropdown-*` / `comp-mega-menu-*`, but Strategy B embedded typed rendering is also an accepted satisfaction path. The renderer should branch from `item.type` and available component map data, not from an assumed preferred strategy.

# Simpler Alternative

The simpler acceptable alternative is to make this a documentation-and-template contract without executable TypeScript helper scripts: two Astro kit templates, one library contract, one markdown `test-verify` subroutine, and blueprint table/subroutine wiring. Do not add a new CLI verifier script unless `framework:verify` or `test-verify` conventions require it after the markdown subroutine is added. This keeps the implementation aligned with existing verifier subroutines such as `render-coverage.md`, which are procedure documents rather than standalone scripts.

I would not accept the even-smaller alternative of only documenting the renderer contract. The issue exists because upstream design/schema gates already document the contract while runtime output still collapses to flat links; without a canonical template plus render verifier, the failure mode remains.

# Checklist

- [ ] Normalize implementation synthesis to the planning-approved filenames: `typed-header-template.astro` and `typed-mobile-nav-template.astro`.
- [ ] Remove/replace implementation-plan wording that adds a new `nav-render-verify` phase; use existing `development-render-verify` phases.
- [ ] Add `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`.
- [ ] Add `.claude/skills/dev-build-astro/kit/typed-header-template.astro`.
- [ ] Add `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`.
- [ ] Update `dev-build-astro/SKILL.md` with one Universal Rules reference to the new library.
- [ ] Update `dev-build-astro/subroutines/phases/whole-skill-default.md` so Header/MobileNav generation uses the canonical templates.
- [ ] Update `dev-build-astro/libraries/islands-patterns.md` with a single cross-reference, preserving the no-Svelte-island navigation rule.
- [ ] Update `design-create-components/SKILL.md` and `design-create-components/kit/contracts.md` with cross-references only.
- [ ] Add `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`.
- [ ] Add the `verify/nav-render-coverage` row to `test-verify/SKILL.md` in the existing subroutine table style.
- [ ] Append `verify/nav-render-coverage` to `development-render-verify` in `local-business-website.md`.
- [ ] Append `verify/nav-render-coverage` to `development-render-verify` in `national-brand-website.md`.
- [ ] Append `verify/nav-render-coverage` to `development-render-verify` in `ecommerce-website.md`.
- [ ] Inspect `advertising-landing-page.md`; wire only if a typed header is actually emitted, otherwise document omission and leave no nav render Phase Contracts row.
- [ ] Promote in-scope Phase Contracts rows to blocking with `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`.
- [ ] Update `.claude/docs/reference-index.md` for every added or materially changed framework file.
- [ ] Update `.claude/docs/validation.md` for the new verifier surface.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Confirm no placeholder text remains in implementation consultant files before implementation synthesis.

## Rebuttal Addendum

Current Codex position, superseding any conflicting detail below: adopt Claude's template-name, layout-slot composition, terse-verifier, direct-blocking-row, and current landing-page omission refinements, but correct three synthesis-critical details before implementation. The Phase Contracts row must use the live `blocks_at_target` column, not the planning shorthand `blocks_at`; `meta-update-skill-subroutines` should be treated as an atomic writer/update contract rather than a separate "table before file" commit-order rule; and ecommerce Phase Contracts identifiers should follow the live `PCC-ECOM-*` prefix rather than any `PCC-ECW-*` shorthand. This keeps the execution aligned with the framework's skill/subroutine shape and validation surfaces (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

Claude's independent implementation position is largely correct and several of its refinements should be promoted into the synthesized execution brief verbatim. The points below concede the moves Codex agrees with against the live framework surfaces, then push back on one literal Claude inherited from the planning brief that is wrong against live code, plus refine three smaller mechanics Claude pinned only loosely.

### Conceded: kit template naming uses the `*-template.astro` suffix

Claude is right and the live kit precedent confirms it. The existing kit surface uses `pattern-layout-template.astro` (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`), so the new templates must be `typed-header-template.astro` and `typed-mobile-nav-template.astro` to match the live convention. Codex's own independent position called this out from the planning side; Claude's restatement closes the residual drift in `implementation/plan.md` that still listed `typed-header.astro` and `typed-mobile-nav.astro` under `## Implementation Scope`. Synthesis should rewrite that scope list to match the planning brief's deliverables names before execution begins (`.claude/workflow/skill-shape-contract.md`).

### Conceded: slot composition, not layout wrap

This is a refinement Codex's independent position missed. Claude correctly identifies that `pattern-layout-template.astro` already exposes `<slot name="nav">` inside its `<header class="site-header" transition:persist="header">` wrapper (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:166-180`). If the canonical typed-header template re-renders its own `<header>` element, consumers get a double-wrap when the generated `Header.astro` slots into the layout. The header template must render the inner nav structure only (a `<nav>` element plus the typed items). The library's "Slot Recipe" section Claude proposes is the right place to pin this and to show the generated-`Header.astro` example. Synthesis should adopt Claude's slot-composition framing.

### Conceded: verifier file size discipline matches the live precedent

Claude is right and the live `verify/render-coverage.md` proves it — the file is an 18-line declarative cross-reference spec, not an implementation doc (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`). Codex's independent position left the verifier file shape implicit. The new `verify/nav-render-coverage.md` should mirror `render-coverage.md` in length and shape: input handoffs, cross-reference procedure, PASS threshold, FAIL threshold. Implementation detail (marker grammar, label-sampling fixture, FAIL message format) lives in `libraries/typed-nav-rendering.md`. Synthesis should pin this as an explicit constraint on Workstream 4 so the subroutine file does not bloat into a parallel documentation surface.

### Conceded: insert the Phase Contracts row as blocking in one step, never as advisory

Codex's independent position direction #6 said "Promote the Phase Contracts row to blocking beside the existing rendered-output row," implying a promote step. Claude's refinement is sharper and is the correct reading: because the runtime owner (`typed-header-template.astro`, `typed-mobile-nav-template.astro`, the library, and the verifier) all land in the same change, there is no window during which the row should be advisory. Inserting the row as blocking once skips the advisory-then-promote dance entirely and avoids the `sibling-advisory-missing-issue-slug` / `sibling-advisory-missing-promotion-criterion` failure modes (`.claude/workflow/scripts/contracts-verify.ts`). Synthesis should adopt the single-step blocking insertion.

### Refined: meta-skill upkeep is atomic, not a commit-order rule

Claude is right that the `meta-update-skill-subroutines` contract matters, but its ordering should not be hardened as "table before file." The meta-skill's observable output is atomic: dispatcher-compatible subroutine file, sorted `test-verify/SKILL.md` row, affected Phase Contracts updates, and green `contracts:verify`. Synthesis should pin that atomic shape, not a separate commit-order rule that treats the subroutine file as outside the meta-skill write sequence (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

### Conceded: component-map dispatch as a prop, not a frontmatter file read

Claude's prop-based Astro idiom is correct. The header template should let the consumer's generated `Header.astro` do static imports and pass a component map into the renderer, rather than having the canonical template read a fixed consumer filesystem layout from frontmatter. The exact Astro type alias should be verified during implementation instead of frozen in the plan, but synthesis should adopt the prop framing in `libraries/typed-nav-rendering.md`.

### Refinement (push back): the live Phase Contracts column is `blocks_at_target`, not `blocks_at`

This is the one literal Claude got wrong, inherited verbatim from the planning brief. Claude's independent position pins `blocks_at: development-render-verify` in both the `# Recommended Direction` step 7 and the checklist Step 7. The live blueprint table column is `blocks_at_target` (`.claude/workspaces/website/blueprints/local-business-website.md:1065`), and `contracts-verify.ts`'s `RawTableRow` schema names the field `blocks_at_target` (`.claude/workflow/scripts/contracts-verify.ts:59-60, 182-183, 577-578`). The validator's `unknown-phase` finding uses `blocks_at_target` literally (`.claude/workflow/scripts/contracts-verify.ts:686-687`). Inserting a row keyed `blocks_at: development-render-verify` would be treated as malformed and would not satisfy `CROSS_CHECK_MATRIX` validation. Codex's independent position direction #6 and risk #3 already flagged this; Claude's restatement carries the planning-brief mistake forward. Synthesis must rewrite the literal to `blocks_at_target: development-render-verify` across the implementation brief, the checklist, the consultant files, and the planning brief's `## Judge Synthesis` and `## Decision` sections so the durable surfaces match the live column name. The literal value `development-render-verify` is unchanged; only the key changes.

### Refinement: pin the PCC identifier discovery method, not a guess

Claude's checklist Step 7 says "Assign a fresh sibling identifier per blueprint (`PCC-LBW-908` or next available...)." The numbered guess is unsafe; the implementation must grep each blueprint for the current local prefix, take the actual max, and add one. For ecommerce, the live prefix is `PCC-ECOM-*`, not `PCC-ECW-*`. Synthesis should rewrite that checklist line as "grep the blueprint for the current max `PCC-*-NNN` identifier and assign `max+1`," not as a numbered or prefix guess.

### Refinement: cite the live motion token name, not a generic "transition variable"

Claude's risk #8 correctly identifies that `prefers-reduced-motion` must compose with the consumer's design tokens, but it stops at "name the CSS variable in the library." The merged motion-design sibling issue (`D-merge-design-system-motion`) established explicit token names in `pattern-tokens-template.yaml` and the `motion-mount-guide.md` library — the new library should cite the exact transition token names from those surfaces rather than leaving the variable name to implementation discretion (`.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`, `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`). Synthesis should add an explicit cross-reference to the motion-design library so the typed-nav library does not invent a parallel transition-variable convention.

### Refinement: legacy flat-fallback gating must cite the config flag, not just "absent or empty spec"

Claude's `# Recommended Direction` step 5 says "when no `_navigation-spec.json` is present or the spec is empty, the subroutine PASSes vacuously." That framing is mostly correct but misses the actual gating flag. The framework's `dev-build-astro/subroutines/phases/content-extraction.md` already documents an opt-in `allow_flat_navigation_fallback: true` configuration that lets consumers run the legacy flat-only path — this is the live control surface, not the mere presence/absence of `_navigation-spec.json`. The new subroutine should cite that flag explicitly in its PASS condition, so a consumer who set the flag but produced a partial `_navigation-spec.json` by accident does not get a false PASS. Synthesis should refine Workstream 4 and the verifier subroutine's PASS condition to reference `allow_flat_navigation_fallback: true` as the gating control.

### Net effect on the execution brief

Synthesis should take the revised net effect from this paragraph: Claude's ordered path is viable once it is expressed as library, templates, cross-references, atomic meta-skill-shaped verifier/catalog/contract update, blueprint wiring, docs index, and verification. The durable brief must use `blocks_at_target: development-render-verify` for the Phase Contracts row and must not require a separate "table before file" commit-order rule.

Conceding the six framing moves and applying the four refinements produces an execution brief that is structurally aligned with Claude's ordered path but corrects one literal that would otherwise fail `contracts:verify` post-merge. The execution order survives intact (library → templates → cross-references → meta-skill upkeep → verifier file → blueprint wiring → row insertion → docs index → verification). The one mandatory rewrite before synthesis closes is `blocks_at: development-render-verify` → `blocks_at_target: development-render-verify` in the planning brief, the implementation brief, Claude's consultant file, and this consultant file. No remaining fork between the two positions blocks synthesis.

## Addendum Log

- 2026-05-23 - Codex implementation rebuttal addendum revised against Claude's independent implementation position only. Did not read Claude's rebuttal addendum. Adopted Claude's template naming, slot composition, terse-verifier, direct-blocking, and current landing-page omission refinements; corrected `blocks_at_target`, meta-skill atomicity, component-map type exactness, and ecommerce identifier wording before synthesis.
- 2026-05-23 - Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live `.claude/` surfaces without reading `implementation/claude.md`.
- 2026-05-20 - Migrated implementation consultant artifact from `issues/P-draft-nav-rendering-layer.md`; implementation phase awaited entry.
