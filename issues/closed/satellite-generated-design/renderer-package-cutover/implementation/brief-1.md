# Brief 1 — package render path (plan D1–D9, wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/renderer-package-cutover-u1

## 1. Goal

Renderer 1.12.0 renders site-design packages end to end while every pooled path keeps working untouched. Decisions D1–D9 of `plan.md` (same leaf folder) plus Implementation notes dated 2026-10-26, which refine them — read plan.md first; it is the contract. This unit lands the new path beside intact pooled code; a later unit retires pooled source.

## 2. Acceptance criteria

- `RENDERER_VERSION = "1.12.0"` in `render-sites.ts` and a new `PACKAGE_MIN_RENDERER = "1.12.0"` const beside `DESIGN_MIN_RENDERER`.
- `renderSites(…, { dev_source: true })` on the seeded homepage-chain network with the two committed packages installed renders every sitemap page through `05-design-system/site-design` chrome + per-kind template, writes `tokens.yaml` from `sitePackageToTokensYaml`, `dist/favicon.png` rasterized from `mark.svg`, `07-build/favicon-assignment.json` with `source: 'package'`, and no `variant-assignment.json`.
- A package site resolved below 1.12.0 (via `renderer_upgrade` or build record) halts `SITE_PACKAGE_VERSION_UNSUPPORTED` before any dist write, in dev_source and audited mode. A package-less site resolved to `>=1.12.0` halts `SITE_PACKAGE_MISSING`. Both checks also guard inside `runPipeline` as `SiteRenderHalt` (bundle integrity).
- `input_hashes.design === sitePackageHash(siteRoot)` for package sites; `homepageDesignHash` otherwise.
- `check-site-design.ts` additionally runs `checkPackageRender`: a template missing `{{{body}}}`, chrome missing `{{{nav}}}`, a template missing `<main`, or a `<h1` literal in any package template/chrome exits 1 with `SITE_PACKAGE_*` rule+detail.
- The planned tests listed in §7 go green.

## 3. Read-first

- `plan.md` in the leaf folder (D1–D9 + Implementation notes) — binding.
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_DIR`, `SitePackage`, `PAGE_KIND_BINDINGS`, `parseSitePackage`, `validateSitePackage`, `sitePackageToTokensYaml`, `sitePackageHash`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `runPipeline`, `loadSiteInputs`, `collectSources`, `PageSource`, `copyHashedAsset`, `renderSiteDist`, `prepareSiteDist`, `SiteRenderHalt`.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `markdownBodyToHtml`, `bodyWithPhotos`, `breadcrumbs`, `siteMenu`, `esc`/`escAttr` (esc* live in `templates/context.ts`), `jsonLdBlock`, `canonicalUrl`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSiteRecorded`, `resolveRendererVersion`, `versionDirFor`, `runFrozenBundle`, `commitFavicon` call site, homepage-design pre-pass (the model for the package pre-pass), dev_source flow.
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `commitFavicon`, `verifyFaviconRecord`, `FaviconRecord`, `faviconRecordPath`.
- `.claude/skills/dev-render-satellite/templates/styles.ts` (`tokensToStylesheet`, `fontFaceRules`), `templates/context.ts`.
- `.claude/skills/_shared/libraries/build-record.ts` + `.claude/skills/_shared/libraries/build-record.schema.json`.
- `.claude/skills/_shared/favicon-marks/draw.ts` — sharp usage; `.claude/shared/favicon-marks/favicon-assignment.schema.json`.
- `.claude/skills/_shared/scripts/check-site-design.ts`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-{1,2}/` — fixtures (chrome.html needs `{{{logo}}}` + a `<header>` element added by you).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` lines ~340–500 for the `DESIGN_MIN_RENDERER` writes.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (~lines 480–560) — favicon commit slot.
- `ponytail.md` in the implement-issue skill folder. One pattern to copy: the homepage-design pre-pass in `renderSites` (lines ~550–578) — the package pre-pass mirrors its shape and halt style.

## 4. Change list and interfaces

Prerequisite: none (wave 1). You own:

- **NEW** `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`: `renderSitePackage({siteId, siteRoot, siteUrl, seed, rendererVersion, prepare})` returning `{pages, written, rendererVersion}` matching the pipeline return shape; exports `packageMenuHtml(nav: NavEntry[])` and any expansion helper `checkPackageRender` needs. Builtins + in-repo imports only — this file bundles into `renderers/1.12.0/render.js` and `importCheck` rejects non-builtin specifiers. `sharp` must NOT be imported here or anywhere the bundle reaches.
- `.claude/skills/_shared/libraries/site-design.ts`: `hasSitePackage(siteRoot)`, `checkPackageRender(packageDir, pkg): SitePackageViolation[]`, `packageDesignFamilies(siteRoot)`; `PAGE_KIND_BINDINGS` gains `topic_hub`/`topic_cluster`/`geo_cluster` in the LIST set; chrome gains `{{{logo}}}` + `{{{client_link}}}` in html set and every page-kind html set gains `{{{logo}}}`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`: package gate + delegate inside `runPipeline` and `prepareSiteDist`; `loadSiteInputs` package-mode flag skipping `chrome`/`chrome-plan` reads (keep sitemap/persona/schema/link-plan/contact-pair reads the package path needs).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: `RENDERER_VERSION`/`PACKAGE_MIN_RENDERER`, package pre-pass (both modes), `versionDirFor` modules.json only `<1.12.0`, `ensureNetworkAssignments` filters `>=1.12.0` targets, `renderSiteRecorded` package favicon slot, `planFavicons` package skip.
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`: `commitPackageFavicon({siteId, siteRoot, distDir})`; `FaviconRecord` gains optional `source`, `mark_svg_path`; `verifyFaviconRecord` package branch; `planFavicons` skips package sites.
- `.claude/shared/favicon-marks/favicon-assignment.schema.json`: `source`/`mark_svg_path` optional, `shape`/`accent`/`letter`/`recipe` required unless `source:'package'` (if/then).
- `.claude/skills/dev-render-satellite/templates/styles.ts`: `tokensToStylesheet(…, surface?: 'pooled'|'package', packageStylesheet?: string)` — package emits `@font-face` from package faces, generated token `:root`/`@media` blocks, reduced carrier rules (skip-link, details marker hide, img caps, focus-visible, `.site-logo`), then the verbatim model stylesheet last. Pooled path byte-identical.
- `.claude/skills/_shared/libraries/build-record.ts` (+ schema if needed): `input_hashes.design = hasSitePackage ? sitePackageHash : homepageDesignHash`.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`: package sites skip `ensureNetworkAssignments`/`planFavicons` pre-pass and use `commitPackageFavicon` at the commit slot.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: `to_version` → `PACKAGE_MIN_RENDERER` and manifest existence → `site-design/manifest.json` (minimal diff only).
- `.claude/skills/_shared/scripts/check-site-design.ts`: run `checkPackageRender` after `validateSitePackage`.
- `homepage-chain/site-packages/site-{1,2}/chrome.html`: add `{{{logo}}}` inside a `<header>` element containing `{{{nav}}}` (header wraps nav so `<header` appears in dist); keep `{{{body}}}` and existing text bindings.
- `package.json` `skills:typecheck` file list: add `site-package-render.ts` (and this leaf's new test files are already untracked additions — add them too so they typecheck).
- Doc touch-ups: `.claude/skills/dev-render-satellite/kit/quickref.md` favicon/commit note + `.claude/skills/dev-render-satellite/AREA.md` line for `site-package-render.ts` if that file exists.

Interface contracts other units rely on (freeze them as written):
- `packageMenuHtml(nav: {urlPath, title, depth}[]): string` — emits `<details class="site-menu"><summary><span class="menu-icon"></span><span class="menu-label">Menu</span></summary>` + `<ul>` nav list + `</details>` + the self-locating script (`document.currentScript.previousElementSibling`) with Escape→close+refocus-summary and focusout→close.
- `checkPackageRender(packageDir, pkg): SitePackageViolation[]` — rules `SITE_PACKAGE_BINDING` (binding counts), `SITE_PACKAGE_MAIN` (template `<main`), `SITE_PACKAGE_H1` (h1 literal / total emitted h1s ≠ 1), plus `SITE_PACKAGE_CONTACT_FORM` staying in `validateSitePackage`.
- `commitPackageFavicon` writes `dist/favicon.png` (96px sharp raster of `mark.svg`) and `07-build/favicon-assignment.json` `{schema_version:'1.0.0', site_id, source:'package', mark_id:'pkg-'+svgSha.slice(0,16), mark_svg_path:'05-design-system/site-design/mark.svg', svg_sha256, png_href:'/favicon.png', png_sha256, png_size}`.
- `packageDesignFamilies(siteRoot): {heading_family, body_family} | null` — `fontStack`-resolved family names from manifest fonts (`role` heading/body), reusing `fontStack` from `templates/styles.ts` or an equivalent stack resolver.
- Halt codes: `SITE_PACKAGE_VERSION_UNSUPPORTED`, `SITE_PACKAGE_MISSING` (RenderNetworkHalt in the pre-pass; SiteRenderHalt inside runPipeline), `SITE_PACKAGE_RENDER` (render-time binding/main/h1/viewBox failures), `SITE_PACKAGE_FONT` (font copy/sha drift).

Page emission (D5 + note): renderer head = charset/viewport meta, title `| businessName`, description, noindex for 404, stylesheet `<link>` to `/assets/site.<hash16>.css` (package stylesheet emitted via `tokensToStylesheet` package surface), font preloads for `files[].first_screen === true` only (`<link rel="preload" as="font" type="font/woff2" crossorigin>`), `<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">`, canonical, `og:title/og:description/og:url/og:image` (`og:image` = `siteUrl + '/favicon.png'`), verbatim JSON-LD via `jsonLdBlock`. `<body>` carries the package chrome file's own body attributes verbatim + skip-link `<a class="skip-link text-role-link" href="#main">Skip to content</a>` + chrome `<body>` innerHTML with bindings expanded. `{{{body}}}` in chrome → breadcrumbs (depth>0) + expanded template; inject `id="main"` onto the first `<main` of the template expansion when absent. Template bindings: `{{site.name}}`/`{{page.title}}` escaped text; `{{{body}}}` → `bodyWithPhotos`/`markdownBodyToHtml`; `{{{items}}}` → `<ul>` of `sitemapChildren(urlPath)` `<li><a class="text-role-link" href="url_path">display_title</a></li>`; `{{{nav}}}` → `packageMenuHtml`; `{{{logo}}}` → `<img class="site-logo" src="/assets/logo.<hash16>.svg" width="W" height="H" alt="">` with W/H from `viewBox` (non-numeric → `SITE_PACKAGE_RENDER`); `{{{client_link}}}` → link-plan `<a class="text-role-link">` or ''. `logo.svg` and font files copy under `dist/assets/` (logo hashed like other assets; fonts at `/assets/fonts/<basename>`, licence beside it). `sitemap.xml`/`robots.txt` unchanged semantics. `404.html` renders through the `error_page`/minimal path — if no `error_page` kind exists in bindings, synthesize a minimal not_found source through the site's `home` or generic template; keep it simple.
- `prepareSiteDist` package branch writes `06-images/preview/*.html` + `preview.css` (same emission, fonts href-prefixed `fonts/`).
- Build record: `input_hashes.design = sitePackageHash(siteRoot)` when `hasSitePackage`, else `homepageDesignHash` (D8 — one `design` key, no schema churn).
- `assertBodyBindings` already passes on the chain seed (verified 2026-10-26); keep it.

## 5. Do-not, reasons and exceptions

- Do NOT delete pooled code, pooled tests, root `modules.json`/`profiles.json`/`fonts.json`/`header-measurements.json`/`fonts/` or `homepage-design-render.ts` — a later unit retires them; this wave proves the new path beside them. Exception: none; if a pooled file blocks the package path, return a mismatch.
- Do NOT touch `renderers/` frozen dirs, `record-expectations.ts`, `fixture-ctx.ts`, audit/verify/capture files, `run-fixture-network.ts`, or any test file other than the committed packages' `chrome.html` fixtures and `package.json`'s typecheck list.
- Do NOT write or edit tests — planned tests run as committed; a red test that stays red once code is correct returns a mismatch with evidence.
- Do NOT add a catalog favicon plan for package sites or leave a fallback that silently renders one.
- Do NOT bundle `sharp` — it stays host-side in `commitPackageFavicon`/`favicon-assign.ts`; `site-package-render.ts` must be builtins+repo imports only.
- Do NOT widen scope: no new bindings beyond the declared set, no hub summary/image/date (no verified carrier exists — open limitation), no design-producer semantics in `design-prep.ts` beyond the pin/existence swap.

## 6. Ordered steps

Advisory: ~12 files, ~55 turns.

1. `site-design.ts`: `hasSitePackage`, `PAGE_KIND_BINDINGS` additions, `checkPackageRender`, `packageDesignFamilies`. Run `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` — first case may already pass.
2. `styles.ts` package surface + `context.ts` exports needed.
3. `site-package-render.ts`: parse+validate via `parseSitePackage`/`validateSitePackage`/`checkPackageRender`, tokens write, collectSources reuse, emission, menu, logo, items, fonts copy, sitemap/robots/404. 
4. `site-dist.ts`: gate + delegate in `runPipeline`/`prepareSiteDist`; `loadSiteInputs` package flag.
5. `favicon-assign.ts` + schema: `commitPackageFavicon`, record parse/verify branch, `planFavicons` skip.
6. `render-sites.ts`: version consts, pre-pass, `versionDirFor`, `ensureNetworkAssignments` filter, `renderSiteRecorded` favicon slot, dev_source <1.12 → `runFrozenBundle`.
7. `build-record.ts` design hash branch; `photo-gate.ts` package slots; `design-prep.ts` pin swap.
8. `check-site-design.ts` render-pass wiring.
9. Fixture `chrome.html` edits both packages.
10. `package.json` typecheck list + AREA/quickref notes.
11. Run §7 commands; fix failures within scope or return a mismatch.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts`
- `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts`
- `bun test ./.claude/skills/dev-render-satellite/test/package-menu.test.ts`
- `bun test ./.claude/skills/dev-render-satellite/test/site-design.test.ts` (if it exists — binding-map additions must not break the contract tests)
- `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json` (ambient.d.ts scope — must stay green; run `bun install` first if node_modules lacks tsc)

Do NOT run package-freeze.test.ts, package-audit.test.ts, chain tests, or `akrogon verify` — other units/A own those.

## 8. Done-when, evidence and report

All §7 commands green in your worktree; pooled paths still work (any existing render test you broke is a defect — check `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` once and note its state; suite-level failures from pooled-version resolution at 1.12.0 that only the retirement unit can fix are acceptable to report as known limitations with the failing names). Commit only your chunk on branch `renderer-package-cutover`. A commit touching an existing `src/test-files.ts`-matched file needs a `Test-Change:` trailer; `chrome.html` fixtures and package.json are not test files but name what changed anyway.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
