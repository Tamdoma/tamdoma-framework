# Brief 2 — design-render-path U2: renderer 1.11.0 design path + freeze

## 1. Goal

Implement the homepage design render path in `dev-render-satellite`, bump `RENDERER_VERSION` to `1.11.0`, freeze `renderers/1.11.0/`, so committed tests `design-render.test.ts` and `design-render-e2e.test.ts` pass. Plan decisions D1, D4–D13, D15–D18.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/dev-render-satellite/test/design-render.test.ts` exits 0.
2. `bun test --timeout=600000 ./.claude/skills/dev-render-satellite/test/design-render-e2e.test.ts` exits 0.
3. `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts ./.claude/skills/dev-render-satellite/test/page-structure-render.test.ts` exits 0 (no regression on non-design paths).
4. `renderers/1.11.0/` frozen via `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`; `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` exits 0 (records + verifies 1.11.0 expectations, earlier folders byte-identical).

## 3. Read-first

- `.claude/skills/dev-render-satellite/test/design-render.test.ts` and `design-render-e2e.test.ts` — the pinned contracts; read both fully first.
- `.claude/skills/_shared/libraries/homepage-design.ts` — wave-1 module: `parseHomepageDesignManifest`, `hasHomepageDesign`, `homepageDesignHash`, `HomepageDesignHalt`. Import it (the bundle inlines it at freeze).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `runPipeline` order: `loadSiteInputs` (:223), tokens write (:756-772), `rmSync(distDir)` (:882), `collectSources` (:376), `loadPhotos` (:574), `copyProfileFonts` (:706-739), `fontPreload` (:696).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `parseBodyBlocks` (:142), `renderPage` (:530+), `heroModule`/`contentModule`, `esc`/`escAttr` from `../templates/context`.
- `.claude/skills/dev-render-satellite/scripts/photo-targets.ts` — `listPhotoTargets` (slot ids: `hero`, section ids, `<index>:before|after`).
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — seed/upgrade precedent; `render-fixture-run.ts` flags.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` + `modules.json` (version bump to `1.11.0`, variant tables identical).
- `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts` — YAML shape the manifest palette serializes to (js-yaml is a repo dep).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `dev-render-satellite/scripts/site-dist.ts`, `scripts/render-page.ts`, `scripts/homepage-design-render.ts` (new), `templates/context.ts` (PageContext.design), `scripts/render-sites.ts` (RENDERER_VERSION → "1.11.0"), `dev-render-satellite/modules.json` (version only), `renderers/1.11.0/` + `test/fixtures/renderer-expectations/1.11.0.json` (freeze output), `dev-render-satellite/SKILL.md` and its process docs (design folder + binding rules + halt codes), `arch-differentiate-satellite-anatomy` site-folder doc (one line for `05-design-system/homepage-design/`).

`scripts/homepage-design-render.ts` (new) — pinned by design-render.test.ts:

```ts
export class DesignRenderHalt extends Error { code: string }
export interface DesignSiteFacts {
  siteId: string;
  copySections: (string | null)[];             // unique section ids from parseBodyBlocks, null = opening group
  copySectionHtml: Record<string, string>;     // "opening"|sectionId -> concatenated block.html
  headline: string;
  lines: string[];
  navEntries: { id: string; label: string; urlPath: string }[];  // id = url_path minus leading "/"
  routePaths: Record<string, string>;          // sitemap slug -> url_path
  contactUrlPath: string;
  photoSlots: Record<string, { href: string; alt: string; decorative: boolean }>;
}
export function resolveHomepageDesign(input: { siteRoot: string; facts: DesignSiteFacts }): { bodyHtml: string }
```

Binding rules (the published rule definition homepage-design-route will read — keep them in a `BINDING_RULE` export string or a doc comment):

- Syntax `{{ kind.id }}` in home.html, optional inner whitespace. Parse with parse5 (repo dep).
- `copy.<sectionId>` / `copy.opening`: must be the element's sole text child; the element receives the section's concatenated block html as innerHTML. Every section id and the opening group (when present in facts.copySections) must be bound exactly once; a bound id not in facts → `DESIGN_BINDING_UNRESOLVED`; an unbound section → `DESIGN_BINDING_UNBOUND`.
- `display.headline`, `display.line.<n>` (1-based; out of range → unresolved, missing kind `copy`): text position only, `esc`.
- `nav.<id>`: text position, `esc(label)`; unknown id → unresolved.
- `route.<slug>`, `contact`: href context, `escAttr(urlPath)`; unknown slug → unresolved.
- `photo.<slot>`: `src`/`href` only → href; `photo.<slot>.alt`: `alt` only → alt (decorative → ""); unknown slot → unresolved with missing kind `photo`.
- Exactly one `<h1>` whose sole text child is `{{display.headline}}`; violation → unresolved (missing `design`; missing sidecar → `copy`).
- Wrong position (e.g. photo in text) → `DESIGN_BINDING_INVALID`.
- Binding halts write `<siteRoot>/05-design-system/homepage-design/binding-repair.json` `{site, binding, evidence, missing}` before throwing. `missing`: `copy` | `photo` | `design` per the failure.
- Script scan on home.html first: `<script` (ci), `on\w+=` attribute names, `javascript:` in attribute values → `DESIGN_SCRIPT_FORBIDDEN` naming `home.html`.
- Manifest: `parseHomepageDesignManifest` throws `DESIGN_MANIFEST_VERSION` — let it propagate.

site-dist.ts changes (plan D10–D13):

- After `loadSiteInputs`, when `hasHomepageDesign(siteRoot)` and not `prepare`: `DESIGN_MIN_RENDERER` = "1.11.0" — if the bundle's own version (from `loadVariantModuleFile(ownModulesPath())`, already at :797) is below it, halt `DESIGN_VERSION_UNSUPPORTED` naming site + version.
- Load + validate the design before ANY write (before tokens.yaml :756): parse manifest, script-scan, collect facts (parseBodyBlocks over the home page's body — home source = sitemap `url_path === "/"`; navEntries from `sectionRoots`; routePaths from sitemap slug→url_path; contactUrlPath from `loaded`; display sidecar `04-content/home-display.json` — missing sidecar + design that references `display.*` halts unresolved `copy`; photo slots = valid target ids from `listPhotoTargets` + `hero` when `photos.json` has an entry; validate-only resolution with stub hrefs).
- tokens.yaml: designed → serialize `manifest.palette` via `js-yaml` instead of `generateSatelliteTokens`; `stampTokensFile` + `parseTokensYaml` unchanged.
- Fonts: verify each manifest `files[].path` under the design dir exists + sha256 matches (drift → `DESIGN_FONT_MISSING`), copy to `dist/assets/fonts/<family-slug>/` + licence (copyProfileFonts pattern). Generate `home.<hash16>.css` = `@font-face` blocks + `:root { --design-font-heading: '<family>', <fallback>; --design-font-body: '<family>', <fallback>; }` + verbatim home.css into `dist/assets/`. Only emit vars for roles the manifest declares.
- `ctx.design = { bodyHtml, stylesheet, fontPreloads }`: final resolution with real photo hrefs (`ctx.photos` placed — match on `photo.page === "/"`); `stylesheet` = `/assets/<home.css name>`; `fontPreloads` = body-role first file → `/assets/fonts/<family>/<file>`.
- render-page.ts: `PageContext.design?: { bodyHtml, stylesheet, fontPreloads }`. When `source.urlPath === '/'` && `ctx.design`: `<head>` adds `<link rel="stylesheet" href="<design stylesheet>">` after the site stylesheet + preload links for design fonts; body emits `<main id="main">` + `ctx.design.bodyHtml` — no `.container`, no heroModule/contentModule/breadcrumbs. Everything else unchanged.
- prepare mode skips all of this (D18).
- render-sites.ts: `RENDERER_VERSION = "1.11.0"`. modules.json: bump `renderer_version` only.

Freeze: `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` produces `renderers/1.11.0/`; it runs record-expectations — fixture sites carry no design so 1.11.0 expectations equal 1.10.3's. Earlier folders must stay byte-identical — verify with `git status` that only new files + modules.json changed.

Docs: SKILL.md gains the homepage-design folder contract, binding kinds, halt codes (one compact section); anatomy doc gains one line under 05-design-system.

## 5. Do-not

- Do not edit test files — a planned test that is wrong is a mismatch back to A.
- Do not add fields/flags beyond this list; no new deps (parse5 + js-yaml already installed).
- Do not weaken the pre-write ordering: every design halt must precede tokens.yaml write and `rmSync(distDir)` — the e2e asserts `treeAfterHalt === treeBeforeHalt`.
- Do not change heroModule/contentModule behavior for non-design pages or inner pages.
- Do not modify earlier frozen `renderers/` folders; `1.11.0` must not alter 1.10.3 output on undesigned sites.
- Mismatch instead of interface changes; exception: a revised brief from A.
- Restated: tests stay, scope stays, ordering stays.

## 6. Ordered steps

1. `homepage-design-render.ts`: binding resolution + halts + binding-repair write (design-render.test.ts green).
2. site-dist.ts: version gate, early validation, manifest palette tokens, font copy + home.css generation, ctx.design.
3. render-page.ts + context.ts: design branch.
4. render-sites.ts + modules.json bump.
5. Freeze 1.11.0 + record expectations.
6. Docs (SKILL.md section, anatomy line).
7. Commit(s) `feat(design-render-path):` — keep freeze output + expectations in the same or a following commit.

Size: ~6 source files + generated freeze output; under 60 turns.

## 7. Commands

- `akrogon run-check --name 'u2-unit' -- bun test ./.claude/skills/dev-render-satellite/test/design-render.test.ts`
- `akrogon run-check --name 'u2-e2e' -- bun test --timeout=600000 ./.claude/skills/dev-render-satellite/test/design-render-e2e.test.ts`
- `akrogon run-check --name 'u2-regress' -- bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts ./.claude/skills/dev-render-satellite/test/page-structure-render.test.ts`
- `akrogon run-check --name 'u2-expect' -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts`

Run `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` first. The e2e's `beforeAll` builds a seed once (~minutes).

## 8. Done-when, evidence and report

All four check lines green, commit id(s), `git status` clean, report lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
