# Plan: variant-code-carry (synthesis, debate off)

Direct synthesis from brief + locked design. No positions/rebuttals (debate: no). Credentials: none named, no env check needed. Dependencies: none; fixtures are hand-made variant/dist pairs.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `learnings/LESSONS.md`
- `.claude/skills/design-create-components/kit/contracts.md` (163-232, schema insertion point)
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` + `pattern-motion-styles.css` (byte-identical to pitch kit, verified)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`, `verify-astro-architecture.js` `runMotionMountSelfTest`
- `package.json` (`@playwright/test` 1.63.0 present, Chromium installed)

## Decisions

- D1: Extraction (section-extraction.md Step 1 + record table) gains inline `<style>`/`<script>` blocks, local `assets/*.css|js|mjs`, external deps; record gains `code` (selectors) and `motion` (motion-record entry). Per-script: kind (classic|module), document order, deps, selectors, init, cleanup. Relative URLs rebased to carried location, each listed in manifest.
- D2: Components writes `_variant-code/manifest.json` + `styles/` + `scripts/` + `_motion-record.json` beside `_component-map.json`. Code copied, never rewritten. Keep `data-animate`/`data-delay`; never inline a component-level reveal observer.
- D3: Schemas `variant-code-v1` and `motion-record-v1` go in `design-create-components/kit/contracts.md` after the `_component-map.json` schema, before `## Validation Criteria`. Manifest shape and motion-record shape exactly per design Interfaces. HALT literal is `STYLING_UNRESOLVED`.
- D4: Tailwind optional: Step 1 builds Tailwind config only when variant uses Tailwind; Steps 2-4 apply Tailwind classes or keep carried CSS + selectors; Utility Gate ends `HALT: STYLING_UNRESOLVED` when styling resolves to neither; remove fixed engine-tier mandates (comp-construction 92, 111); align `tailwind-rule.md`, SKILL.md rows 199/211, `visual-validation.md` Step 5.
- D5: Refine Step 6 keeps every base variant `<style>`/`<script>` and local files they use unless a design annotation targets them.
- D6: Build mounts `_variant-code/styles/` to `src/styles/variant.css` imported once from `app.css` inside `@layer components`; `_variant-code/scripts/` to `src/scripts/variant/`, loaded from `BaseLayout.astro` in manifest order with kind kept; deps load before users; init on page load + `pageshow` restore, cleanup on `pagehide`; empty manifest generates no variant files. Added to `motion-mount-guide.md`, build `whole-skill-default.md` Phase 5 (755, 761) and component rules 804-810.
- D7: `motion-check.js` extended for D6 (double import, unmounted variant files, out-of-order scripts fail; component `.astro` `IntersectionObserver` still fails); `runMotionMountSelfTest` gains both-mounts and no-variant-code fixtures.
- D8: Both kits' observers read stagger from computed `--motion-stagger-step`; 100ms constant removed; `data-delay` overrides. Arming: observer sets `data-motion-armed` per element only after runtime ready; CSS hides only `[data-animate][data-motion-armed]`; on init throw, remove all set arming. Reduced-motion block still forces visible.
- D9: Kit fixtures: `--motion-stagger-step: 40ms` gives 0/40/80ms delays in Chromium; JS-off, reduced-motion, and post-arming init-failure fixtures all show visible content.
- D10: `verify-variant-parity.ts --variant <html> --dist <dir> --code <manifest.json> --record <json> --out <dir>` + `--self-test`; Playwright headless Chromium, trace on, no video; layout-box compare per `data-section` at 360 + 1440; automated scenarios run actions and compare start/end within tolerance; two runs (native + `CSS.supports` forced false for `animation-timeline`/`view-timeline`); reduced-motion and JS-off visibility checks; untested listed as untested, never passed; `reviewer-approved` allowed. `test:variant-parity` runs `--self-test` over `dev-build-astro/test/variant-parity-fixtures/`.
- D11: `verification-gates.md` 141/426 treat styling drift as drift from Tailwind classes or carried CSS; near 227 runs `verify-variant-parity.ts` on the real build, blocks on non-zero exit.
- D12: Motion-vocab README lines 15/21/39/46 and `typed-nav-rendering.md:46` name runtime CSS vars (`--motion-reveal-distance`, `--motion-stagger-step`, `--motion-duration-fast`, `--motion-ease-out`, etc.); leaf-scoped grep for removed `motion.*` tokens returns nothing; no repo-wide check.

## Interfaces (from design, unchanged)

Manifest, motion-record, build targets, `data-motion-armed`, `STYLING_UNRESOLVED`, runtime CSS vars, CLI flags as in design.md. No new interfaces invented.

## Acceptance criteria (maps to brief 1-22)

- C1-C5: extraction record has `code`+`motion`; scripts keep kind/order/deps/selectors/init/cleanup with listed rebases; `_variant-code/` + `_motion-record.json` written beside map, copy-not-rewrite; both schemas in contracts.md; Tailwind optional with `STYLING_UNRESOLVED` gate and all aligned docs.
- C6-C7: motion-record schema + scenarios shape; untested never counted passed, reviewer-approved path exists.
- C8-C11: refine keeps style/script; build mount per D6; gates treat carried-CSS drift; motion-mount self-test extended per D7.
- C12-C14: stagger from CSS var (40ms fixture 0/40/80); arming per D8 with JS-off opacity 1; three visibility fixtures pass.
- C15: vocab README + typed-nav use runtime vars; leaf grep clean.
- C16-C20: parity CLI runs native + forced-fallback with layout/scenario/visibility checks; `test:variant-parity` exists; 6 passing + 7 failing fixtures each fail on named field; gate at 227 blocks on non-zero.
- C21-C22: all named commands exit 0; e2e runs real headless Chromium with trace + JSON + log under `.temp/homepage-variant-process/variant-code-carry/`, report names path and exit code.

## Ordered checklist

1. `design-create-components/.../analysis/section-extraction.md` Step 1 + record table (C1-C2)
2. `design-create-components/kit/contracts.md` both schemas (C4)
3. `design-create-components/.../build/component-construction.md` carry outputs + Tailwind-optional + gate (C3, C5)
4. `design-create-components/.../phases/whole-skill-default.md` 137 + gate 372-384 (C5)
5. `design-create-components/libraries/tailwind-rule.md` (C5)
6. `design-create-components/SKILL.md` 153/166/199/211/218 (C5)
7. `design-create-components/.../validation/visual-validation.md` Step 5 (C5)
8. `design-create-mockup/.../whole-skill-mockup-refine.md` Step 6 (C8)
9. `dev-build-astro/libraries/motion-mount-guide.md` variant mount (C9)
10. `dev-build-astro/.../phases/whole-skill-default.md` Phase 5 + rules 804-810 (C9)
11. `dev-build-astro/.../phases/verification-gates.md` 141/227/426 (C10, C20)
12. `dev-build-astro/scripts/lib/architecture/motion-check.js` + `verify-astro-architecture.js` self-test (C11)
13. Both kits `pattern-motion-observer.js` + `pattern-motion-styles.css` stagger + arming (C12-C13)
14. Both kits stagger + arming fixtures (C12, C14)
15. `_shared/libraries/motion-vocabulary/README.md` + `typed-nav-rendering.md:46` (C15)
16. New `dev-build-astro/scripts/verify-variant-parity.ts` + `test/variant-parity-fixtures/` + `package.json` script (C16-C19)
17. Gate wiring + full command suite + e2e artifacts (C20-C22)

Agent docs affected, one line each: section-extraction.md (extraction rules); component-construction.md (carry outputs, optional Tailwind, gate); components whole-skill-default.md (read variant code, gate); tailwind-rule.md (conditional rule); components SKILL.md (outputs/styling rows); visual-validation.md (gate evidence); contracts.md (two schemas); whole-skill-mockup-refine.md Step 6 (code carry); motion-mount-guide.md (variant mount); build whole-skill-default.md (Phase 5 + component rules); verification-gates.md (drift def, parity gate); motion-vocabulary README (runtime vars); typed-nav-rendering.md (runtime vars).
Human-facing docs affected: none.

## Concrete verification

- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount`
- `bun run test:variant-parity` (real headless Chromium; trace + JSON + log in `.temp/homepage-variant-process/variant-code-carry/`)
- `bun run test:motion-coverage`, `bun run validators:verify-motion-vocabulary-fixtures`, `bun run hooks:verify`, `bun run skills:scan`, `bun run contracts:verify`
- `grep -rn "motion.stagger_step\|motion.duration_scale\|motion.easing\|motion.reveal_distance\|motion.enabled_by_default"` over owned files returns nothing
- Failing fixtures each fail on exactly their named field; empty record checks zero scenarios

## Open limitation

Parity runs Chromium only; Firefox/Safari/Edge are not run. The Firefox path is exercised only by forcing the capability check false in Chromium. Real cross-browser proof stays out of scope.

## Implementation notes (2026-09-23)

- D9 refined: kit runtime fixtures live at `.claude/skills/<skill>/kit/fixtures/motion-runtime/*.html` in both skills, importing the sibling kit observer/CSS by relative path. They run inside the existing `test:motion-coverage` self-tests (`verify-motion-coverage.js` and `verify-pitch-motion-coverage.js` `--self-test`), extended with a headless-Chromium block (trace on, no video). No new package.json command for them.
- D10 refined: `verify-variant-parity.ts` imports `@playwright/test` (root devDependency 1.63.0); the worktree needs `bun install` once before first browser run. Chromium is already in the Playwright cache.

## Repair notes (2026-09-23, check.fix round 1)

- D7 refined (review F1): the `variant.css` single-import check gates on `manifestStyles.length > 0 || variant.css exists`, not on any-variant-code. Scripts-only variants mount scripts with no import requirement.
- Accepted nits: teardown clears arming + `--motion-delay` (A-N1); self-test fail-fixtures assert every failure contains the named field (B-N1); manifest `file` prose reads "under `_variant-code/`" (B-N2); unknown scenario status fails the scenario (B-N3); mount guide documents the check's manifest lookup path + fallback (B-N4).
- Declined: self-test out-dir rename (A-N2) conflicts with C22's pinned `.temp/homepage-variant-process/variant-code-carry/` path; typed-nav:47 token path (A-N3) is outside leaf scope; unarmed-transform gating (A-N4/B-N5) is plan-literal, flagged for operator.
