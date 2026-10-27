# Design: site-design-contract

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

### B-theme: theme-mode (operator, 2026-10-26: "1a")
Each design chooses `light`, `dark` or `both`. The shared validator requires exactly the schemes that mode names, and contrast is checked in every emitted scheme. Rejected: light only.

### B-contact: contact-method (operator, 2026-10-26: "In fact, create a normal form and we'll connect it to the email. Just make sure tom create forms, and that have no action for now, and we'll figure it out on a per build basis." then "1b")
Every satellite contact page carries a real designed form with named fields and no `action` for now. The endpoint is connected per build later. The page's no-reply line is removed. A site may go live with the form unconnected; going live does not check the form's action. Accepted cost: messages sent before connection are lost.

### B-scope: variety-scope 1 (operator, 2026-10-26: "1a | 2a |")
Templates differ across sites. Within a site each page kind has its own template, and same-kind pages share it. Header, footer and menu stay the same on every page of a site (WCAG 2.2 SC 3.2.3, 3.2.4). Rejected: a layout per page (hundreds of sessions, no within-site consistency).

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

Interpretation: every criterion is proven at the real script boundary (save-check CLI, build halt, token loader, phase close) with hand-written packages, which are inputs under test, not recordings. Writer and checker share one rule: the validator is the definition, the renderer imports it, and the producer's instructions state it (agreement test owned by site-design-producer). No machinery is built. Each fixed bug (#410, #411, #413, #414) shows its test failing on the base first. The spine command is verification guidance for criterion 6, not the criterion. (B) Correction to B-cost (A, autopilot, from leaf review B F1): this leaf cannot render, so the unpaid thin real path that B-cost places in "leaf 1" runs in renderer-package-cutover, the first leaf with a frozen render. (B)

## Leaf architecture

Owned surfaces:
- New `.claude/skills/_shared/libraries/site-design.ts`: package types (`SitePackage`, `PageKind`, `ThemeMode`, `FontFace` with `weight`, `style`, `first_screen`), `parseSitePackage`, `validateSitePackage` returning named rule violations, the binding grammar, and the token key set per role (surface, text, border, brand, surface_foreground) exported as the single definition.
- `.claude/skills/dev-render-satellite/scripts/tokens-css.ts`: `hexMap` key lists import the shared key set instead of literals (#411).
- `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json` and `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts`: required schemes follow `meta.theme_mode` (#414).
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` `projectTokens`: reads the scheme `theme_mode` names instead of always `light` (line 41). Callers `design-create-design-system/scripts/verify-satellite-tokens.mjs:27` and `design-bootstrap-image-slots/scripts/load-model.mjs:25` keep working on both modes. (B,C)
- One function in `site-design.ts` converts the package palette to `tokens.yaml`, and the save check and the build both call it. (B)
- `sitePackageHash(siteRoot)` in `site-design.ts`: one hash over `manifest.json` and every file it declares. Consumers: build records (renderer-package-cutover) and review acceptance (all-kind-design-review). (B,C)
- Save-check CLI `.claude/skills/_shared/scripts/check-site-design.ts <site_root>`: runs `validateSitePackage`. Rendered checks, including rendered contrast, arrive with the render pass in renderer-package-cutover. (B)
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: `fileBytes` returns null only for ENOENT and raises other errors; the call that destructures only `revision` stops discarding `missing` (#413).
- `.claude/workflow/scripts/record-homepage-chain.ts`: `closeDesignPhase` and the other `advanceOrdinary` fallback uses for the design phase are deleted.
- Spine stages `chain-per-site-site-design` and `chain-per-site-design-check`, and two hand-written fixture packages (light, dark-only) under `.claude/workspaces/seo/satellite-network/test/fixture-network/`.

Interfaces: `manifest.json` version 2 = {manifest_version: 2, cycle, revision, repairs_used, theme_mode, direction, palette: {<scheme>: {surface, text, border, brand, surface_foreground}}, fonts: [{family, role, files: [{path, sha256, weight, style, first_screen}], licence, licence_path}], templates: {<page_kind>: path}, chrome: path, stylesheet: path, logo: path, mark: path, acceptance}. Every listed file is a declared unit output. `logo.svg` and `mark.svg` carry a `viewBox`, and `mark.svg` uses paths only, so the favicon raster never depends on host fonts (same rule as `.claude/shared/favicon-marks/draw.ts`). (C) Binding grammar: `{{name}}` for text and `{{{name}}}` for renderer-owned HTML (nav, body, form fields), with the allowed names per template defined once in `site-design.ts`.

Consumers of changed state: `homepage-design.ts` `parseHomepageDesignManifest` and `homepageDesignHash` (version 1, homepage-only) stay for frozen bundles; the source path stops calling them once renderer-package-cutover lands. `design-prep.ts` reads `repairs_used` and `cycle` (owner site-design-producer). `tokens-css.ts` `resolveHex` keeps halting `TOKEN_REF_UNRESOLVED` for references outside the key set.

Exclusions: rendering, font emission and favicon (renderer-package-cutover); instructions, plan and repair allowance (site-design-producer); review (all-kind-design-review).
