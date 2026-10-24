# Rebuttal: satellite-page-fit merged map (slot C)

Disagreements only. Every merged line not named here is accepted.

## R1: Forks item 1, B's cost for the global image rule

Line: "B's cost for global: `.site-logo` fixed height."

Counter-position: there is no such cost. `.site-logo { height: 2rem; width: auto; }` is a class rule. The global rule `img { max-width: 100%; height: auto; }` is a type rule. The class rule wins the height, so the logo keeps 2rem. `max-width: 100%` sets no height and only caps a logo wider than its containing link, which sizes to its content. The global rule (A,C) stands and the scoped rule (B) has no remaining advantage on this point.

Evidence: [better-than-training] `.claude/skills/dev-render-satellite/templates/styles.ts`, `tokensToStylesheet` (`.site-logo` declaration), read 2026-10-21. [better-than-training] MDN Specificity: class selectors add 0-1-0, type selectors sit in the lower TYPE column, https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity, read 2026-10-21.

## R2: Forks item 6, B's rendered-review gate integration

Line: "B adds rendered-review gate integration (a module_defect review rejected by the gate) (B)".

Counter-position: reject it, with A. The batch skill's judgment turns read capture files, judge P1 and P2, and write findings through the records module. A gate case built on judged findings proves the gate rejects a judged defect. It proves nothing about whether the new CSS makes a page fit. Keep the whole proof in the renderer's own browser tests (element rects and scroll ranges at 360 and 1440), which is also where the defect can be caught before a freeze.

Evidence: [better-than-training] `.claude/skills/test-rendered-satellite-batch/SKILL.md`, Work section, Judgment turns paragraph, read 2026-10-21. [practitioner] a findings-consuming gate cannot measure CSS geometry.

## R3: Forks item 5, A's version-number resolution

Line: "Version number collides with consumer-local 1.8.5/1.8.6 if framework ships 1.8.5 (C); A: pick a version above every `renderers/` dir and above 1.8.6 (A)."

Counter-position: picking a number above 1.8.6 is the right immediate step, but it does not resolve the fork, and the merged line should not read as if it does. Consumer-local freezes are unbounded and invisible to framework, so the next consumer can freeze a local version at whatever number framework picks next. The only check in the freeze path compares against the local `renderers/` directory. Separately, sanara's update conflict is its hand-edited `styles.ts` source, which surfaces on the next framework update regardless of the number chosen. Keep the number choice, keep the collision class open as a consumer-side risk with a named owner outside the leaf.

Evidence: [better-than-training] `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `main` (refuses only when the local version dir already contains render.js), read 2026-10-21. [operator] issues/chart/satellite-page-fit/INTAKE.md, #334 and #335 ("edit styles.ts locally and freeze a new renderer version, which then shows up as a local edit on the next framework update"), read 2026-10-21. [practitioner] a counter chosen against known local numbers cannot bound unknown future local numbers.
