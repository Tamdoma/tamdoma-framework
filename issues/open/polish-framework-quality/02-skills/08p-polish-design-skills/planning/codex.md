# Position

Codex recommends a conservative, contract-first polish pass across the six `design-*` skills, with the design pipeline treated as a chain whose most fragile boundaries are component-map semantics, canonical local-business sections, image slot determinism, and downstream Astro consumption. The live design inventory contains the exact six leaf targets named by the brief: `design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-bootstrap-image-slots`, and `design-pick-from-pool`. `.claude/docs/reference-index.md`

The plan should keep the existing behavior-preserving split: Part II polish for agent-facing Markdown and Part I polish for verifier scripts, but only after each file is classified as free prose, contract prose, validator source, or emission-adjacent template. The quality standard freezes machine-parsed text, test assertions, schema keys, halt codes, file paths, locked template blocks, and any string a validator or hook matches. `.claude/docs/quality-standards.md`

The highest-risk surface is `design-create-components`, because `kit/contracts.md` carries the parsed Local-Business Coverage Contract marker, component IDs, halt strings, `markdownFields`, `requiresImage`, `image` versus `images[]`, `consumes_shape`, and `component-map-v1` rules that downstream dev and hook surfaces consume. `.claude/skills/design-create-components/kit/contracts.md`

The current verifier scripts already use the contract file and fixtures as parity instruments: local-business coverage parses the contract marker and table, markdown-field coverage asserts positive and negative component-map behavior, and canonical-section coherence checks canonical data-source variants, path safety, media presence, links, and framing fields. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`; `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`; `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`

The downstream build path makes these design contracts runtime-relevant rather than decorative: `dev-build-astro` reads `_component-map.json` for `requiresImage`, `imageTreatment`, `markdownFields`, `consumes_shape`, and image-prop wiring behavior, then blocks on missing image sources or markdown helper mismatches. `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

The implementation plan should therefore bias toward selective edits rather than an even sweep. Files with prose duplication, unclear step wording, stale discoverability language, or obvious Part II issues are good candidates. Files that generate bytes, define template examples, or serve as fixture oracle text should be touched only when the implementer can prove byte-identical output or assertion-preserving behavior.

# Recommended Direction

Run this leaf as four ordered workstreams.

1. Inventory and freeze map

Create a per-file classification before editing: `SKILL.md`, subroutines, quickrefs, libraries, scripts, schemas, deterministic generators, and kit templates. Mark frozen tokens for contract tables, halt codes, schema values, generated filenames, manifest fields, canonical component IDs, `markdownFields`, `requiresImage`, `image`/`images[]`, `dataSource`, and section role vocabulary. This should include the three package runners that are wired into `framework:verify`. `package.json`

2. Prose polish

Apply Part II to `SKILL.md`, quickrefs, subroutines, and explanatory libraries where the language is agent-facing. Prefer direct imperative steps, fewer duplicated warnings, one term per concept, and clearer stop conditions. Do not touch frontmatter except `description`, and do not rewrite contract-bearing examples unless the exact token-freeze map says the changed words are free prose. `.claude/docs/quality-standards.md`

3. Script polish

Apply Part I only where it reduces complexity without changing fixture semantics. The best candidates are local helper naming, duplicated fixture assertion structure, and small pure-function cleanup in the three design runners. Keep fixture expected values, thrown halt messages, parser markers, and console pass strings stable unless the implementation plan explicitly records why a string is not machine-parsed. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`; `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`; `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`

4. Verification and parity proof

Require `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage`, `bun run test:canonical-section-coherence`, and `bun run skills:scan` as the minimum leaf gate. If any emission-adjacent template changes, add a byte-identical fixture-build proof for that specific template; otherwise leave templates untouched and record the rationale. `package.json`

# Risks

- Contract drift risk is high because the design component contracts are consumed after the design phase by Astro build verification, image prop wiring, markdown rendering checks, and section-shape alignment. `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`; `.claude/hooks/scripts/scan-section-shape-alignment.ts`
- Over-polishing risk is real in `design-create-components/kit/contracts.md`; it looks like documentation, but the local-business verifier parses a marker and table directly from it. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`
- Template risk is higher than normal because the brief explicitly requires byte-identical output proof for emission-adjacent templates, and several design folders contain templates or deterministic generators rather than only prose. `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`; `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs`; `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs`
- Discoverability risk is moderate: improving descriptions can help routing, but broad frontmatter churn would violate the brief's narrow exemption and create avoidable registry noise. `.claude/docs/reference-index.md`
- JavaScript-to-TypeScript conversion should not be a default. `verify-canonical-section-coherence-fixtures.js` is in a package script as a Node runner, so conversion earns its keep only if it reduces clear maintenance risk and preserves the package command contract. `package.json`

# Simpler Alternative

If implementation time is tight, skip all emission-adjacent templates and deterministic generator rewrites. Polish only the six `SKILL.md` files, clearly duplicated subroutine prose, and the three named verifier scripts where the change is obviously assertion-preserving. This still satisfies the main intent because the leaf's acceptance criteria are behavior preservation, green design runners, frozen contract strings, and parity notes per changed file.

# Checklist

- [ ] Build the file classification inventory for all non-fixture files under the six design skill roots.
- [ ] Record frozen-token maps before editing `design-create-components/kit/contracts.md`, canonical-section libraries, schemas, scripts, and kit templates.
- [ ] Apply Part II prose polish to the six `SKILL.md` files, preserving skill names, tools, output type, workspace, schema-like fields, subroutine IDs, and non-description frontmatter.
- [ ] Apply Part II prose polish to selected quickrefs, subroutines, and explanatory libraries only where wording defects are visible and behavior is unaffected.
- [ ] Apply Part I script polish only to the three named design runners unless implementation finds a directly coupled helper inside the same skill root.
- [ ] Leave fixture corpora untouched except for verifier-required parity evidence explicitly approved by the implementation plan.
- [ ] Leave emission-adjacent templates untouched unless the implementation can prove byte-identical generated output for the touched path.
- [ ] Run `bun run test:local-business-coverage`.
- [ ] Run `bun run test:markdown-field-coverage`.
- [ ] Run `bun run test:canonical-section-coherence`.
- [ ] Run `bun run skills:scan`.
- [ ] Run frozen-token grep/diff checks over contract strings, halt codes, schema values, component IDs, and canonical-section names.
- [ ] Add a parity note for every changed file, naming the runner, grep proof, or byte-identical output proof that protects behavior.
- [ ] Record deferred findings instead of fixing any root-cause behavior issue discovered outside the polish scope.

## Rebuttal Addendum

Claude's independent position improves the planning brief by making the freeze map more concrete. I agree that synthesis should carry forward the cross-leaf token inventory for `component-map-v1`, `markdownFields`, `requiresImage`, `image`/`images[]`, `consumes_shape`, canonical local-business component IDs, canonical data-source projection names, halt codes, and the Tailwind preview CDN pin. Those tokens are not just design-skill prose; downstream Astro and hook surfaces consume them. `.claude/skills/design-create-components/kit/contracts.md`; `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`; `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`; `.claude/hooks/scripts/scan-section-shape-alignment.ts`

I also agree with Claude's default on emission-adjacent templates: leave them untouched unless a specific edit has a byte-identical output proof. That is stronger than "polish if easy" and fits the brief's locked template decision, because template comments and whitespace can become emitted bytes. `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`; `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`

The stale-reference and duplicate-heading findings are good candidates, but they should stay framed as evidence-backed prose repairs rather than broad cleanup. The mockup contract reference to nonexistent `SKILL.md:426-438`, the compositions "Step 2.5" mismatch, and duplicate `## Subroutine Execution Contract` headings should be changed only after local grep evidence and `skills:scan` verify the affected skill shape. `.claude/skills/design-create-mockup/kit/contracts.md`; `.claude/skills/design-create-compositions/SKILL.md`; `.claude/skills/design-create-design-system/SKILL.md`; `package.json`

My main scope objection is to making shared helper extraction across `verify-local-business-coverage.ts` and `verify-ecommerce-coverage.ts` a default workstream. The duplication is real, but `package.json` and `framework:verify` register `test:local-business-coverage`, `test:markdown-field-coverage`, and `test:canonical-section-coherence`; they do not register an ecommerce coverage package gate. If implementation touches the ecommerce verifier while extracting a helper, it must run the ecommerce script directly as an extra parity command and record that it is outside the brief's mandatory gate set. Otherwise, leave that extraction as a deferred finding instead of expanding the verification surface. `package.json`; `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`; `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`

The ecommerce coverage wiring gap should likewise be treated carefully. It is a valid planning note that `verify-ecommerce-coverage.ts` exists without a package script, but wiring it into `framework:verify` would create a new blocking failure surface and exceed this behavior-preserving polish leaf. Synthesis should record it as a deferred gate-registration question, not as implementation scope for this issue. `package.json`; `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`

One citation correction matters before synthesis: Claude's position names several `dev-build-astro/phases/...` paths, while the live files are under `dev-build-astro/subroutines/phases/...`. The substance is right, but the synthesized plan should use the live paths so implementation and later review can grep them exactly. `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`

I agree that replacing `design-pick-from-pool/scripts/schema-validator.mjs` with Ajv is not part of this leaf. Even though Ajv is already a project dependency, replacement would change parser ownership and likely error-message behavior, so it belongs in deferred findings unless a future issue explicitly targets schema validation implementation. `package.json`; `.claude/skills/design-pick-from-pool/scripts/schema-validator.mjs`

Net: the merged plan should adopt Claude's stronger freeze map, stale-reference list, and leave-templates-untouched decision, while keeping Codex's conservative boundary around package gates, ecommerce verifier scope, and behavioral validator rewrites.

### Rebuttal Of Rebuttal

This second-round note exists only because the operator explicitly requested deeper debate. It should inform synthesis, not reset the normal one-rebuttal lifecycle or create another required response round.

Claude's pushback on per-token consumer mapping is correct. The synthesized plan should not stop at token categories; it should name the consumer file for each frozen token family so implementation can grep the exact contract before and after edits. That means pairing `markdownFields` with component build and architecture verification, `requiresImage` with image-prop wiring, `consumes_shape` with the section-shape hook, `county-grouped-cities` and `CANONICAL_VARIANT_UNKNOWN` with canonical data-source consumers, and the Tailwind preview CDN pin with both design templates and the Astro Tailwind integration note. `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`; `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`; `.claude/hooks/scripts/scan-section-shape-alignment.ts`; `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`

Claude's skipped-file point is also correct. My selective-edit wording needs one synthesis-time refinement: every in-scope non-fixture file should receive a disposition, even when untouched. That can be a short `conforms`, `touched with parity proof`, or `deferred finding` note, rather than a mandate to edit every file. This fits the brief's "conform or carry justifications" done state without turning the work into blanket churn. `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/planning/plan.md`; `.claude/docs/quality-standards.md`

On ecommerce coverage, I partly accept Claude's correction and keep one boundary. If implementation extracts a shared helper from `verify-local-business-coverage.ts` and that helper would otherwise leave duplicated private copies in `verify-ecommerce-coverage.ts`, then the ecommerce verifier should be in the touched-file parity set and run directly with `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`. That is a better DRY-preserving plan than extracting for only one side of the duplication. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`; `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`

The boundary is package-gate scope: direct ecommerce verifier parity is acceptable when the file is touched, but registering a new `package.json` script or adding it to `framework:verify` remains out of scope for this behavior-preserving polish leaf. `package.json` wires `test:local-business-coverage`, `test:markdown-field-coverage`, and `test:canonical-section-coherence`, but not ecommerce coverage, so gate registration should stay a deferred finding unless a future issue explicitly approves that new failure surface. `package.json`

I also agree with Claude's small-to-hot sequencing as an implementation convenience, with one caveat: it should be guidance, not an acceptance dependency. Starting with `design-pick-from-pool` and `design-bootstrap-image-slots` can bank low-risk polish, while `design-create-compositions` should remain late because canonical data-source, halt-code, and Gate-number prose has more cross-leaf coupling. `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`; `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`

Final synthesis recommendation after the extra round: merge Claude's three refinements into the plan, but phrase them as bounded preservation mechanics: per-token consumer map, per-file disposition notes, and ecommerce direct parity only if touched. Do not add package gate wiring, schema-validator replacement, template edits, or another rebuttal requirement.

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and live codebase grounding only; peer consultant file intentionally not read.
- Codex rebuttal addendum written against Claude's independent planning position; Claude rebuttal addendum intentionally not read.
- Operator-requested Codex rebuttal-of-rebuttal added against Claude's rebuttal addendum; no lifecycle transition made because the leaf remains in `P-synth`.
