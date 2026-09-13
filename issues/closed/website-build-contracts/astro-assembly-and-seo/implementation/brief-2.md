# Brief 2: typed-nav mandate + component-coverage marker grep

## 1. Goal

Criterion 2: `component-build` mandates the typed header and mobile nav kit templates, and `test-verify/subroutines/verify/component-coverage.md` greps the typed-nav markers. Intake A93: the dr-maintenance run rebuilt header/dropdown/mega-menu/mobile-nav from the mockup, so `data-nav-panel-type`/`data-nav-panel-label` markers were absent and nav-render-coverage could not pass.

## 2. Acceptance criteria

1. `phases/component-build.md` requires instantiating `kit/typed-header-template.astro` and `kit/typed-mobile-nav-template.astro` for the nav shell and mobile nav instead of building them from mockup HTML; panel *content* components (dropdown/mega-menu bodies) may still be built from the component library and passed via the `components` map.
2. `verify/component-coverage.md` adds a mechanical check: grep the project's instantiated nav component sources (`src/components/**/Header*.astro`, `*MobileNav*.astro`, or the copied typed templates) for `data-nav-panel-type` and `data-nav-panel-label`; FAIL cites the file missing the marker.
3. The check is vacuous-PASS when the project declares no typed nav items (mirroring nav-render-coverage's `allow_flat_navigation_fallback` behavior).

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (marker contract to mirror)
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (Slot Recipe: generated Header.astro imports the kit template)
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` lines ~127/167, `typed-mobile-nav-template.astro` lines ~90/117 (marker sites)
- `implement-issue/ponytail.md`

## 4. Change list

- `component-build.md`: new step (before or inside Step 3) — "Typed navigation shell: instantiate `kit/typed-header-template.astro` and `kit/typed-mobile-nav-template.astro` per `libraries/typed-nav-rendering.md` Slot Recipe. Never rebuild the nav shell or mobile accordion from mockup HTML; only the panel content components come from the component library." Add matching validation checklist line: nav components carry `data-nav-panel-type`/`data-nav-panel-label` markers.
- `component-coverage.md`: add a cross-reference rule — when the navigation spec or component map declares typed nav items (`type: "dropdown"` or `"mega-menu"`), grep the built component sources for `data-nav-panel-type` and `data-nav-panel-label`; FAIL naming the component file that lacks them; vacuous PASS when no typed items exist.

## 5. Do-not

- Do not edit the kit templates; markers already exist there.
- Do not duplicate nav-render-coverage's built-HTML grep — this check greps component *source* at foundation-verify time, before pages exist.
- Do not add a script; this is a documented mechanical check the verify agent runs with Grep.
- Return a mismatch instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Edit `component-build.md` (mandate + checklist line).
2. Edit `component-coverage.md` (marker grep rule + PASS/FAIL thresholds).
3. Run the commands in §7.

Advisory size: 2 files, under 10 turns.

## 7. Commands

`AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

component-build mandates the kit templates, component-coverage carries the marker grep with explicit FAIL citation, contracts:verify clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
