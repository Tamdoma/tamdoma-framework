# Intake: emdash-convert-fit

## Scope
Converting a static Astro site to EmDash either succeeds without losing site behaviour or refuses up front with every incompatibility listed, and never overwrites live SSR routes.

Grouping approved by operator 2026-10-10 ("1a").

Fold-in approved by operator 2026-10-15 ("1a | 2a |"): #233, a project adds its own section block types to conversion without editing the framework-owned block-map.json.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#186
- GitHub: Tamdoma/tamdoma-framework#233
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#186
# dev-build-emdash convert cannot handle sites built before the 2026-09-13 dev-build-astro contracts, and alias data imports pass its guard silently

Source: Tamdoma/tamdoma-framework#186
URL: https://github.com/Tamdoma/tamdoma-framework/issues/186

Unverified intake.

## Observation
The `dev-build-emdash` convert route halted at step 1 (`write-profile.ts`) with `SITETITLE_MISSING: base layout has no siteTitle const`. A read-only review of `write-profile.ts` against the same site found that the converter assumes the site was built with the current dev-build-astro kit. A site built earlier, or one that changed afterwards, gets either a hard stop or a silently broken result:

1. `extractSiteTitle` only matches a literal `siteTitle = '...'`. A computed title (`const brandName = 'SeeBeyond Medicine'; const siteTitle = <expression>`) fails with `SITETITLE_MISSING`.
2. It requires `src/data/shared/site-chrome.json`. That file comes from shared-data-prepass, added on 2026-09-13 (commit ea695bbbb). Older sites have `navigation.json` and `footer.json`. No migration step creates the file, and launch-preflight does not check for it.
3. The `DATA_IMPORT_REMAINS` guard only checks relative specifiers (`spec.startsWith('.')`). Alias imports such as `@data/shared/footer.json` (48 files on this site) pass silently and leave unconverted data imports behind.
4. Every `src/pages/<family>/[slug].astro` outside products/categories becomes an EmDash collection route, because `STATIC_FAMILIES` is hardcoded to `products` and `categories`. A Shopify shop at `src/pages/shop/[slug].astro` (SSR, `prerender = false`) would be overwritten with an EmDash entry route.
5. The generated `astro.config.mjs`, `BaseLayout.astro` and `index.astro` replace the site's own files. That drops the Tailwind integration, the Shopify sitemap `customPages`, and the Svelte CartDrawerIsland, ConsultModal and Analytics components. Only the scripts common to every dist page are carried over. The chrome rewrite only looks at `src/components/{Header,MobileNav,Footer}.astro`, not `src/components/navigation/`.
6. launch-preflight passes on such a site, so the incompatibility only shows up at convert step 1, and only one failure at a time.

## Location
`.claude/skills/dev-build-emdash/scripts/write-profile.ts`: `extractSiteTitle`, the `site-chrome.json` read, the `importSpecifiers`/`DATA_IMPORT_REMAINS` loop, `STATIC_FAMILIES`, `CHROME_FILES`, and the layout, config and home-route writes. Also the launch-preflight route. Seen on the seebeyond-medicine consumer project (website workspace, built Mar–May 2026, Astro + Shopify storefront with 16 SSR routes and a Svelte cart drawer), during the EmDash upgrade mini-blueprint, phase 13 (emdash-convert).

## Reproduction
1. Take a static Astro site whose BaseLayout computes `siteTitle`, which has no `src/data/shared/site-chrome.json`, imports data through `@data/` aliases, and has an SSR shop family under `src/pages/shop/[slug].astro`.
2. Run `bun .claude/skills/dev-build-emdash/scripts/write-profile.ts --project website --deploy-config .spec/workspaces/website/infrastructure/deploy.yaml --analytics-config <analytics-config.yaml>`.
3. It exits 1 with `SITETITLE_MISSING`. Points 2–5 come from reading the code paths that would run after it; they were not run. Frequency: deterministic.

## Expected behavior
A convert-fit check (in launch-preflight or ahead of write-profile) that lists every incompatibility up front. Alias imports caught by the data-import guard. A configurable list of static and SSR route families that are left alone. Site-specific integrations and layout components either kept, or explicitly reported as dropped. Plus either a migration path for sites built before the 2026-09-13 contracts, or a documented minimum dev-build-astro version for convert.

## Urgency
Blocks the EmDash upgrade for this production site at phase 13 of 28. Forcing it through by patching the first error would risk replacing the live Shopify shop routes and cart. Known workaround: none that is safe; a hand-written EmDash integration that keeps the existing site is being considered.

## Source: Tamdoma/tamdoma-framework#233
# EmDash converter: no project-level way to add section types beyond the 13 roles in block-map.json

Source: Tamdoma/tamdoma-framework#233
URL: https://github.com/Tamdoma/tamdoma-framework/issues/233

Unverified intake.

## Observation
The EmDash converter only accepts the 13 section roles listed in the framework-owned `.claude/skills/dev-build-astro/kit/emdash/block-map.json`. Any other role throws ROLE_UNMAPPED. EmDash itself has no such limit: sites can define any number of block types via seed `blockTypes` or the REST API (`emdash/src/schema/block-types.ts`).

Adding a type today means editing `block-map.json` locally (plus a site `src/components/comp-<x>.astro`, composition `shape`/`component`, and `src/emdash/block-registry.ts` if present). Because `block-map.json` is framework-owned, `bun run framework:update` then stops with exit 2, and `--overwrite` deletes the additions. There is no passthrough or custom-block extension point. The first component per role wins (`build-seed.ts:18-19`, `block-mapping.ts:161`), so every distinct section design needs its own role.

## Location
Consumer project Clinique La Roya, website workspace (local-business-website, live on cliniquelaroya.com). Files: `.claude/skills/dev-build-astro/kit/emdash/block-map.json`, `build-seed.ts`, `adapters.ts:221` (`blockToSectionProps`), `block-mapping.ts`.

## Reproduction
1. Take a site whose sections do not map to the 13 roles (this site has 43 section components).
2. Run the EmDash convert.
3. Convert stops with ROLE_UNMAPPED. Patching `block-map.json` works until the next `framework:update`.

## Expected behavior
A project-owned file (for example in the site or `.spec/`) that adds block-map rows merged with the framework list, so sites keep their exact design under EmDash and framework updates do not touch the additions.

## Urgency
Blocks adding EmDash to an existing site whose client will not accept a redesign. Workaround: patch `block-map.json` locally and reapply after every framework update. Related: #232 (in-place launch on live sites), #186 (convert on older sites).

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #233 (A,B,C): `build-seed.ts:263-265` loads only the kit `block-map.json` (13 roles), and `block-mapping.ts:145-149` throws ROLE_UNMAPPED for any other role (C). `block-mapping.ts:161` and `build-seed.ts:549-553` keep the first component per slug, so two designs sharing a role collapse (B,C).
- A project-owned rows file with collision rules (A,B) or rows derived from each section's data (C). B rejects an untyped passthrough that claims editability without a valid schema. Rows need explicit renderer identity, proven by a two-components/one-role fixture (B rebuttal R4).
- A local block-map.json edit stops framework:update with exit 2 until the fix ships (#233, A).
