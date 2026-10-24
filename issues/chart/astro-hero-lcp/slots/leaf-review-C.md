# Leaf review: hero-first-paint (slot C)

Disagreements only. Binding decisions in the fork `## Taken` are not reopened.

## R1. The Playwright dependency has no home in a generated consumer project, and criterion 4's install command is not literal

Evidence: design "Leaf architecture" launches the gate through `@playwright/test`, and Taken Q4 gives as its reason "dependency already declared in consumers". Inspected at main, 2026-10-21: the consumer package templates this skill owns declare no such dependency. `.claude/skills/dev-build-astro/kit/pattern-package.json` devDependencies are `@astrojs/check`, `typescript`, `wrangler`. `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json` has no playwright entry. `kit/pattern-playwright.config.template.ts` is an optional template whose usage note tells the project to install `@playwright/test` manually. Standing design lines (`standing-design.md`) state the rule for exactly this case: Playwright is "installed as a consumer-repo dev dependency by the first leaf needing it". The readiness proof ran against the framework repo's own node_modules, so it does not prove resolution inside a generated project. Brief criterion 4 then requires an error that "names the install command" without saying which command, so the implementer must guess both where the driver resolves from and the literal remedy text a checker will look for.

Proposed replacement text:

In design "Leaf architecture", Owned surfaces, add:

> - `.claude/skills/dev-build-astro/kit/pattern-package.json` and `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json`: add `"@playwright/test": "1.63.0"` to `devDependencies`, matching the framework root pin in `/package.json`, so a generated project resolves the gate's driver from its own installed dependencies.

In design "Literal interfaces", add:

> A resolution or launch failure prints `HERO_FIRST_PAINT_BROWSER_UNAVAILABLE: run \`npx playwright install chromium\` in the target project` and exits non-zero.

In brief criterion 4, replace "(the message names the install command)" with "(the message names `npx playwright install chromium`)".

## R2. Criterion 1 breaks the existing kit runtime fixtures, which are not in the owned surfaces

Evidence: design "Changed state and its consumers" names the `stagger` fixture in `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` as a consumer and leaves open whether its elements sit in the viewport. Inspected at main, 2026-10-21: `kit/fixtures/motion-runtime/stagger.html` is four plain divs at the top of the page, and the runner creates its browser context with no viewport option, so all four elements intersect the viewport at init. The `stagger` check asserts all four carry `data-motion-armed`. Under criterion 1 those elements are instead revealed and never armed, so the existing self-test (root `/package.json` script `test:sb-motion-astro`) goes red and stays red unless the fixture and runner change. Design "Standing design" even says criterion 1 "extends the existing kit runtime fixtures", but neither `scripts/motion-runtime-fixtures.js` nor `kit/fixtures/motion-runtime/` appears under "Owned surfaces", so the implementer holds a criterion whose proof and whose regression fix sit outside the leaf's stated ownership.

Proposed replacement text:

In design "Leaf architecture", Owned surfaces, add:

> - `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` and `.claude/skills/dev-build-astro/kit/fixtures/motion-runtime/`: armed-behavior fixture elements are placed below the fold so the stagger assertions still prove arming and delays, and an in-viewport case proves criterion 1.

In design "Changed state and its consumers", replace the first consumer bullet's "Open for the plan: whether those fixture elements sit in the viewport and how the fixture changes so it still proves stagger delays on armed elements." with:

> The current fixture elements sit in the viewport (top-of-page divs, default context viewport), so after this change they are revealed, not armed. The fixture moves its armed elements below the fold (owned above); how far below, and the scroll that reveals them, is open for the plan.

## R3. "Its `package.json` test script" names no literal file

Evidence: design "Leaf architecture" ends the gate bullet with "and its `package.json` test script". Inspected at main, 2026-10-21: `.claude/skills/dev-build-astro/` contains no `package.json`. The test-script convention lives in the framework root `/package.json`, where sibling gate self-tests are `test:sb-motion-astro`, `test:sb-arch-motion-mount` and similar. The implementer must guess both the file intended and the script key, and the root file is not listed as an owned surface.

Proposed replacement text:

In design "Leaf architecture", replace "its fixtures and tests under the dev-build-astro test surface, and its `package.json` test script" with:

> its fixtures and tests under the dev-build-astro test surface, and one new `test:sb-hero-first-paint` script in the framework root `/package.json` that runs them

## R4. The second canonical observer copy is neither owned nor excluded

Evidence: the kit runtime this leaf changes exists twice. Inspected at main, 2026-10-21: `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js` is byte-identical to `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`, and `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` checks both under the same "canonical-kit" cases. The design's exclusions name `design-create-components`, `verify-motion-coverage.js` and `script-execution`, but say nothing about the pitch copy, so the implementer must guess whether the copies are meant to stay identical (which would pull a second skill's kit into this leaf) or diverge silently.

Proposed replacement text:

In design "Leaf architecture", Exclusions, add:

> `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`, today byte-identical to the dev-build-astro kit copy, is unchanged (owner: dev-create-pitch). This leaf's destination is sites built by dev-build-astro, so the two copies diverge at this change and no test may assert they stay identical.
