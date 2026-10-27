# Design: renderer-package-cutover

## Binding decisions, verbatim

### B-package: package-contract (operator, 2026-10-26: "1a")
1. The model writes chrome and page templates with bindings. The renderer keeps head, schema, canonical, binding expansion, assets and safety checks.
2. The session draws the logo and a mark, and the favicon is derived from the mark. Logo and favicon catalogs are retired for new work.
3. One shared validator runs at save and at build, and the save check renders real pages.
4. One automatic repair per design cycle that ordinary revision increments cannot reset, then the site is blocked to the operator.
5. Fonts come only from the design, `@font-face` carries weight and style, and preload follows the faces the first screen uses.
6. The model writes no script. The renderer keeps its trusted menu behaviour for Escape, focus return and focus-out, and the menu layout is free.
7. Hub children bind title and URL plus any verified summary, image and date. Absent facts stay absent. Headings that print template part names fail.
8. Package files are declared as unit outputs with `manifest.json` as the unit path. The `fileBytes` catch-all and the `closeDesignPhase` fallback are deleted.

### B-frozen: renderer-removal 1 (operator, 2026-10-26: "1a | 2a")
Frozen pooled renderers stay, usable only to rebuild already-built sites. The new renderer version has no pool, slots, assignment, profile repair or catalogs. No new or redesigned site can resolve a pooled version, proven by a refusal case. Rollback for a redesigned site uses its last finished dist. Rejected: retiring frozen bundles (live sites rebuild through their pin when publishing, `run-satellite-cadence-capture.ts:108`).

### B-built: renderer-removal 2 (same answer)
Built networks stay on their pinned renderer until the operator names one for redesign. No automatic redesign.

### B-scope: variety-scope 1 (operator, 2026-10-26: "1a | 2a |")
Templates differ across sites. Within a site each page kind has its own template, and same-kind pages share it. Header, footer and menu stay the same on every page of a site (WCAG 2.2 SC 3.2.3, 3.2.4). Rejected: a layout per page (hundreds of sessions, no within-site consistency).

### B-contact: contact-method (operator, 2026-10-26: "In fact, create a normal form and we'll connect it to the email. Just make sure tom create forms, and that have no action for now, and we'll figure it out on a per build basis." then "1b")
Every satellite contact page carries a real designed form with named fields and no `action` for now. The endpoint is connected per build later. The page's no-reply line is removed. A site may go live with the form unconnected; going live does not check the form's action. Accepted cost: messages sent before connection are lost.

### B-theme: theme-mode (operator, 2026-10-26: "1a")
Each design chooses `light`, `dark` or `both`. The shared validator requires exactly the schemes that mode names, and contrast is checked in every emitted scheme. Rejected: light only.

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

Interpretation: browser behaviour (menu focus and Escape, Lighthouse floor) is proven by the existing satellite audit and the existing phone-chrome test path on the fixture build, not new machinery. False expectations (the no-form assertions in `contact-page-e2e.test.ts` and `render-page.test.ts`, profile and slot tests) are deleted with the reason B-contact or B-package. Frozen bundles and their recorded expectations are not edited (lesson 2026-09-29 frozen mirror sync). The new version is frozen as its own directory, consistent with the overwrite refusal in `freeze-renderer.ts`.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`: page assembly binds package chrome and the page-kind template. The header, hero, hierarchy, columns and footer modules and `RENDERED_MODULES` are deleted. Head, schema, canonical, skip link and the `siteMenu` behaviour script stay renderer-owned, and the menu markup comes from the package.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`: reads the package through `site-design.ts`. Profile, assignment, chrome-plan, `copyProfileFonts` and homepage-design branches are deleted. Package fonts copy with weight and style in `@font-face` (#410), preload covers `first_screen` faces (#396), and the favicon is written from `mark.svg`.
- `render-sites.ts`: `RENDERER_VERSION` 1.12.0. A site with a package that resolves a version below 1.12.0 halts with a named refusal. `versionDirFor` requires `modules.json` only below 1.12.0 (line 241). `ensureNetworkAssignments` (line 605) runs only for targets below 1.12.0. (B)
- `.claude/skills/_shared/libraries/build-record.ts` `currentBuildInputHashes` (lines 92-95) and its schema: a package site records `sitePackageHash` as `design` and no `variant_assignment` or `chrome_plan`. Versions below 1.12.0 keep today's fields. (B,C)
- `dev-render-satellite/scripts/photo-gate.ts`: favicon planning (483-492) and the `favicon.png` and `favicon-assignment.json` commit (543-555) are skipped for package sites. The favicon PNG sizes are rasterised from `mark.svg` with `sharp`, the library `draw.ts` already uses. (C)
- `package.json`: `skills:typecheck` (line 189) drops deleted files, and `test:renderer-colour` (line 213) goes with `check-colour-allowlist.ts`. (B)
- Removed from the 1.12.0 path: `profiles.ts`, `profiles.json`, `fonts.json`, `modules.json`, `variant-assignment.ts`, `measure-header-offsets.ts`, `header-measurements.json`, `write-fonts.ts`, `check-colour-allowlist.ts`, `homepage-design-render.ts`, `arch-plan-satellite-network/scripts/chrome-plan.ts` with its call and `chrome-plan.json` write in `network-plan.ts`, and satellite use of `favicon-assign.ts` catalog selection and `design-bootstrap-image-slots` logo generation. The plan's first step classifies each import of these as new path (removed) or legacy rebuild of a pinned pooled site (kept behind the below-1.12.0 gate, reading the frozen version directory). A file with no legacy caller is deleted with its tests, and source-root pool data that only freezing read is deleted. (B,C)
- Imports owned by later leaves stay compiling because their modules stay legacy-only: `design-prep.ts:37`, `check-design-instructions.ts:12` and `record-homepage-chain.ts:65` (site-design-producer), `satellite-review-records.ts:17`, `satellite-site-capture.ts:13` and `verify-rendered-review.ts` (all-kind-design-review). This leaf keeps every export those files import, and typecheck passes at merge. (B,C)
- `freeze-renderer.ts`: the `PROFILE_FILES` copy is dropped for 1.12.0, then 1.12.0 is frozen.
- `check-site-design.ts` gains the render pass using the same render function as the build.
- Spine stage `chain-per-site-site-render`.

Consumers of changed state: review behaviour stays with all-kind-design-review. `run-satellite-cadence-capture.ts` rebuilds pinned sites through frozen bundles, unchanged.
Open for the plan: whether `run-bootstrap.mjs` `svg_only` and `favicon-assign.ts` have non-satellite callers that keep them; where verified hub child summary, image and date come from (`write-satellite-content/scripts/prepare-briefs.ts` builds children with slug, title and url only), and if no verified source exists, hubs bind title and link only.

Exclusions: validator and package schema (site-design-contract); producer (site-design-producer); review behaviour (all-kind-design-review); contact copy (contact-form-copy).
