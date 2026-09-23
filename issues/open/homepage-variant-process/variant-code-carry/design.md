# Design: variant-code-carry

## Binding decisions, verbatim

### forks/motion-design.md · M2-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M2-A: the variant's own motion code carries forward through refine, components and build. The handoff records per section what moves, trigger, start/end states, dependencies and reduced-motion/touch behaviour. Browser parity check on the build. The no-duplicate-reveal-observer rule stays. Foreclosed: named presets (B), build reinterpretation (C).
  Operator addition: motion is authored in the variant stage, and every variant, motion included, always goes to the client through Lens. Checked: `dev-lens-connector/subroutines/connectors/publish.md:53` and `integrations/lens/README.md:133,141-145`: Lens mirrors the variant files as served HTML and injects its widget at serve time, so the client sees motion live. Constraints this puts on variants: relative references only (root-absolute rejected), allowed extensions only, mockup-host CSP is owned by Lens and was not inspected, and motion must not block the annotation widget (custom cursors, scroll locks, preloader overlays). `upload` is now in `integrations/lens/config.yaml:37`, so the blueprint note that publish halts with UPLOAD_COMMAND_UNAVAILABLE is stale. Carried to e2e-proof.

### forks/motion-design.md · M3-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M3-A: motion values live in each variant's own CSS custom properties and JS, carried by components. Framework defaults only for the generic reveal runtime. Fix the disconnected stagger step. Update the motion-vocabulary README, typed-nav and templates. Foreclosed: fixed framework timing (B), a renamed motion token file.

### forks/motion-design.md · M4-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M4-A: signature motion works on every agreed browser. Native where supported, chosen by capability, a compatible JS path elsewhere (today Firefox stable lacks `animation-timeline`, MDN BCD read 2026-09-23). Reduced motion and failed JS leave all content visible. Foreclosed: static page for unsupported browsers (B).

### forks/exploration-freedom.md · Q2-A
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q2-A: fixed before variants = client palette with derived scales, logo, client fonts, contrast rules. Design-system aesthetic prose and motion tokens removed; each variant decides color usage, type scale and motion. No post-selection token rebuild. Foreclosed: prose-only cleanup (2-B), post-selection consolidation step (2-C).

Excluded here: M1-A and the variant-side part of M4-A (capability check and JS path inside each variant) belong to isolated-variant-workers. The rendered review of motion in variants (P1-A, V2-A, V4-A) belongs to rendered-variant-review. Removing the `motion:` tokens from `pattern-tokens-template.yaml:189-203` and the motion rows from `design-system-template.md:146-154` (the "templates" part of M3-A) belongs to design-facts-only. Font carry (T2-A, T3-A) belongs to client-font-delivery. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins and E1-E6 are excluded.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Scope: this leaf carries all authored variant code (CSS, scripts, selectors), with motion as one part. It absorbs B's W6 general-style carry, so M2's extraction rules cover both. (A)
- Tests: a stagger fixture and the arming fixtures in both kits, `motion-check.js` fixtures in `--self-test-motion-mount`, and `verify-variant-parity.ts --self-test` fixtures. No vanity tests. Each failing fixture fails on one named field. (A)
- Fixture shape: components and build are agent steps, so the plain-CSS case and the others are hand-made variant and dist pairs that match what components and build must produce. The real build is checked by the gate at `verification-gates.md` 227. (A)
- Negative and edge cases: as listed in done-criteria 11, 13, 14, 18 and 19. This covers no code, a double mount, a missing mount, out-of-order scripts, a component observer, a changed layout, a changed end state, a fallback that never runs, an unresolvable target, double init, JS off, reduced motion and an init failure after arming. (B)
- End-to-end artifact: the built site is a user-visible browser flow. `verify-variant-parity.ts` uses Playwright headless Chromium with trace on and no video. `@playwright/test` 1.63.0 is already a devDependency (`package.json`) and Chromium is installed. Firefox, Safari and Edge are not run (e2e-proof Correction 2). The Firefox path is exercised by forcing the capability check false in Chromium. (A)
- Human prerequisites: none.
- Secrets: none.

## Leaf architecture
Owned surfaces:
- `.claude/skills/design-create-components/subroutines/analysis/section-extraction.md`: Step 1 64-69, section record table 75-87 (`motion_attributes` at 82, new `code` and `motion`). (A)
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`: 46, 64-70 (Tailwind optional), 89-92, 105-111, 133, 178-186 (gate), 188-193 (outputs), 206, 212. Lines 71-72 (fonts) belong to client-font-delivery. (A)
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`: 137 (read the variant's CSS and scripts, not a Tailwind config) and 372-384 (gate). Line 141 belongs to client-font-delivery. (A)
- `.claude/skills/design-create-components/libraries/tailwind-rule.md`: 1-29 (Tailwind applies only when the variant uses it). (A)
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md`: Step 5 129-131. The typography plugin lines 152-167 are unchanged. (A)
- `.claude/skills/design-create-components/kit/contracts.md`: new `variant-code-v1` and `motion-record-v1` schemas after the `_component-map.json` schema (163-232), before `## Validation Criteria` (233). (A)
- `.claude/skills/design-create-components/SKILL.md`: 153 and 166 (the outputs list), 199 (styling row), 211 (prohibited scoped CSS row), 218 (completion check). (A)
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: Step 6 157-161. New Step 6.1 belongs to client-font-delivery. (A)
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`: 5-10, 20-40, 56-60.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: Phase 5 items 2 and 6 (755, 761) and component rules 804-810. (A)
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`: 141, 227, 426. (A)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`: 6-120. The component observer check at 100-113 stays.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`: `runMotionMountSelfTest` 193-~238.
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`: 6, 15, 22-46 (per-element arming and restore on failure). `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css`: 10, 13-20. (B)
- `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`: 6, 15, 22-46. `.claude/skills/dev-create-pitch/kit/pattern-motion-styles.css`: 10, 13-20. (B)
- `.claude/skills/_shared/libraries/motion-vocabulary/README.md`: 15, 21, 39, 46.
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`: 46.
- New `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`, new `.claude/skills/dev-build-astro/test/variant-parity-fixtures/`, and a new `test:variant-parity` script in `package.json`. (A)
Interfaces:
- Reads from isolated-variant-workers: `variant-NN-[slug].html` with inline `<style>` and `<script>`, `data-section` on each section, and `[output_path]/assets/`.
- Writes beside `_component-map.json`: `_variant-code/manifest.json` = `{"schema": "variant-code-v1", "variant": "<chosen variant file>", "styles": [{file, order, selectors}], "scripts": [{file, kind: classic|module, order, init, cleanup, selectors}], "dependencies": [{url, kind, before: [file]}], "rebased_urls": [{from, to}]}`. `_variant-code/styles/`. `_variant-code/scripts/`. (A)
- `_motion-record.json` = `{"schema": "motion-record-v1", "variant": "<chosen variant file>", "sections": {"<section_id>": {"description", "scenarios": [{id, target, actions: [{type: scroll|hover|click|focus|touch|wait, args}], observe: [{property, start, end}], tolerance, status: automated|reviewer-approved|untested}]}}}`. (B)
- Build targets: `src/styles/variant.css` (imported once in `@layer components`), `src/scripts/variant/` (manifest order). (A)
- Arming attribute: `data-motion-armed`. (B)
- HALT literal `STYLING_UNRESOLVED`. (A)
- Runtime CSS variables: `--motion-duration-fast`, `--motion-duration-base`, `--motion-duration-slow`, `--motion-ease-out`, `--motion-ease-in-out`, `--motion-spring`, `--motion-reveal-distance`, `--motion-stagger-step`.
- CLI: `verify-variant-parity.ts --variant <html> --dist <dir> --code <manifest.json> --record <json> --out <dir>` and `--self-test`. (A)
Exclusions: no motion token file of any name. No named presets. The variant builder's code and motion rules belong to isolated-variant-workers. The rendered review belongs to rendered-variant-review. Font lines (component-construction 71-72, components `whole-skill-default.md` 141, refine Step 6.1) and `_font-delivery.json` belong to client-font-delivery. The motion-token template rows belong to design-facts-only. (A)
Dependencies: none. The fixtures are hand-made variant and dist pairs, and the motion-token check covers only this leaf's owned files. (A)
Credentials: none.
