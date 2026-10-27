# Design: all-kind-design-review

## Binding decisions, verbatim

### B-spread: variety-scope 2 (same answer)
The network plan is widened. It sees all sites once and gives each a whole-site direction plus a distinct idea per page kind, all industry-derived, with no fixed style list. Sites are designed in parallel up to the existing cap of 5. Peer screenshots are not fed to designers. The proof is rendered review of every page kind and the phone menu across sites. A look-alike pair fails even with different ids, and a planted look-alike pair must be caught. A look-alike gets one automatic repair, then goes to the operator. Rejected: serial design with peer screenshots (about 10 times slower).

### B-scope: variety-scope 1 (operator, 2026-10-26: "1a | 2a |")
Templates differ across sites. Within a site each page kind has its own template, and same-kind pages share it. Header, footer and menu stay the same on every page of a site (WCAG 2.2 SC 3.2.3, 3.2.4). Rejected: a layout per page (hundreds of sessions, no within-site consistency).

### B-package: package-contract (operator, 2026-10-26: "1a")
1. The model writes chrome and page templates with bindings. The renderer keeps head, schema, canonical, binding expansion, assets and safety checks.
2. The session draws the logo and a mark, and the favicon is derived from the mark. Logo and favicon catalogs are retired for new work.
3. One shared validator runs at save and at build, and the save check renders real pages.
4. One automatic repair per design cycle that ordinary revision increments cannot reset, then the site is blocked to the operator.
5. Fonts come only from the design, `@font-face` carries weight and style, and preload follows the faces the first screen uses.
6. The model writes no script. The renderer keeps its trusted menu behaviour for Escape, focus return and focus-out, and the menu layout is free.
7. Hub children bind title and URL plus any verified summary, image and date. Absent facts stay absent. Headings that print template part names fail.
8. Package files are declared as unit outputs with `manifest.json` as the unit path. The `fileBytes` catch-all and the `closeDesignPhase` fallback are deleted.

### B-cost: cost-proof (operator, 2026-10-26: "1 - let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work.")
No paid test run in charting or in any leaf, and no paid model launch in any grant. Leaves prove their work with hand-written sample packages run through the real renderer, validator and phase close. The operator's live run is the first paid use, and failures come back as seeds.

### B-spine: chain spine (A, autopilot, 2026-10-26)
Spine command: `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` over `buildSteps()` in `run-fixture-network.ts`. Stage table after this issue, in order:
| stage | kind | mode | owner |
| chain-per-site-display-copy | model | recorded (unchanged) | existing |
| chain-network-design-plan | model | fixture | site-design-producer |
| chain-per-site-site-design | model | fixture | site-design-contract |
| chain-per-site-design-check | script | real | site-design-contract |
| chain-per-site-site-render | script | real | renderer-package-cutover |
| chain-network-variety-review | model | fixture | all-kind-design-review |
`fixture` means a committed hand-written output labelled as hand-written, never as a recording (B-cost forbids the paid run that a recording needs). The homepage-only stages `chain-per-site-homepage-design` and `chain-per-site-homepage-render` and their recordings are deleted as outdated. Rule owner: the validator in `site-design-contract` is the one rule definition; the producer's instructions state it and the renderer imports it.

Not carried: every other decision in `issues/chart/satellite-generated-design/forks/` belongs to another leaf of this issue.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: the reviewer model is not run (B-cost). Routing, invalidation and planted look-alike handling are proven by the review scripts on a hand-written review output over the fixture network. The model-judged variety check states what stays unproven until the operator's live run: whether the real reviewer catches a real look-alike.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` and `test-audit-satellite-network/scripts/prepare-rendered-review.ts`: the capture set is every page kind per site plus desktop chrome and phone `menu-open`.
- `test-audit-satellite-network/scripts/verify-rendered-review.ts`: profile and slot comparison, D14 design profile, `profileFinding` and `REVIEW_PROFILE_BOUND` deleted; look-alike verdicts name sites for design repair.
- `dev-render-satellite/scripts/apply-review-repair.ts` deleted; routing writes the design-prep repair object owned by site-design-producer.
- `test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` and `test-rendered-satellite-batch` unit instructions cover every shared kind.
- `.claude/workflow/scripts/lib/homepage-lookalike.ts`: the planted look-alike is widened from homepage to whole site.
- `.claude/skills/_shared/libraries/variety-findings.schema.json` (pair identity at line 30) and `satellite-review-records.ts` (parser at 1021, writer, producers): a finding carries page kind and state, and the variant-slot import (line 17) leaves the new path. Parser, writer, schema and producers change together. (B)
- `verify-rendered-review.ts` acceptance (line 1184) records `sitePackageHash` for package sites. (B,C)
- `satellite-site-capture.ts`: `loadProfilePool` (line 13) and the `variant-assignment.json` stub (234-262) run only for pinned pooled sites. (C)
- `rendered-satellite-review.md` and `rendered-satellite-variety.md`: the template-part heading ground from B-package item 7, judged on renders, wording left to the implementer. (B)
- `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` lines naming `REVIEW_PROFILE_BOUND`.
- Spine stage `chain-network-variety-review`.

Open for the plan: `test-rendered-satellite-batch/SKILL.md` names `phases/rendered-satellite-variety`, which lives under `test-audit-design-impeccable`; confirm how it resolves before changing it.

Exclusions: renderer (renderer-package-cutover); repair allowance and repair unit (site-design-producer).
