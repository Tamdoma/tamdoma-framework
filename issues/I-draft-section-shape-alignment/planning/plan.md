# Planning Brief — Section Shape Alignment

## User Intent Snapshot

**Requested change:** Stop adjacent framework subroutines (writer, composition, extractor, component) from silently diverging on the structured shape of the data that flows between them. Define a typed shape contract per content class (a per-section-role shape vocabulary), wire every blueprint's writer-template, composition, extraction, and component-template to consume the same shape, and enforce alignment at framework build time — not at consumer page-render time.

**Outcome sought:** A fresh blueprint run — regardless of workspace (`website`, `landing-pages`, `seo` satellite-network, `pitch`) — produces page data files that conform to a typed shape contract for every section. When a writer emits `paragraphs[]` and an adjacent component expects `bullets[]`, the build halts with a structured, actionable error pointing at the offending section, source subroutine, and shape mismatch. When both sides align, every authored section renders. The section's template gate (`bullets.length > 0`, `paragraphs.length > 0`, etc.) never decides "section not rendered" silently because the shape was wrong.

**Why this matters now:** A consumer of the `local-business-website` blueprint silently suppressed a `Recent jobsites` section on 57 of 67 city routes because the writer emitted `paragraphs[]` and the component gated on `bullets.length > 0`. No build error, no warning, no log line. The bug is not domain-specific to local business — it is a structural property of the framework's writer→extractor→component pipeline that holds across every blueprint, every workspace, and every section that is not currently shape-locked by a hand-authored verifier. The user's explicit ask is to fix this at the framework level, across all blueprints, not at the consumer level for the local-business blueprint alone.

**Constraints and exclusions:**
- Not merging writer and component subroutines. The writer/extractor/component split is intentional and must stay.
- Not removing the existing fallback-shape pattern for null cases. That pattern is appropriate when data is genuinely absent; it is not appropriate to hide shape mismatches.
- Not introducing a runtime conversion layer that silently reconciles `paragraphs[]` ↔ `bullets[]` ↔ `items[]`. Fixes must make the contract explicit; a quiet runtime adapter recreates the same silent-suppression failure mode in a new place.
- Not a per-blueprint patch. Coverage must include every blueprint in `.claude/workspaces/*/blueprints/` that has a writer→component path: website (local-business, national-brand, ecommerce), landing-pages, PBN, pitch, and any future blueprint.
- Not a per-industry patch. Section catalogs at `.claude/shared/section-catalogs/<industry>/sections.json` already share section names across industries; the shape contract must live above the industry split.
- Not blocking on `P-draft-canonical-business-sections`. That sibling defines two named canonical sections (gallery + service-area-grid). This issue defines the typed shape vocabulary every section consumes, including the two canonical ones. Coordinate, do not merge scopes.
- Not a schema-version bump on `composition-v1` or `component-map-v1` without an explicit migration plan. Prefer additive optional fields.

**Decision trigger:** Both consultants agree on (a) the shape vocabulary (how many shapes, named how, with which fields), (b) the canonical surface that hosts the shape contract (shared module path, schema language), (c) the four wiring points (writer emission, extractor projection, composition declaration, component prop interface) and how each binds to the contract, (d) the build-time verifier scope (which step fails the build, with what HALT code), and (e) the migration posture for already-shipped consumer projects with shape mismatches today. Then planning synthesis can proceed.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint carries an advisory row for writer-to-component build verification with `reason_blocking_not_owned: owner created by issue P-draft-section-shape-alignment. Promotion criterion: Runtime owner lands when the section-shape scanner is wired into `framework:verify` and every writer-to-component blueprint inherits the shared shape contract.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Scope

- Define a typed shape vocabulary (TypeScript discriminated union or Zod-style schema set) covering every recurring section-content role across the framework's blueprints — `paragraphs`, `bullets`, `cards`, `faq`, `stats`, `process-steps`, `gallery`, `cta`, `related-links`, `child-listing`, `body-prose`, etc. — anchored in the existing `Canonical Role Vocabulary` in `design-create-compositions/kit/contracts.md`.
- Promote that vocabulary to a single shared module under `.claude/skills/_shared/schemas/` (existing surface), referenced by every blueprint's writer, extractor, composer, and component-template touchpoint.
- Wire the four subroutines that today choose shape independently to consume the shared schema:
  - `write-content/subroutines/prep/extract-unit-specs.md` and the `units/*` subroutines (declare what shape each section will emit per role).
  - `design-create-components/subroutines/analysis/*` and `kit/contracts.md` (declare what shape each `comp-*` consumes).
  - `design-create-compositions/kit/contracts.md` `content_atoms[]` (already names roles; bind each role to its shape).
  - `dev-build-astro/subroutines/phases/content-extraction.md` (project the writer's markdown shape into the typed contract; HALT on mismatch).
- Add a build-time verifier in `.claude/hooks/scripts/` (peer to `scan-skill-shape.ts`) that walks every per-page data file produced by `dev-build-astro` and fails the build when a section's resolved shape diverges from the shape declared by the composition's section role.
- Where a section legitimately accepts multiple shapes (e.g., narrative jobsites may render as paragraphs OR bullets), require the component to declare a typed discriminated union on its prop interface. The composition layer routes one resolved shape to the matching component branch. No silent suppression on the unsupported branch.
- Update every blueprint under `.claude/workspaces/*/blueprints/` that wires a writer→component path to consume the shared schema. Coverage: `website` (local-business, national-brand, ecommerce), `landing-pages`, `seo` satellite-network, `pitch`.
- Add a migration note describing how a consumer with an existing shape mismatch retires its hand-authored adapter and adopts the canonical contract.

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint owns the advisory Phase Contracts row for writer-to-component build verification; promotion waits on `owner created by issue P-draft-section-shape-alignment` with `Promotion criterion: Runtime owner lands when the section-shape scanner is wired into `framework:verify` and every writer-to-component blueprint inherits the shared shape contract.`

## Non-Goals

- Not redesigning the writer-extractor-component split. Three subroutines stay; the contract between them changes.
- Not introducing a shared component delivery zone or a parallel Astro library. Components stay extracted per project by `design-create-components`; only the shape they declare gets canonicalized.
- Not enumerating every possible shape upfront. The initial vocabulary covers the shapes that today flow through every blueprint, plus an explicit "extend the vocabulary" surface so future content classes register additively without forking the contract.
- Not consolidating writer markdown semantics. The writer keeps emitting markdown with `<!-- section: id -->` markers; the shape contract governs how the extractor projects that markdown into typed data, not how the writer's prose is shaped.
- Not retiring the existing `<!-- METADATA -->` boundary, the `Canonical Role Vocabulary`, or the `composition-v1` schema. The shape contract layers on top of those primitives.
- Not creating a per-component schema duplication path. The shape lives once in the shared module; every component prop interface imports it.
- Not blocking pitch or PBN workspaces if their writer↔component path is different enough that retrofitting is high cost; in that case, document the gap and scope a follow-up.

## Deliverables

1. **Shared shape module** at `.claude/skills/_shared/schemas/section-shape-contract.md` (and a sibling `.claude/skills/_shared/schemas/section-shape-contract.ts` or `.json` schema set if a machine-readable surface is needed) defining the typed shape vocabulary as a discriminated union over `role`. Each shape entry names: the role (`paragraphs`, `bullets`, `cards`, `faq`, `stats`, `process-steps`, `gallery`, `cta`, `related-links`, `child-listing`, `body-prose`), the field schema (e.g., `{ kind: "paragraphs", items: { text: string, lead?: boolean }[] }`), the markdown emission pattern the writer must use to produce it, the extractor projection rule, and the component prop interface required to consume it.
2. **Composition contract extension** at `.claude/skills/design-create-compositions/kit/contracts.md`: every section's `content_atoms[]` entry (or, for non-atom sections, the section itself) MUST declare `shape: "<role>"` referencing the shared vocabulary. The existing `role` and `shape` mentions are tightened from informative to required-with-validation.
3. **Component prop interface contract** at `.claude/skills/design-create-components/kit/contracts.md`: every `comp-section-*` and `comp-block-*` entry in `_component-map.json` declares which `shape` it consumes. Adding a `consumes_shape: "<role>"` field, mandatory for content-rendering components, optional for pure layout/atom components.
4. **Writer emission contract** at `.claude/skills/write-content/kit/contracts.md` and `.claude/skills/write-content/kit/templates.md`: each unit type's section emission documents the markdown patterns that map to each shape via the extractor's projection rule. Writer subroutines emit known patterns; "freeform when in doubt" is replaced with "emit `paragraphs` shape and label the section's intent as `paragraphs`".
5. **Extractor projection contract** at `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`: the existing two-level parser already produces `sections[sectionId] = { blocks: [{ heading, content, shape }] }`. Extend `shape` to be the typed-vocabulary value and add a HALT (`SECTION_SHAPE_MISMATCH`) when the extractor's detected shape diverges from the composition's declared shape for that section.
6. **Build-time verifier** at `.claude/hooks/scripts/scan-section-shape-alignment.ts`, wired into `framework:verify` alongside `scan-skill-shape.ts`. Walks every page data file under `src/data/` after `content-extraction` produces them, cross-checks each section's resolved `shape` against the composition's declared `shape` for that section role, and fails the build with structured paths when they diverge.
7. **Discriminated-union component path**: a documented pattern under the shared schema module showing how a component declares acceptance of multiple shapes (e.g., `consumes_shape: ["paragraphs", "bullets"]`) and how its Astro template branches over the discriminator. Section-suppression on the unsupported branch is replaced by a HALT.
8. **Blueprint sweep** to confirm every blueprint that wires a writer→component path references the shared schema. The blueprint files themselves do not duplicate the schema; they reference the four subroutines listed above, which now require it.
9. **Reference-index** entry pointing at the new shared schema module under `.claude/docs/reference-index.md` and a one-line bullet in `.claude/docs/llm-context.md` Key Rules.
10. **Migration note** in the shared schema module describing how a consumer with a hand-authored shape adapter retires it and adopts the canonical contract.

## Inputs Reviewed

- Seed report: `issues/P-draft-section-shape-alignment.md` (imported).
- `.claude/docs/reference-index.md` — full skill, principle, doc, and schema anchor map.
- `.claude/docs/framework-overview.md` — vocabulary anchoring (blueprint, workspace, skill, subroutine, deliverable, phase, checkpoint).
- `.claude/workflow/skill-shape-contract.md` — durable contract for `SKILL.md`, subroutines, and `handoff.subroutines` semantics; informs how subroutine-owned contracts should be expressed.
- `.claude/skills/write-content/SKILL.md`, `kit/contracts.md`, `kit/templates.md`, `subroutines/prep/extract-unit-specs.md` — writer emission surface. Today emits markdown with `<!-- section: id -->` markers plus `<!-- METADATA -->` boundary; section list comes from the wireframe, content shape per section is implicit.
- `.claude/skills/design-create-components/SKILL.md`, `kit/contracts.md`, `libraries/component-taxonomy.md` — component declaration surface. Today carries `Container + Block Component Pattern`, `Block-First Rule for Custom Pages`, `Content Shape Coverage Contract`, `Paragraph Census`, and an existing `shape` field on blocks but no typed contract that binds extractor shape to component prop interface.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition surface. Today carries `Canonical Role Vocabulary` (`section-intro`, `body-prose`, `callout`, `list-items`, `faq`, `cta`, `related-links`, `child-listing`, `stats`, `process-steps`) as an informative recommendation and notes "Additional roles require vocabulary manifest registration. The same role names should appear as `blocks[].shape` values in extracted data." This is the closest existing primitive to a shape contract — informative today, candidate for promotion to enforced contract.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — extractor surface. Today produces `sections[sectionId] = { blocks: [{ heading, content, shape }] }` with a `shape` field detected from content unit signals (H3 + lists, blockquote + attribution, etc.). The `shape` value is the link the contract must enforce.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — downstream of content-extraction; consumes the data files and renders the components.
- `.claude/skills/_shared/schemas/` — existing schema home (currently holds `media-manifest.md` and `team-data.md`); natural surface for the new shape contract module.
- `.claude/skills/_shared/constants/` — existing constants home (currently holds `section-markers.json` and metadata-boundary tokens); natural surface for the canonical-role enum if the contract needs a JSON-readable constant.
- `.claude/skills/_shared/subroutines/` — common boilerplate, dispatch contract; informs where shared validation steps may register.
- `.claude/hooks/scripts/scan-skill-shape.ts` — existing build-time scanner; precedent for the new shape-alignment scanner.
- `.claude/workspaces/website/blueprints/`, `.claude/workspaces/landing-pages/blueprints/`, `.claude/workspaces/seo/satellite-network/`, `.claude/workspaces/pitch/` — blueprint coverage surface.
- `.claude/skills/write-pbn-content/` — PBN's per-site weaver; an additional writer→component path that must be checked for shape-contract applicability.
- `.claude/skills/_principles/principles-write.md`, `principles-design.md`, `principles-dev.md` — quality-bar anchors for each touched skill category.
- Sibling planning: `issues/P-draft-canonical-business-sections/planning/plan.md` and `planning/CLAUDE.md` — defines two named canonical sections (gallery + service-area-grid). Their data shapes (PhotoManifest[], CountyGroup[]) become two entries in the shape vocabulary this issue defines. No scope overlap, only registration.
- Sibling planning: `issues/P-draft-canonical-geo-source/planning/plan.md` — defines `dataSource: { kind, source, projection, variant? }` for canonical data sources. The shape contract this issue defines is the output-side counterpart to that input-side declaration. Both sides should align (canonical source declares its projected shape; component declares it consumes that shape; build verifier confirms alignment).

## Findings

1. **The framework already names the role vocabulary, but does not bind it to a shape.** `design-create-compositions/kit/contracts.md` lists `section-intro`, `body-prose`, `callout`, `list-items`, `faq`, `cta`, `related-links`, `child-listing`, `stats`, `process-steps` under "Canonical Role Vocabulary" and explicitly says "The same role names should appear as `blocks[].shape` values in extracted data." That note is informative — there is no schema that says "a `list-items` role MUST produce blocks with `shape: list-items` and a specific field structure, or the build fails." Closing that gap is the smallest credible fix.

2. **The extractor already produces a `shape` field but detects it heuristically.** `content-extraction.md` Step 3 says: "Within each section, identify content units using multiple signals: H3 headings (strongest), repeated list structures (3+ similar items), repeated blockquote + attribution patterns, markdown tables, bold-lead paragraph patterns, and numbered sequences. Each content unit is a structured block with optional heading text + body content. Store in `sections` map: `sections[sectionId] = { blocks: [{ heading, content, shape }] }`." The `shape` value is detected, not declared. The component on the other end consumes `shape` implicitly, by Astro template logic that gates on `bullets.length > 0` or similar. When the heuristic detects `paragraphs` but the component expects `bullets`, the section silently suppresses. The fix is to make `shape` a declared contract carried verbatim from composition through extractor to component, with HALT on divergence.

3. **The composition layer already declares what each section is supposed to be.** `composition-v1` and `template-composition-v1` already let each section declare its `content_atoms[]` with `role`. The composition is the right surface to declare the expected shape — the composition's section `role` is the upstream commitment for what shape will arrive. Promoting `role` to a required typed field, paired with a shape vocabulary lookup, makes the composition the authoritative shape declaration.

4. **`design-create-components` does not declare what shape each component consumes.** `_component-map.json` records `astroComponent`, `status`, `source`, `category`, `contentArea` (for intentional prose), and `imageVariant` metadata. There is no field that says "this `comp-section-faq` consumes `faq` shape with `{ question, answer }[]` fields." Adding `consumes_shape` (single role or discriminated-union list of roles) to the map, mandatory for content-rendering components, closes the component side of the contract.

5. **`write-content` does not declare what shape each section emits.** The writer fills wireframe-defined sections with markdown. The section ID maps via composition to a role; the writer's markdown gets parsed; the extractor heuristically picks `shape`. The writer is silent on intent. Making the writer's unit spec carry `expected_shape` per section — derived from the composition's role — closes the writer side of the contract. The unit spec is the natural surface because `extract-unit-specs.md` already constructs it before unit execution.

6. **Verification happens too late today.** The current verification gates run after `content-extraction` and before `page-assembly`, but they verify coverage (paragraph census, section count), not shape alignment. The seed's failure mode is: extractor produces `shape: paragraphs`, composition declares `role: bullets`, component renders `bullets.length === 0 → don't render`. None of the current gates fire. A new gate that cross-checks every section's extractor-resolved shape against the composition-declared role-mapped shape would catch this deterministically.

7. **Multiple legitimate shapes per section is a real case, not an edge case.** Narrative jobsites work as paragraphs in some designs and as bullets in others. Testimonials work as quote-attribution blocks in some designs and as cards in others. The seed's note "the component should accept the shape the writer actually emits" is reasonable; the framework should support it via discriminated-union components. The contract is: the component declares accepted shapes; the composition picks one; the writer emits matching markdown; the extractor projects to the declared shape; verification confirms the chosen one is supported.

8. **The shape contract is workspace-orthogonal.** Every workspace's blueprint that wires writer→component has the same gap: website blueprints, landing-pages, PBN/satellite-network, pitch. The contract must live above the workspace split, in `_shared/schemas/`. Each workspace's blueprint references it through the four subroutines.

9. **The existing `.claude/skills/_shared/schemas/` folder is the natural home.** It already hosts `media-manifest.md` and `team-data.md` — two shape contracts for cross-skill data. Adding `section-shape-contract.md` follows the established pattern and reuses the existing reference-index entry for the schemas folder.

10. **There is a clean precedent in `scan-skill-shape.ts` for build-time shape enforcement.** The framework already has a hook script that walks repo files and reports shape findings. A sibling `scan-section-shape-alignment.ts` follows the same pattern: deterministic, build-blocking when run with `--strict`, surfaced through `framework:verify`. No new infrastructure required.

11. **`P-draft-canonical-business-sections` (sibling) is the consumer, not the contract author.** That issue defines two named sections with their own bespoke shapes (`PhotoManifest[]` for gallery, `CountyGroup[]` for grid). Those two shapes become entries in the shape vocabulary this issue defines. The sibling's reference templates cite the shared contract; this issue's shape contract enumerates the gallery and grid roles. No scope overlap.

12. **PBN/satellite-network writer (`write-pbn-content`) has a different content flow.** Its per-page output is markdown but the consumer is `dev-build-astro` running with a different mockup analysis path. Confirm whether `phases/content-extraction.md` is shared with the PBN path or whether the PBN path has its own extractor. If shared, the contract automatically covers PBN. If not, the PBN extractor must also conform — and the sweep must explicitly check.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint carries an advisory row for writer-to-component build verification with `reason_blocking_not_owned: owner created by issue P-draft-section-shape-alignment. Promotion criterion: Runtime owner lands when the section-shape scanner is wired into `framework:verify` and every writer-to-component blueprint inherits the shared shape contract.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Decision Framing

Five real forks to resolve in synthesis:

1. **What is the canonical shape vocabulary surface — markdown doc, TypeScript module, JSON schema, or all three?**
   Option A: Markdown doc only at `_shared/schemas/section-shape-contract.md`, human-readable, no machine validation.
   Option B: Markdown doc + machine-readable JSON Schema (`section-shape-contract.schema.json`) for the verifier to load.
   Option C: Markdown doc + TypeScript module exporting Zod or `as const` types that both the verifier and dev-build-astro's TypeScript path consume directly.
   Recommend **C**: TypeScript module + markdown doc. The framework already ships TypeScript hooks and scripts (`scan-skill-shape.ts`, hooks under `.claude/hooks/`); the verifier and the data-file types both benefit from a shared TS module. Option A leaves the verifier as string-matching only and ducks the typed-contract spirit of the seed. Option B duplicates the contract (markdown + JSON) and forces sync. Option C keeps the contract in one machine-readable place plus a human-readable mirror.

2. **Where does the `consumes_shape` declaration live on the component side — `_component-map.json`, the composition itself, or per-component Astro template metadata?**
   Option A: `_component-map.json` carries `consumes_shape` per component; the composition validator and build verifier cross-check it against the composition's declared role.
   Option B: The composition carries the shape declaration; the component template just receives whatever the composition declared.
   Option C: The component Astro template self-declares via a `// @shape: faq` header or a typed prop interface; tooling parses Astro to discover.
   Recommend **A**: declaration on `_component-map.json`. A keeps the contract on the existing source-of-truth artifact for component metadata. B leaves components free to drift from what the composition says. C couples the contract to Astro parsing, which the framework today avoids — the dev skill consumes the map, not the templates.

3. **What is the verifier's failure surface — HALT, WARN, or both with a strict flag?**
   Option A: HALT on every shape mismatch. No flag, no escape.
   Option B: HALT only with `--strict`; WARN by default during development; CI runs strict.
   Option C: HALT in `framework:verify`; WARN inline during page-extraction; either surface fails the build.
   Recommend **C**: HALT in `framework:verify`, WARN inline. The seed's actual failure mode is silent — any visible feedback during page-extraction recovers most failures during local development without blocking iteration. The `framework:verify` gate fails the build deterministically, so CI catches anything that slipped through. The existing scanner pattern (`scan-skill-shape.ts`) already follows this posture.

4. **How does the discriminated-union (multi-shape component) declaration work, and when do consumers reach for it?**
   Option A: `consumes_shape` is always a single role; if a section needs flexibility, the framework defines a new union role (e.g., `narrative-or-bullets`).
   Option B: `consumes_shape` is always an array; single-shape components have a one-element array. The component template branches over the discriminator.
   Recommend **B**: array-always. A inflates the role vocabulary every time a component wants flexibility and hides intent — there is no semantic difference between `narrative-or-bullets` and `[paragraphs, bullets]`. B keeps the role vocabulary atomic and pushes flexibility into the component, where it belongs. Most components have a single-element array; the multi-shape exception is visible and auditable. The seed's recommendation 5 explicitly endorses this path.

5. **What is the migration posture for already-shipped consumer projects with shape mismatches today?**
   Option A: New verifier HALTs on every existing mismatch; consumers must fix before next build.
   Option B: Phased: new projects start with HALT; existing projects get WARN until a flag is flipped per project; framework ships a one-shot diagnostic script that lists every mismatch.
   Option C: Verifier ships behind a feature flag, default off; opt-in per project; off-by-default for one release cycle; then default on.
   Recommend **B**: phased with diagnostic. A risks breaking every active consumer build. C delays the fix the seed explicitly asked for. B closes the gap for new builds, surfaces the existing breakage immediately via the diagnostic, and gives active projects a clear, time-bounded migration path.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Workstreams

### Workstream 1 — Shared Shape Vocabulary Module

- Create `.claude/skills/_shared/schemas/section-shape-contract.md` defining the typed shape vocabulary. Each entry: `role` (canonical name from the existing role vocabulary), `field schema` (typed shape), `writer markdown pattern` (what the writer emits to produce this shape), `extractor projection rule` (how `content-extraction.md` projects markdown to the typed shape), `component prop interface` (what `consumes_shape: "<role>"` components must accept), `verifier checks`.
- Create the sibling machine-readable surface: `.claude/skills/_shared/schemas/section-shape-contract.ts` exporting the typed vocabulary as TS types plus an `as const` discriminated union the verifier and dev-build-astro both import. (Or a JSON schema, per fork 1 resolution.)
- Initial role set: `paragraphs`, `bullets`, `cards`, `faq`, `stats`, `process-steps`, `gallery`, `cta`, `related-links`, `child-listing`, `body-prose`, plus the two canonical-business-sections additions (`client-gallery`, `service-area-grid`) when that sibling lands.
- Document the "extending the vocabulary" surface: a new role registers by adding an entry to this module; no other surface forks.
- Cross-reference the existing `Canonical Role Vocabulary` in `design-create-compositions/kit/contracts.md` — that surface now points at this module as the source of truth, demoting itself to a navigation reference.

### Workstream 2 — Composition Side Binding

- Promote `role` from informative to required-with-validation in `design-create-compositions/kit/contracts.md`. Every `content_atoms[]` entry MUST carry `role: "<canonical>"`; for non-atom sections (legacy), the section itself declares `shape: "<canonical>"` (matching the new `_component-map.json` field).
- Update `design-create-compositions/subroutines/finalize/composition-validator.md` to HALT with `SECTION_SHAPE_UNDECLARED` when any content-rendering section lacks a declared role/shape. Atom-mode sections inherit from `content_atoms[]` declarations; legacy non-atom sections declare directly.
- Composition-side HALTs already exist (`Validation Rules` 1-12); this issue adds rules 13-14: every content-rendering section must declare a shape, and every declared shape must reference a role in the shared vocabulary.

### Workstream 3 — Component Side Binding

- Extend `_component-map.json` schema (`design-create-components/kit/contracts.md` § `_component-map.json Schema`) with a `consumes_shape` field on every `comp-section-*` and `comp-block-*` entry. Field type: `string | string[]` where single-element arrays are the canonical form (per fork 4 resolution). Optional for pure layout/atom/navigation components.
- Update `design-create-components/subroutines/analysis/gap-analysis.md` to require `consumes_shape` discovery from the chosen variant HTML and content shape signals. Gap-analysis output already carries `shape` signals; tighten to require a typed-vocabulary value.
- Add HALT `COMPONENT_SHAPE_UNDECLARED` to `verify-mockup-fidelity.js` (or its TS equivalent) when a content-rendering component lacks `consumes_shape`.
- Update the component spec format documentation in `kit/contracts.md` to show `consumes_shape` examples.

### Workstream 4 — Writer Side Binding

- Update `write-content/kit/contracts.md` to declare that each unit spec MUST carry per-section `expected_shape` derived from the composition's role declaration. The unit spec is constructed in `prep/extract-unit-specs.md`; that subroutine reads the composition (already pulled into the unit spec for SEO targeting) and writes `expected_shape` per section.
- Update `write-content/kit/templates.md` to document the writer's emission patterns per shape (the markdown pattern that produces each typed shape after extractor projection). The patterns are the contract: write H3 + `<ul>` to produce `bullets`; write H3 + paragraphs to produce `cards`; write H2 + free paragraphs to produce `paragraphs`; etc.
- Update each `write-content/subroutines/units/*` subroutine to respect `expected_shape` when writing a section: if the composition declared `bullets` and the writer is filling in narrative paragraphs, the writer either reshapes the content to bullets or escalates a HALT to the unit-writing log instead of emitting paragraphs into a bullets slot.
- Subroutines under `write-content/subroutines/structure/paragraph-validation.md` may need to add a "shape validation" sibling; defer that decision to implementation.

### Workstream 5 — Extractor Side Binding

- Update `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 ("Parse Markdown Sections (Two-Level)") to project each content unit's markdown signals into a typed shape from the shared vocabulary. The existing heuristic detection becomes a projection rule explicitly named in the shape module.
- Add the cross-check: after projecting a section's blocks into typed shape, compare against the composition's declared `role`/`shape` for that section. On divergence, HALT with `SECTION_SHAPE_MISMATCH: [page]/[sectionId] declared=[role] detected=[shape]`. Conditional sections (composition `conditional: true`) skip with WARN on absence; non-conditional sections HALT on mismatch.
- Update the existing `Block Detection Gap Warning` to escalate to HALT when the gap is between a declared-non-prose role and detected paragraphs (the seed's exact failure mode).

### Workstream 6 — Build-Time Verifier

- Create `.claude/hooks/scripts/scan-section-shape-alignment.ts` modeled on `scan-skill-shape.ts`. Inputs: composition JSONs under `composition_maps_path`, per-page data files under `src/data/`, the shape module from `_shared/schemas/section-shape-contract.ts`. Output: per-section pass/fail with structured paths.
- Wire into `framework:verify` via a new `bun run sections:scan` script in `package.json`.
- Phased posture: HALT under `--strict` (default in `framework:verify`); WARN otherwise.
- One-shot diagnostic mode (`--report`): list every existing mismatch across the active workspace without failing — for migrating consumer projects.

### Workstream 7 — Discriminated-Union Component Support

- Document the multi-shape pattern in the shape contract module: a component declares `consumes_shape: ["paragraphs", "bullets"]`, the composition picks one, the writer emits the matching markdown pattern, the extractor projects to the declared shape, the component template branches.
- Document an Astro template branching pattern (e.g., `{shape === "paragraphs" ? <Paragraphs ... /> : <Bullets ... />}`) as the canonical example. Keep the framework agnostic about which component framework consumers use; the pattern's intent is what travels.

### Workstream 8 — Blueprint Sweep

- Walk every blueprint under `.claude/workspaces/*/blueprints/*.yaml`. Confirm that every blueprint with a writer→component path uses the four subroutines and inherits the shape contract.
- For PBN/satellite-network: confirm whether `write-pbn-content` and the PBN page-assembly path consume the same `dev-build-astro/subroutines/phases/content-extraction.md` or a different extractor. If different, add a parallel binding or document the gap.
- For pitch: confirm whether `write-draft-pitch-copy` and the pitch render path go through `dev-build-astro` or a different path (Hyperframes integration). If different, document the gap; pitch may be deferred to a follow-up.

### Workstream 9 — Reference Index, llm-context, Migration

- Add `.claude/skills/_shared/schemas/section-shape-contract.md` (and `.ts`/`.json`) to `.claude/docs/reference-index.md` Shared table.
- Add a Key Rules bullet to `.claude/docs/llm-context.md` naming the shape contract and the HALT codes (`SECTION_SHAPE_UNDECLARED`, `SECTION_SHAPE_MISMATCH`, `COMPONENT_SHAPE_UNDECLARED`).
- Migration note inside the shape contract module: how a consumer with a hand-authored adapter (e.g., the seed's "30-line component change" patch) retires the adapter, picks the canonical shape, and re-runs the build to confirm.

## Dependencies

- **No hard dependency on `P-draft-canonical-business-sections`**: that sibling defines two named sections whose shapes will register against this contract once it lands. Coordination only.
- **No hard dependency on `P-draft-canonical-geo-source`**: that sibling defines `dataSource: { kind, source, projection, variant? }` for canonical data sources. This issue's shape contract is the output-side counterpart; both sides should land independently and align at the data-file layer.
- **Coordination with `P-draft-section-markdown-piping`** (sibling in `issues/`): if that issue redesigns how markdown flows from writer to extractor, the shape contract's "writer markdown pattern" surface in the shape module must align. Read sibling and coordinate during synthesis.
- **No schema-version bump on `composition-v1` or `component-map-v1`.** Both gain additive optional fields. Backward compatibility preserved.
- **Workspace coverage:** website (local-business, national-brand, ecommerce), landing-pages, seo (satellite-network), and pitch. Pitch may be deferred if its render path diverges from `dev-build-astro`.

## Detailed Checklist

### Shared Shape Vocabulary Module

- [ ] Create `.claude/skills/_shared/schemas/section-shape-contract.md` with the typed vocabulary, writer markdown patterns, extractor projection rules, component prop interfaces, and verifier checks.
- [ ] Create the sibling machine-readable surface (TS module or JSON Schema, per fork 1 resolution) at `.claude/skills/_shared/schemas/section-shape-contract.<ts|schema.json>`.
- [ ] Enumerate the initial role set: `paragraphs`, `bullets`, `cards`, `faq`, `stats`, `process-steps`, `gallery`, `cta`, `related-links`, `child-listing`, `body-prose`.
- [ ] Document the "extending the vocabulary" surface as one additive operation on this module.
- [ ] Cross-reference `design-create-compositions/kit/contracts.md` Canonical Role Vocabulary section to point at this module as the source of truth.

### Composition Side

- [ ] Promote `role` from informative to required in `design-create-compositions/kit/contracts.md` for every content-rendering section's `content_atoms[]`.
- [ ] For legacy non-atom sections, add a top-level `shape: "<canonical>"` field declaration.
- [ ] Add HALT `SECTION_SHAPE_UNDECLARED` to `design-create-compositions/subroutines/finalize/composition-validator.md`.
- [ ] Add Validation Rule 13: every content-rendering section must declare a shape.
- [ ] Add Validation Rule 14: every declared shape must reference a role in the shared vocabulary.

### Component Side

- [ ] Extend `_component-map.json` schema in `design-create-components/kit/contracts.md` with `consumes_shape: string | string[]` on every `comp-section-*` and `comp-block-*` entry.
- [ ] Update `design-create-components/subroutines/analysis/gap-analysis.md` to require `consumes_shape` discovery and emit it in the gap table.
- [ ] Add HALT `COMPONENT_SHAPE_UNDECLARED` to the component-verifier path (`verify-mockup-fidelity.js` or its TS equivalent).
- [ ] Document `consumes_shape` examples in the component spec format documentation.
- [ ] Update component build to write `consumes_shape` into `_component-map.json` during component construction.

### Writer Side

- [ ] Update `write-content/kit/contracts.md` to require `expected_shape` per section in the unit spec.
- [ ] Update `write-content/subroutines/prep/extract-unit-specs.md` to derive `expected_shape` from the composition's declared role/shape and embed in the unit spec.
- [ ] Update `write-content/kit/templates.md` to document the writer's markdown patterns per shape.
- [ ] Update every `write-content/subroutines/units/*` subroutine to respect `expected_shape` when filling sections.
- [ ] Confirm that the existing `<!-- METADATA -->` boundary and `<!-- section: id -->` markers stay unchanged.

### Extractor Side

- [ ] Update `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 to project content units into the typed shape vocabulary.
- [ ] Add the cross-check: compare extractor-resolved shape against composition-declared role/shape. HALT on divergence with `SECTION_SHAPE_MISMATCH`.
- [ ] Escalate the existing `Block Detection Gap Warning` to HALT when the gap is between a declared-non-prose role and detected paragraphs.
- [ ] Confirm conditional-section behavior: skip with WARN on absence; HALT on mismatch when present.

### Build-Time Verifier

- [ ] Create `.claude/hooks/scripts/scan-section-shape-alignment.ts` modeled on `scan-skill-shape.ts`.
- [ ] Inputs: composition JSONs, per-page data files under `src/data/`, shape module from `_shared/schemas/`.
- [ ] Outputs: per-section pass/fail with structured paths.
- [ ] Add `bun run sections:scan` to `package.json` scripts.
- [ ] Wire into `framework:verify` alongside `skills:scan`.
- [ ] Implement strict-mode HALT and default WARN posture.
- [ ] Implement one-shot diagnostic mode (`--report`) for migration.

### Discriminated-Union Component Support

- [ ] Document the multi-shape pattern in the shape contract module.
- [ ] Document the Astro template branching pattern as the canonical example.
- [ ] Confirm verification path treats array-form `consumes_shape` correctly.

### Blueprint Sweep

- [ ] List every blueprint under `.claude/workspaces/*/blueprints/*.yaml`.
- [ ] For each blueprint with a writer→component path, confirm the four subroutines are wired and the shape contract is inherited.
- [ ] For `write-pbn-content` and the PBN page-assembly path: confirm shared extractor or document divergence.
- [ ] For pitch (`write-draft-pitch-copy` + Hyperframes integration): confirm shared extractor or document divergence; possibly defer.

### Reference Index, llm-context, Migration

- [ ] Add `.claude/skills/_shared/schemas/section-shape-contract.md` (and the machine-readable sibling) to `.claude/docs/reference-index.md` Shared table.
- [ ] Add a Key Rules bullet to `.claude/docs/llm-context.md` naming the shape contract and the new HALT codes.
- [ ] Migration note inside the shape contract module covering the consumer-side adapter retirement flow.

### Verification

- [ ] Dry-run fixture: writer emits `paragraphs`, composition declares `bullets`, extractor halts with `SECTION_SHAPE_MISMATCH`.
- [ ] Dry-run fixture: writer emits aligned shape, build passes, page renders the section.
- [ ] Dry-run fixture: composition omits role declaration, composition-validator halts with `SECTION_SHAPE_UNDECLARED`.
- [ ] Dry-run fixture: component declares `consumes_shape: ["paragraphs", "bullets"]`, composition picks `paragraphs`, build passes; composition picks `bullets`, build passes; composition picks `cards`, build halts.
- [ ] Dry-run fixture: legacy project without `consumes_shape` on `_component-map.json`. Default WARN posture surfaces every mismatch; `--strict` HALTs.
- [ ] Run `bun run skills:scan --json`, `bun run sections:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

### Regression

- [ ] Confirm existing composition-validator gates (Rules 1-12) still fire.
- [ ] Confirm existing `Paragraph Census` HALT (`CONTENT_CENSUS_FAILED`) still fires.
- [ ] Confirm existing `Block Detection Gap Warning` continues to fire for the non-escalated cases.
- [ ] Confirm existing E-commerce Coverage Contract (`ECOMMERCE_COVERAGE_FAILED`) and Navigation Coverage Contract (`NAV_COVERAGE_FAILED`) still fire.
- [ ] Confirm `_navigation-spec.json` production unchanged.
- [ ] Confirm sibling `P-draft-canonical-business-sections` reference templates register their two shapes against this contract without collision.
- [ ] Confirm sibling `P-draft-canonical-geo-source` data-source declarations align with this contract's component-side `consumes_shape` declarations.

## Acceptance Criteria

- A blueprint run where the writer emits a shape misaligned with the composition's declared role fails the build with `SECTION_SHAPE_MISMATCH` and a structured path to the offending section, not a silent section suppression at render time.
- A blueprint run where every section's writer emission, composition declaration, and component prop interface align renders every authored section.
- Every blueprint that wires a writer→component path inherits the shape contract through the four shared subroutines.
- The typed shape vocabulary is defined exactly once in `.claude/skills/_shared/schemas/section-shape-contract.<md|ts|json>` and referenced everywhere else.
- The build-time verifier is wired into `framework:verify` and runs deterministically.
- Discriminated-union components (multi-shape consumers) declare their shape array, the composition picks one, and the build verifier confirms the chosen shape is in the accepted set.
- Existing consumers with shape mismatches get a clear, time-bounded migration via the diagnostic report mode.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Done Means

The merge ships the shared shape vocabulary module, the composition-side and component-side binding contracts, the writer-side `expected_shape` flow, the extractor-side projection-and-HALT, the build-time verifier, the discriminated-union pattern, the blueprint sweep, and the reference-index + llm-context + migration documentation — and the fixture dry-runs above pass.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint, writer-to-component build verification, `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md` — writer skill entrypoint; `kit/contracts.md` and `kit/templates.md` host the writer-side binding.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — unit-spec construction surface; embeds `expected_shape`.
- `.claude/skills/write-content/subroutines/units/*` — per-unit writer subroutines that respect `expected_shape`.
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` — existing validation surface; potential sibling for shape validation.
- `.claude/skills/design-create-components/SKILL.md` — component skill entrypoint.
- `.claude/skills/design-create-components/kit/contracts.md` — `_component-map.json` schema, gap-analysis schema; hosts `consumes_shape` field addition.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — discovers `consumes_shape` during gap analysis.
- `.claude/skills/design-create-components/scripts/` — `verify-mockup-fidelity.js` (or TS equivalent) sibling for `COMPONENT_SHAPE_UNDECLARED`.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition-v1 schema, Canonical Role Vocabulary surface; hosts the role-to-shape promotion.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — adds `SECTION_SHAPE_UNDECLARED`.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — extractor projection and HALT surface.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — downstream consumer; confirms shape flow into Astro templates.
- `.claude/skills/_shared/schemas/` — home of the new shape contract module.
- `.claude/skills/_shared/constants/section-markers.json` — existing canonical section-marker constants; reference for canonical-role enum if needed.
- `.claude/skills/_shared/subroutines/` — common boilerplate; potential home for shared validation step.
- `.claude/skills/write-pbn-content/` — PBN writer; sweep candidate.

### Documentation

- `.claude/docs/reference-index.md` — Shared table addition for the new shape contract module.
- `.claude/docs/llm-context.md` — Key Rules bullet naming the shape contract and HALT codes.
- `.claude/docs/framework-overview.md` — vocabulary anchoring (workspace, blueprint, skill, subroutine).
- `.claude/docs/validation.md` — validation layers documentation; the new scanner registers here.
- `.claude/docs/phase-lifecycle.md` — content-quality phase context.
- `.claude/docs/concepts.md` — framework concepts; shape contract becomes one.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — durable contract for `SKILL.md` and subroutines; this issue's contract is a sibling shape contract for content data.
- `.claude/workspaces/website/blueprints/` — local-business, national-brand, ecommerce blueprints (sweep).
- `.claude/workspaces/landing-pages/blueprints/` — landing-page blueprints (sweep).
- `.claude/workspaces/seo/satellite-network/` — PBN blueprint and config (sweep).
- `.claude/workspaces/pitch/` — pitch workspace (sweep; possibly deferred).

### Principles

- `.claude/skills/_principles/principles-write.md` — writer quality bar.
- `.claude/skills/_principles/principles-design.md` — design quality bar.
- `.claude/skills/_principles/principles-dev.md` — Simplicity is Maintainability; informs the shape contract's minimal-additive shape.

### Root Artifacts

- `package.json` — adds `bun run sections:scan`; wired into `framework:verify`.
- `.claude/hooks/scripts/scan-skill-shape.ts` — precedent for the new scanner shape.
- `.claude/hooks/scripts/` — home of the new `scan-section-shape-alignment.ts`.
- `tsconfig.hooks.json`, `tsconfig.skills.json` — TS configs that will type-check the new TS module and scanner.

## Doc/Code Tensions

None observed during the planning grounding pass. The existing `Canonical Role Vocabulary` in `design-create-compositions/kit/contracts.md` is informative; promoting it to enforced contract is the change, not a contradiction. The existing `shape` field on extractor blocks is heuristic-detected; binding it to the shared vocabulary is the change.

## Addendum Log

- 2026-05-20: Initial planning brief seeded from `issues/P-draft-section-shape-alignment.md`. Slug used as imported (`section-shape-alignment`, 3 words). User intent expanded explicitly: fix in the entire framework all blueprints, not just local-business website. Five real forks identified for synthesis: shape vocabulary surface (Workstream 1), component-side `consumes_shape` location (Workstream 3), verifier failure surface (Workstream 6), discriminated-union pattern (Workstream 7), migration posture (Workstream 6 + 9).

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

