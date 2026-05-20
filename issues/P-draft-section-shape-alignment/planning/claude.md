# Position

The framework is already 80% of the way to a typed section-shape contract. It just stopped one step short — and that one step is exactly what the seed report names. The fix is small, structural, and squarely in the seed's hands.

What the framework already does:

- `design-create-compositions/kit/contracts.md` already enumerates a `Canonical Role Vocabulary` (`section-intro`, `body-prose`, `callout`, `list-items`, `faq`, `cta`, `related-links`, `child-listing`, `stats`, `process-steps`) and explicitly notes "The same role names should appear as `blocks[].shape` values in extracted data" (`.claude/skills/design-create-compositions/kit/contracts.md`).
- `dev-build-astro/subroutines/phases/content-extraction.md` already produces `sections[sectionId] = { blocks: [{ heading, content, shape }] }` with a `shape` field detected from content unit signals (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).
- `design-create-components/kit/contracts.md` already documents `Container + Block Component Pattern` and a `Block-First Rule for Custom Pages` that names content signals and treatments (`.claude/skills/design-create-components/kit/contracts.md`).
- `write-content` already passes the composition into the unit spec (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`).
- `.claude/skills/_shared/schemas/` already hosts cross-skill shape contracts (`media-manifest.md`, `team-data.md`) and is the established home for new ones.
- `.claude/hooks/scripts/scan-skill-shape.ts` already runs a deterministic build-time scanner wired into `framework:verify` (`.claude/workflow/skill-shape-contract.md`).

What the framework does not yet do:

- The role vocabulary in composition-contracts is **informative**, not **required-with-validation**. Nothing fails when a section omits a role.
- The `shape` field on extractor blocks is **heuristically detected**, not **bound to a typed vocabulary**. The detection is correct; the contract is missing.
- `_component-map.json` records what a component **is** (`category`, `status`, `source`, `astroComponent`) but not what data **shape** it **consumes**. A component can silently expect `bullets[]` while its content_atoms role says `paragraphs`.
- No build-time verifier cross-checks the four declarations (writer-intent, composition-role, extractor-detected-shape, component-prop-interface). The seed's 57-of-67 silent suppression is the consequence: extractor produced `paragraphs`, component template gate read `bullets.length > 0`, nothing fired.

The seed asks for: typed shape per content class, both sides reference the same shape, build-time validation. Those three asks correspond to the three remaining steps to close the 20% gap:

1. **Define the shape vocabulary in one place** as a typed module (TypeScript + markdown) at `.claude/skills/_shared/schemas/section-shape-contract.{md,ts}` (`.claude/docs/reference-index.md`). This is one new file; it does not change any existing field semantics.
2. **Promote the four existing declarations to required-with-validation** — composition `role` becomes required, `_component-map.json` gains a required `consumes_shape` for content-rendering components, the writer's unit spec gains an `expected_shape` field per section, the extractor's `shape` is bound to the vocabulary. These are additive changes; no field gets renamed or removed.
3. **Add one build-time scanner** at `.claude/hooks/scripts/scan-section-shape-alignment.ts` (`.claude/workflow/skill-shape-contract.md`), modeled exactly on `scan-skill-shape.ts`, wired into `framework:verify` via a new `bun run sections:scan`.

This is a five-surface, fully-additive, no-schema-bump change that turns silent shape mismatches into structured build-time HALTs across every blueprint. The user's "fix this across the entire framework all blueprints" ask is automatic — the four subroutines (writer, extractor, composer, components) are workspace-orthogonal and are consumed by every blueprint that wires a writer→component path.

I want to resist three tempting overreaches:

1. **Inventing a new schema-versioned canonical contract.** A schema bump on `composition-v1` or `component-map-v1` would force every consumer to migrate at once. The seed's framing — "Define a typed shape contract per content class" — is correctly read as a new sibling shape module, not a redesign of the composition or component-map schemas. Additive optional fields on those schemas are sufficient.
2. **Designing a runtime shape adapter.** The seed explicitly excludes "a runtime conversion layer that hides mismatches". The point of a typed shape contract is to make mismatches loud, not to silently reconcile them. Every consultant temptation to "smooth this over at render time" should be resisted.
3. **Forking the contract per workspace.** Every workspace's blueprint that wires writer→component goes through the same four subroutines. The contract lives once in `_shared/schemas/`. Per-workspace forking would defeat the seed's intent and split the validation surface.

The seed's local fix in the consumer project was a 30-line component change that made the gallery component accept `paragraphs` (rendered as first-sentence-headline cards). That signals the framework infrastructure is ~10% off in shape contract enforcement, not 50% off in framework architecture. The synthesis should specify the smallest possible additive change that turns "57-of-67 silently suppressed" into "build fails immediately at the section that declared the wrong shape" — and that gives the consumer a clear path to either fix the writer, fix the composition, or declare a discriminated-union component.

# Recommended Direction

I recommend a **nine-workstream additive change** anchored in the four primitives the framework already provides — shared schemas folder, canonical role vocabulary in composition contracts, `shape` field in extractor blocks, `scan-skill-shape.ts` scanner pattern — closing the loop with one new module, four required-with-validation field promotions, and one new build-time scanner:

1. **Shared shape vocabulary module** at `.claude/skills/_shared/schemas/section-shape-contract.md` plus `.ts` (`.claude/skills/_shared/schemas/`). Initial vocabulary set: `paragraphs`, `bullets`, `cards`, `faq`, `stats`, `process-steps`, `gallery`, `cta`, `related-links`, `child-listing`, `body-prose`. Each entry defines: typed field schema, writer markdown emission pattern, extractor projection rule, component prop interface, verifier checks. A "Vocabulary Extension" subsection documents how to register a new role (one additive edit to this module; no other surface forks).

2. **Composition-side binding** in `design-create-compositions/kit/contracts.md` (`.claude/skills/design-create-compositions/kit/contracts.md`). Promote `role` on `content_atoms[]` from informative to required-with-validation. For legacy non-atom sections, add a top-level `shape: "<canonical>"` declaration. Add `SECTION_SHAPE_UNDECLARED` HALT in `design-create-compositions/subroutines/finalize/composition-validator.md`. Add Validation Rules 13 and 14 enforcing shape declaration and vocabulary membership.

3. **Component-side binding** in `design-create-components/kit/contracts.md` (`.claude/skills/design-create-components/kit/contracts.md`). Add `consumes_shape: string | string[]` to `_component-map.json` schema for every `comp-section-*` and `comp-block-*` entry. Array form is canonical; single-shape components use single-element arrays (per fork 4 resolution: prefer array-always to avoid inflating the role vocabulary for multi-shape needs). Update `design-create-components/subroutines/analysis/gap-analysis.md` to emit `consumes_shape` per content-rendering component. Add `COMPONENT_SHAPE_UNDECLARED` HALT to the component-verifier.

4. **Writer-side binding** in `write-content/kit/contracts.md` and `write-content/kit/templates.md` (`.claude/skills/write-content/kit/contracts.md`, `.claude/skills/write-content/kit/templates.md`). Add per-section `expected_shape` to the unit spec schema. Update `write-content/subroutines/prep/extract-unit-specs.md` to derive `expected_shape` from the composition's role declaration. Update `write-content/kit/templates.md` to document the writer markdown patterns per shape. Each `write-content/subroutines/units/*` subroutine respects `expected_shape` when filling a section — emit the matching pattern or escalate a HALT.

5. **Extractor-side binding** in `dev-build-astro/subroutines/phases/content-extraction.md` (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). Bind the existing `shape` detection to the typed vocabulary. After parsing, compare the extractor-resolved shape against the composition's declared role/shape. HALT with `SECTION_SHAPE_MISMATCH: [page]/[sectionId] declared=[role] detected=[shape]` on divergence for non-conditional sections. Escalate the existing `Block Detection Gap Warning` to HALT when the gap is between a declared-non-prose role and detected paragraphs (the seed's exact failure mode).

6. **Build-time verifier** at `.claude/hooks/scripts/scan-section-shape-alignment.ts` (`.claude/workflow/skill-shape-contract.md`). Modeled on `scan-skill-shape.ts`. Walks composition JSONs and per-page data files under `src/data/`. Cross-checks every section's resolved shape against the composition's declared shape. Default WARN posture; HALT under `--strict`; `framework:verify` runs strict; `bun run sections:scan` exposes both modes. One-shot `--report` mode lists every existing mismatch across the active workspace without failing — the migration tool.

7. **Discriminated-union components** documented in the shape contract module. A component with `consumes_shape: ["paragraphs", "bullets"]` declares acceptance of either; the composition picks one; the build verifier confirms the chosen shape is in the accepted set; the Astro template branches over the discriminator (e.g., `{shape === "paragraphs" ? <Paragraphs ... /> : <Bullets ... />}`). This is the seed's recommendation 5, named explicitly: section suppression on an unsupported branch is replaced by a HALT.

8. **Blueprint sweep** to confirm coverage across `website` (local-business, national-brand, ecommerce), `landing-pages`, `seo` (satellite-network), and `pitch`. The four subroutines are workspace-orthogonal; coverage is automatic for any blueprint that wires them. PBN's `write-pbn-content` and pitch's `write-draft-pitch-copy` are confirmed during the sweep — if either has a divergent extractor path, document the gap and either fix or defer.

9. **Reference-index, llm-context, migration**. One row in `.claude/docs/reference-index.md` Shared table for the new shape contract module. One Key Rules bullet in `.claude/docs/llm-context.md` naming the contract and the new HALT codes (`SECTION_SHAPE_UNDECLARED`, `SECTION_SHAPE_MISMATCH`, `COMPONENT_SHAPE_UNDECLARED`). One migration note inside the shape contract module describing how a consumer with a hand-authored adapter (the seed's 30-line patch) retires the adapter, picks the canonical shape, and re-runs the build.

**On the five forks in `plan.md`:**

- **F1 (shape vocabulary surface).** Option C — TypeScript module + markdown doc. The verifier needs machine-readable types; the framework's TS surfaces (`scan-skill-shape.ts`, hooks, scripts) consume them naturally; existing TS configs (`tsconfig.hooks.json`, `tsconfig.skills.json`) already type-check them. Option A leaves the verifier as string-matching. Option B forces duplicate sync between markdown and JSON Schema. Option C keeps one machine-readable source plus a human-readable mirror.

- **F2 (`consumes_shape` location).** Option A — on `_component-map.json`. A keeps the contract on the existing source-of-truth for component metadata, which the dev skill, the verifier, and the gap-analysis already read. B leaves components free to drift from what the composition declared. C couples the contract to Astro parsing, which today no skill does — the framework consumes the map, not the templates.

- **F3 (verifier failure surface).** Option C — HALT in `framework:verify`, WARN inline during page-extraction. Matches the existing `scan-skill-shape.ts` posture. Visible feedback during development without iteration blocking; CI catches anything that slipped through. The seed's silent-suppression failure mode is closed by the WARN; the build is locked by the strict-mode HALT.

- **F4 (discriminated-union pattern).** Option B — `consumes_shape` is always an array. A inflates the role vocabulary every time a component wants flexibility and hides intent. B keeps roles atomic and pushes flexibility into the component, where it belongs. The seed's recommendation 5 explicitly endorses this path.

- **F5 (migration posture).** Option B — phased with diagnostic. New projects start with HALT; existing projects get WARN until a flag is flipped per project; framework ships a one-shot `--report` mode listing every mismatch. A risks breaking every active consumer build. C delays the fix the seed explicitly asked for. B closes the gap for new builds, surfaces the existing breakage immediately via the diagnostic, and gives active projects a clear, time-bounded migration path.

# Risks

1. **Vocabulary lock-in if the initial set is wrong.** Eleven roles is a starting set; future sections may need new roles. Mitigation: document the "Vocabulary Extension" surface explicitly inside the shape contract module — registering a new role is one additive edit, with no other surface forking. Force new-role registration to update both the markdown and the TS module in the same edit pass (a `scan-section-shape-alignment.ts --self-check` mode verifies the two surfaces agree).

2. **Writer-side enforcement is the hardest binding.** `write-content/subroutines/units/*` are large LLM-driven subroutines. Saying "respect `expected_shape`" relies on the unit writer reading the spec and emitting matching markdown. The deterministic gate is the **extractor** — the extractor's `SECTION_SHAPE_MISMATCH` HALT is what catches a non-compliant writer, not the writer's good intentions. Mitigation: keep the extractor HALT as the source of truth; the unit-writer instruction to respect `expected_shape` is a precondition that fails loudly downstream, not silently at the writer.

3. **Existing consumer projects with active builds will break.** Even the phased migration posture means existing consumers see new WARN-level diagnostics immediately, and HALTs on next build after the strict flag flips. Mitigation: ship the `--report` diagnostic from day one; the seed's consumer can run it once, see every mismatch listed, and decide whether to fix the writer, fix the composition, or declare a discriminated-union component. Default WARN posture keeps the build green during migration.

4. **PBN/satellite-network and pitch may have divergent extractors.** `write-pbn-content` and `write-draft-pitch-copy` are workspace-specific; their consumption path may not go through `dev-build-astro/subroutines/phases/content-extraction.md`. Mitigation: the blueprint sweep explicitly checks both. If divergent, scope a follow-up issue rather than expanding this issue. Document the gap in the shape contract module's "Coverage" section so consumers know which workspaces are protected today.

5. **HALT-code surface inflation.** Three new HALTs in two skills (`SECTION_SHAPE_UNDECLARED`, `SECTION_SHAPE_MISMATCH`, `COMPONENT_SHAPE_UNDECLARED`) plus the existing inventory is a real cognitive load. Mitigation: every new HALT cites the same shape-contract source (`.claude/skills/_shared/schemas/section-shape-contract.md`) so the operator hits one doc, not three. Document the three together in the migration note.

6. **`scan-section-shape-alignment.ts` may need to load TypeScript types or runtime-evaluate schemas to validate.** Bun runs `.ts` directly per `CLAUDE.md`, so importing the typed vocabulary from the shared module is straightforward. The verifier becomes a small TS script that imports the role enum, walks composition JSONs and per-page data files, and reports findings. Mitigation: keep the scanner's logic pure — no LLM calls, no external services, no schema generation. Just JSON walk, vocabulary lookup, diff, report.

7. **The composition `Canonical Role Vocabulary` and the new shape contract are easy to drift.** The composition contracts file currently lists ten roles informally; the shape contract module will list eleven (plus the canonical-business-sections additions). Mitigation: the composition contracts surface points at the shape contract module as source-of-truth, demoting its own list to a navigation reference. The shape contract module is the only place that enumerates roles.

8. **Coordination with `P-draft-section-markdown-piping`.** That sibling redesigns how markdown flows from writer to extractor. If the markdown piping changes, the shape contract's "writer markdown emission pattern" surface in the module must reflect the new flow. Mitigation: coordinate during synthesis; if the sibling's design changes the markdown pipe, this issue's writer markdown patterns are updated in lockstep; the rest of the contract (composition role, component `consumes_shape`, extractor projection) stays unchanged.

# Simpler Alternative

If the framework wants to defer touching the writer and the verifier, a smaller v0 is viable: **ship the shared shape vocabulary module plus the composition-side and component-side bindings plus the extractor HALT — skip the writer-side `expected_shape` flow and the new build-time scanner**. That alone closes the largest gap because the extractor is the deterministic gate. The composition declares the shape; the component declares what it consumes; the extractor compares its detected shape against the composition declaration and HALTs on mismatch. The writer's intent doesn't matter because the writer can't silently break the system anymore — any divergence shows up as a structured HALT during page-extraction.

**Why I do not recommend the simpler alternative as the primary path:** it leaves the writer free to keep emitting freeform paragraphs into sections the composition declared as bullets. Today's writer subroutines do not read the composition's role declaration explicitly; without `expected_shape` in the unit spec, writers continue to write what feels natural and only learn during the extractor HALT that they got it wrong. That's loud failure rather than silent failure, which is correct — but it forces every iteration through the full pipeline. Embedding `expected_shape` in the unit spec lets the writer get it right the first time. Skipping the build-time scanner is also a worse posture because the only failure surface becomes the extractor inside `dev-build-astro`; the framework loses the ability to scan a partial build or a paused build state for mismatches.

The simpler alternative is acceptable only if synthesis chooses to ship this issue in two cuts (extractor HALT + composition + component now; writer-side + scanner next). Otherwise the nine-workstream plan is the correct net-complexity choice.

# Checklist

- [ ] Create `.claude/skills/_shared/schemas/section-shape-contract.md` with the typed shape vocabulary. Initial roles: `paragraphs`, `bullets`, `cards`, `faq`, `stats`, `process-steps`, `gallery`, `cta`, `related-links`, `child-listing`, `body-prose`. Each entry defines: typed field schema, writer markdown emission pattern, extractor projection rule, component prop interface, verifier checks. Include a "Vocabulary Extension" surface for additive new roles. Include a "Coverage" section naming which workspaces and blueprints are protected.
- [ ] Create `.claude/skills/_shared/schemas/section-shape-contract.ts` exporting the typed vocabulary as TS types plus an `as const` discriminated union the verifier and `dev-build-astro` import.
- [ ] Update `.claude/skills/design-create-compositions/kit/contracts.md`: promote `role` on `content_atoms[]` to required-with-validation; add top-level `shape: "<canonical>"` for legacy non-atom sections; add Validation Rules 13 and 14.
- [ ] Update `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` to HALT with `SECTION_SHAPE_UNDECLARED` when a content-rendering section lacks a declared role/shape.
- [ ] Update `.claude/skills/design-create-components/kit/contracts.md` `_component-map.json` schema with `consumes_shape: string[]` on every `comp-section-*` and `comp-block-*` entry. Single-shape components use single-element arrays.
- [ ] Update `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` to discover `consumes_shape` from chosen variant HTML and content shape signals; emit in gap table.
- [ ] Update the component-verifier path (`verify-mockup-fidelity.js` or its TS equivalent under `design-create-components/scripts/`) to HALT with `COMPONENT_SHAPE_UNDECLARED`.
- [ ] Update `.claude/skills/write-content/kit/contracts.md` to require per-section `expected_shape` in the unit spec.
- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` to derive `expected_shape` from the composition's role and embed in the unit spec.
- [ ] Update `.claude/skills/write-content/kit/templates.md` to document writer markdown patterns per shape.
- [ ] Update each `write-content/subroutines/units/*` subroutine to respect `expected_shape` when filling sections.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3 to bind detected `shape` to the typed vocabulary and HALT with `SECTION_SHAPE_MISMATCH` on divergence from composition declaration.
- [ ] Escalate `Block Detection Gap Warning` to HALT when the gap is between a declared-non-prose role and detected paragraphs.
- [ ] Create `.claude/hooks/scripts/scan-section-shape-alignment.ts` modeled on `scan-skill-shape.ts`. Walks composition JSONs and per-page data files; cross-checks; reports per-section pass/fail; supports `--strict`, `--report`, and `--self-check` modes.
- [ ] Add `bun run sections:scan` to `package.json` scripts and wire into `framework:verify`.
- [ ] Document the discriminated-union (multi-shape) component pattern in the shape contract module with an Astro template branching example.
- [ ] Walk every blueprint under `.claude/workspaces/*/blueprints/*.yaml`: `website` (local-business, national-brand, ecommerce), `landing-pages`, `seo` (satellite-network), `pitch`. Confirm coverage for each; document gaps for PBN and pitch if their extractors diverge.
- [ ] Add a row to `.claude/docs/reference-index.md` Shared table for `.claude/skills/_shared/schemas/section-shape-contract.{md,ts}`.
- [ ] Add a Key Rules bullet to `.claude/docs/llm-context.md` naming the shape contract and the three new HALT codes.
- [ ] Migration note inside the shape contract module describing the adapter-retirement flow.
- [ ] Verification: fixture writer emits `paragraphs`, composition declares `bullets`; build HALTs with `SECTION_SHAPE_MISMATCH`.
- [ ] Verification: fixture writer emits aligned shape; build passes; section renders.
- [ ] Verification: fixture composition omits role declaration; composition-validator HALTs with `SECTION_SHAPE_UNDECLARED`.
- [ ] Verification: fixture component declares `consumes_shape: ["paragraphs", "bullets"]`; composition picks paragraphs → pass; composition picks bullets → pass; composition picks cards → HALT.
- [ ] Verification: legacy project without `consumes_shape` on `_component-map.json`; default WARN posture surfaces every mismatch; `--strict` HALTs.
- [ ] Verification: `sections:scan --report` lists every existing mismatch in a real consumer project without failing.
- [ ] Regression: existing composition-validator gates (Rules 1-12), `CONTENT_CENSUS_FAILED`, `Block Detection Gap Warning`, `ECOMMERCE_COVERAGE_FAILED`, `NAV_COVERAGE_FAILED` still fire.
- [ ] Regression: `_navigation-spec.json` production unchanged.
- [ ] Regression: sibling `P-draft-canonical-business-sections` reference templates register their two shapes against this contract without collision.
- [ ] Regression: sibling `P-draft-canonical-geo-source` data-source declarations align with this contract's component-side `consumes_shape` declarations.
- [ ] Run `bun run skills:scan --json`, `bun run sections:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Pending Codex's independent planning position. Will respond to Codex's planning take only (not Codex's rebuttal) during the planning rebuttal pass.

## Addendum Log

- 2026-05-20: Initial independent planning position written from `planning/plan.md` and live framework surfaces (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/_shared/schemas/`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`) plus sibling planning context at `issues/P-draft-canonical-business-sections/planning/plan.md`. No peer file read. User intent expanded explicitly: fix in the entire framework all blueprints, not just local-business website — coverage is workspace-orthogonal because the four touched subroutines (writer, composer, components, extractor) are shared by every blueprint that wires a writer→component path.
