# Position

Codex recommends implementing this leaf as a preservation-first polish pass, with the synthesized planning brief treated as the real execution source because the implementation brief is still scaffold text. The live lifecycle state is `I-draft`, so this position should guide implementation synthesis rather than edit production surfaces yet. `issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/planning/plan.md`

The safest implementation shape is four ordered passes: freeze the cross-skill contracts, extract the duplicated verifier helpers inside `design-create-components/scripts/`, polish prose in small-to-hot order, then prove parity with the existing design runners plus the direct ecommerce verifier run. The repo already wires `test:local-business-coverage`, `test:markdown-field-coverage`, and `test:canonical-section-coherence` into `package.json` and `framework:verify`; `verify-ecommerce-coverage.ts` exists beside the wired component verifiers but is not package-wired. `package.json`, `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`, `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`

Implementation should not begin by editing all files mechanically. The leaf says "all 6 design skills conform or carry justifications," so the implementation plan should require a per-file disposition table and only touch files with a visible Part I/II defect, duplicate contract prose, stale reference, duplicate heading, or script-quality issue. `.claude/docs/quality-standards.md`, `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/planning/plan.md`

# Recommended Direction

1. Convert the implementation brief from scaffold to execution contract during synthesis.
   - Replace the stale "awaiting implementation planning" status with an I-draft execution brief derived from the planning decision.
   - Carry forward the planning decision verbatim where it freezes scope: no template edits, no package wiring for ecommerce, no Ajv replacement, no JS/MJS-to-TS conversion.
   - Add a per-file disposition artifact requirement before code edits begin, so skipped files are justified instead of silently ignored.

2. Run an inventory and baseline pass before edits.
   - Enumerate every non-fixture file under `design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-bootstrap-image-slots`, and `design-pick-from-pool`.
   - Classify each file as free prose, contract prose, validator source, deterministic generator, schema/data, test, or emission-adjacent template.
   - Build the frozen-token map with named consumers for component IDs, schema IDs, halt codes, `markdownFields`, `requiresImage`, `image` versus `images[]`, `consumes_shape`, `county-grouped-cities`, gate numbers, and the Tailwind preview CDN pin. `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, `.claude/docs/canonical-data-sources.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`, `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`
   - Establish green baselines for `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage`, `bun run test:canonical-section-coherence`, `bun run skills:scan`, and `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`.

3. Extract only the repeated component-verifier helpers.
   - Create one local helper module under `.claude/skills/design-create-components/scripts/lib/` for shared markdown-row parsing, JSON fixture reads, ordered uniqueness, and array assertion behavior used by the local-business and ecommerce verifiers.
   - Keep exported helper names narrow and domain-specific; do not generalize beyond the four component verifier scripts.
   - Update all affected imports inside the same skill folder only.
   - Preserve contract marker strings, table headers, expected fixture values, halt strings, console pass strings, and fixture directories byte-for-byte. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`, `.claude/skills/design-create-components/kit/contracts.md`

4. Polish prose in the planning-approved small-to-hot order.
   - Start with `design-pick-from-pool` and `design-bootstrap-image-slots`, where script/prose changes should be lowest risk.
   - Move next through `design-create-mockup`, including the stale `SKILL.md:426-438` reference in `kit/contracts.md` and the expiring `Version` / `Last Updated` header in `libraries/design-dna.md`.
   - Then handle `design-create-design-system` and `design-create-components`, preserving the operator-tooling typography exception and component contracts.
   - Finish with `design-create-compositions`, where `composition-validator.md`, canonical projection wording, halt codes, and numbered gate references are most coupled to downstream validators.
   - Deduplicate duplicate `## Subroutine Execution Contract` headings only after confirming the scanner shape still expects one surviving heading per file. `.claude/skills/design-create-design-system/SKILL.md`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`

5. Keep emission-adjacent templates untouched.
   - Do not edit HTML, YAML, SVG, prompt, or template files whose whitespace or prose can become emitted deliverable bytes.
   - Mark them as "deferred/no edit: emission-adjacent, byte-parity burden exceeds polish value" in the disposition table unless implementation finds a non-emitted prose-only file in that group.
   - The Tailwind preview CDN string must remain locked with the dev-build-astro integration note. `.claude/skills/design-create-components/libraries/tailwind-rule.md`, `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`

# Risks

- The biggest regression risk is changing machine-parsed Markdown while making prose look cleaner. The quality protocol explicitly freezes validator-matched strings, halt codes, schema keys, template blocks, file paths, and test assertions. `.claude/docs/quality-standards.md`
- Helper extraction can accidentally normalize two verifier behaviors that are currently similar but not identical. The extraction must preserve the local-business and ecommerce table markers, row shapes, URL-disambiguation checks, and pass strings separately. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`
- The implementation brief currently still says I-draft has not begun, even though lifecycle state is `I-draft`; synthesis should correct that stale status before implementation. `issues/.scripts/lifecycle.ts`, `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/implementation/plan.md`
- Cross-leaf coupling is real: `canonical-data-sources.md`, dev-build-astro phase docs, and hook scanners consume several tokens this leaf may touch. Any wording change around those tokens needs grep proof, not visual review. `.claude/docs/canonical-data-sources.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`
- Running `framework:verify` is useful but too broad for fast inner-loop work. The implementation contract should name focused gates for every touched surface and reserve `framework:verify` for final or integration-level confidence. `package.json`

# Simpler Alternative

The simpler alternative is a prose-only pass with no helper extraction: fix stale references, duplicate headings, terminology collisions, and per-file dispositions, then run only the three wired gates plus `skills:scan`. That is safe but leaves the clearest Part I duplication untouched even though both affected component verifiers already have fixtures and can be parity-tested directly. `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`, `.claude/docs/quality-standards.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer carries scaffold status text and instead reflects the approved planning decision.
- [ ] Create or require a per-file disposition table for every non-fixture file under the six design skill roots.
- [ ] Build the frozen-token map with consumer paths for every cross-leaf token named in the planning brief.
- [ ] Record baseline results for `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage`, `bun run test:canonical-section-coherence`, `bun run skills:scan`, and direct `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`.
- [ ] Extract component-verifier helper duplication only inside `.claude/skills/design-create-components/scripts/lib/`.
- [ ] Re-run all four component verifier scripts after helper extraction.
- [ ] Apply prose polish in small-to-hot order and commit parity notes as files are touched.
- [ ] Leave emission templates untouched and document their per-file no-edit disposition.
- [ ] Verify stale-reference fixes with `rg` for `SKILL.md:[0-9]`, `Step 2.5`, `Version:`, and `Last Updated:`.
- [ ] Verify duplicate heading fixes with `bun run skills:scan`.
- [ ] Verify frozen-token preservation with targeted `rg`/diff checks against component contracts, composition contracts, dev-build-astro consumers, canonical-data-sources, and hook scanners.
- [ ] Record deferred findings without implementing them: ecommerce package wiring, Ajv replacement, and module-system conversion.

## Rebuttal Addendum

Claude's strongest correction should be accepted in synthesis: the live verifier topology is narrower than my independent position implied. The shared-helper extraction is justified only for the byte-identical quartet in `verify-local-business-coverage.ts` and `verify-ecommerce-coverage.ts`; `verify-markdown-field-coverage.ts` has a different helper set, and `verify-canonical-section-coherence-fixtures.js` is a Node/CommonJS composition verifier, not a TypeScript component verifier. The implementation plan should therefore replace my "four component verifier scripts" wording with a two-consumer helper extraction plus no-lib-import dispositions for markdown-field and coherence. `package.json`, `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`, `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`, `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`

I also agree with Claude's sequencing refinement: Stage A should do inventory, freeze mapping, and baseline capture before any helper extraction or prose polish. That preserves the planning brief's "conforms or justified" contract and prevents the implementation from turning a polish leaf into a mechanical rewrite of script and data-heavy skills. The synthesis should make this an explicit pre-edit gate, with the per-file disposition table started before edits and completed during closeout. `.claude/docs/quality-standards.md`, `.claude/docs/reference-index.md`, `package.json`

Where I would narrow Claude's path is the execution wording around script work. Formatting/comment polish for `.mjs` and CommonJS scripts is acceptable only when tied to a named Part I defect or a disposition reason; otherwise "format/comment only" can still create avoidable byte churn. For this leaf, the durable contract should say: extract the identical local-business/ecommerce helpers, fix specific known defects, preserve CommonJS and `.mjs` module styles, and leave schema/data/template surfaces untouched unless the inventory finds a current quality violation with a direct parity gate.

The merged implementation plan should carry these concrete amendments:

1. Correct the stale implementation brief before work begins.
2. Freeze and baseline first: three wired package runners, `skills:scan`, and direct ecommerce verifier.
3. Extract the shared quartet for exactly two TypeScript consumers under `design-create-components/scripts/lib/`.
4. Record markdown-field, coherence, `.mjs`, JSON schema/data, and emission-adjacent template dispositions instead of forcing helper adoption or cosmetic rewrites.
5. Keep the planning deferrals intact: no ecommerce package wiring, no Ajv replacement, no JS/MJS-to-TS conversion, and no template edits.

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, and live codebase surfaces; peer implementation consultant file intentionally not read.
- Codex rebuttal addendum written against Claude's independent implementation position; peer rebuttal addendum intentionally not read.
