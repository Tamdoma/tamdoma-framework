# Plan: favicon-render

Synthesis, debate off (`debate: "no"`). Source of truth: `brief.md` + `design.md`
in this folder. Design wins over brief where they diverge.

## Decisions

- D1: The favicon lives host-side. `.claude/shared/favicon-marks/` (new, `.ts`)
  owns identity and drawing; `render-sites.ts` owns plan/verify/commit; the
  frozen bundle only emits a constant link. sharp/fontkitten never enter the
  bundle (design door decision).
- D2: Mark identity is `markId(shape, accent, letter)` =
  `"<shape>:<accent>:<letter>"`. Catalog: `SHAPES` = `[roundel,
  rounded-square, hexagon, shield, diamond, chamfer]`, `ACCENTS` = `[ring,
  dot, bar, tick]`, append-only, shape-major order in `markCandidates(letter)`
  → 24 marks per letter. `FAVICON_SIZE` = 96. `version.json` `{ "version":
  "1.0.0" }` mirrors `logo-templates/version.json`.
- D3: `fonts/LiberationSans-Bold.ttf` (Liberation Fonts 2.1.5, OFL-1.1) +
  `LICENSE` committed; `fontkitten@1.0.3` added to `package.json` as a direct
  dependency at the exact pinned version (already `bun.lock:873` transitive).
  Letters are drawn as glyph outlines (`font.getGlyph(...).path.toSVG()`), so
  PNG bytes are fontconfig-independent.
- D4: Record `<site-root>/07-build/favicon-assignment.json` =
  `{schema_version:"1.0.0", site_id, shape, accent, letter, mark_id,
  recipe:{catalog_version, library_version, size, colors:{bg,ink,accent},
  font_file:"fonts/LiberationSans-Bold.ttf", font_sha256, sharp_version,
  libvips_version}, svg_sha256, png_href:"/favicon.png", png_sha256,
  png_size}`. Written once, complete, via `writeJsonAtomic`
  (`_shared/libraries/atomic-write`) with
  `.claude/shared/favicon-marks/favicon-assignment.schema.json`. PNG written
  before the record, temp-then-rename.
- D5: Recipe colours are read from the bundle-stamped `tokens.yaml` via
  `parseTokensYaml` (`tokens-css.ts:62`), scheme `light` for `light`/`both`,
  `dark` for `dark`: `bg`=`surface.base`, `ink`=`text.primary`,
  `accent`=`brand.accent`. Read only at a site's first commit or reassign;
  re-renders redraw from the record.
- D6: Letter = `persona.business_name.slice(0,1).toUpperCase()`
  (`01-persona/persona.json`). Frozen in the record; a reassigned site keeps
  its recorded letter even if the persona's `business_name` drifted.
- D7: Plan phase runs in `renderSites` after `versionBySiteId` is computed
  and before ANY write of the run (upgrade intent ledger write,
  `ensureNetworkAssignments`, per-site renders). Order becomes: config/ledger
  read → targets → `versionBySiteId` (read-only) → `planFavicons` → upgrade
  intent write → `ensureNetworkAssignments` → loop. Held set = config sites
  with ledger `current_state !== 'archived'` plus configured sites absent
  from the ledger; a held site blocks exactly its recorded `mark_id`.
- D8: `--favicon-reassign` = `RenderSitesOptions.favicon_reassign?: string[]`,
  repeatable on `run-sites.ts`. Each reassign site must be a render target
  resolving to RENDERER_VERSION (1.7.0), else
  `FAVICON_REASSIGN_NOT_TARGET`. Any target without a candidate halts
  `FAVICON_MARKS_EXHAUSTED` naming the blocked sites and remaining capacity
  per letter.
- D9: Per site before its bundle: `verifyFaviconRecord` redraws from the
  record and compares `png_sha256`. Different bytes → SiteRenderHalt
  `FAVICON_RECORD_MISMATCH` naming the site; draw throws → SiteRenderHalt
  `FAVICON_RENDER_FAILED`. Both precede the bundle so record and dist are
  unchanged.
- D10: Per site after the bundle (and after `renderSiteDist` in dev-source)
  and before `treeHash`: `commitFavicon` writes the already-verified bytes
  for existing records, or builds the recipe from stamped tokens, draws, and
  writes `dist/favicon.png` then the record. First-draw failures halt
  `FAVICON_RENDER_FAILED`; no record or PNG is left, no build record is
  written for that render (today's halt behaviour, design door decision).
  `runFrozenBundle` returns before hashing so the favicon lands inside the
  recorded `dist_tree_hash`.
- D11: `PageContext.assets.favicon: string | null` (required field on
  `SiteAssets`). Dist: `"/favicon.png"`; prepare: `null` → no icon link.
  `render-page.ts:491` emits `<link rel="icon" type="image/png"
  sizes="96x96" href="/favicon.png">` when non-null, importing
  `FAVICON_SIZE`. Three test fixtures get `favicon:` added (trailer-covered
  edits).
- D12: `RENDERER_VERSION` → `"1.7.0"`, `freeze-renderer.ts` run, expectations
  recorded. `favicon-marks` is NOT added to `freeze-renderer.ts`
  `ASSET_FILES`: the bundle needs only compile-time constants.
- D13: Spine fixture re-recorded from a real 1.7.0 `render-fixture-run`:
  copy each site's `07-build` into
  `fixture-network/sites/<site>/07-build/`, verify `SITE_URL_MISMATCH`, and
  change `run-fixture-network.ts:310` build record to `renderer_version:
  '1.7.0'`. Spine stays a recorded-build check.
- D14: Serial-solo run: four units, each a strict prerequisite of the next
  (U1 types/exports → U2 bundle import + freeze → U3 orchestration verified
  by the frozen bundle → U4 fixture re-recorded from a real 1.7.0 run).
- D15: `tsconfig.skills.json` gains `.claude/shared/favicon-marks/**/*.ts`
  and `skills:typecheck` gains the new shared + test files so the library
  compiles under strict mode.
- D16: New helper `scripts/favicon-assign.ts` holds plan/verify/commit so
  `render-sites.ts` stays an orchestrator; `versionDirFor`'s 1.7.0 gate is
  `resolved === RENDERER_VERSION` (equality, not semver range).

## Read-first

- `brief.md`, `design.md` (this folder)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (renderSites
  flow: versionBySiteId :447, upgrade intent :425-446, ensureNetworkAssignments
  :466-478, runFrozenBundle :254, dev branch :289)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (prepare branch
  :784/:800-813, dist assets :816-870, stamped tokens :700-716)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts:491`,
  `templates/context.ts:24-57`
- `.claude/skills/dev-render-satellite/scripts/tokens-css.ts:62-110`
  (`parseTokensYaml`), `run-sites.ts`
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`,
  `fixture-ctx.ts`, `run-render-sites.test.ts`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:300-315,
  :568-580` (spine build record + SITE_URL_MISMATCH)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:55,
  :117` (SiteLedger.current_state, SatelliteNetworkConfig),
  `lib/site-state.ts:1-15`
- `.claude/skills/_shared/libraries/atomic-write/index.ts`
  (`writeJsonAtomic`), `_shared/libraries/tree-hash.ts`
- `.claude/shared/logo-templates/version.json`,
  `_lib/logo-model.mjs:15` (letter rule shape)
- `package.json` (fontkitten@1.0.3 exact, sharp already `^0.35.4`),
  `bun.lock:873`, `tsconfig.skills.json`

## Interfaces

```ts
// .claude/shared/favicon-marks/draw.ts
export const SHAPES: readonly [6 names]
export const ACCENTS: readonly [4 names]
export const FAVICON_SIZE = 96
export function markId(shape, accent, letter): string
export function markCandidates(letter): string[]
export interface FaviconRecipe { catalog_version; library_version; size;
  colors: {bg; ink; accent}; font_file; font_sha256; sharp_version;
  libvips_version }
export interface FaviconDrawInput { shape; accent; letter; recipe: FaviconRecipe }
export function drawFaviconSvg(input): string
export function drawFaviconPng(input): Promise<Uint8Array|Buffer>

// .claude/skills/dev-render-satellite/scripts/favicon-assign.ts
export interface FaviconAssignment { schema_version; site_id; shape; accent;
  letter; mark_id; recipe: FaviconRecipe; svg_sha256; png_href; png_sha256;
  png_size }
export function faviconAssignmentPath(siteRoot): string
export function planFavicons(input: {networkId; config; ledger; targets:
  {siteId; siteRoot; rendererVersion}[]; reassign: string[]}): Map<siteId,
  {kind:'keep'|'new'|'reassign'; record?: FaviconAssignment}>
// throws RenderNetworkHalt FAVICON_REASSIGN_NOT_TARGET / FAVICON_MARKS_EXHAUSTED
export function verifyFaviconRecord(siteRoot, record): Promise<Uint8Array>
// throws SiteRenderHalt FAVICON_RECORD_MISMATCH | FAVICON_RENDER_FAILED
export function commitFavicon(input: {siteId; siteRoot; distDir; mark:
  {kind; record?}}): Promise<void>
// throws SiteRenderHalt FAVICON_RENDER_FAILED

// RenderSitesOptions += favicon_reassign?: string[]
// run-sites.ts += --favicon-reassign <id> (repeatable)
// SiteAssets += favicon: string | null
```

## File checklist (waves)

### Wave 1 — U1: mark library + deps
Owns: `.claude/shared/favicon-marks/` (`draw.ts`, `version.json`,
`favicon-assignment.schema.json`, `fonts/LiberationSans-Bold.ttf`,
`fonts/LICENSE`), `package.json`+`bun.lock` (fontkitten@1.0.3 exact),
`tsconfig.skills.json` include, `package.json` skills:typecheck file list.
Prereq: none. Font: download Liberation Fonts 2.1.5 release
(github.com/liberationfonts/liberation-fonts), commit TTF + OFL LICENSE.

### Wave 2 — U2: bundle emit + freeze 1.7.0
Owns: `scripts/render-page.ts` (line 491), `templates/context.ts`
(`SiteAssets.favicon`), `scripts/site-dist.ts` (assets `favicon:
"/favicon.png"` / `null`), `scripts/render-sites.ts` (RENDERER_VERSION bump
only), `renderers/1.7.0/` + `modules.json` + `test/fixtures/
renderer-expectations/1.7.0.json` (via freeze-renderer.ts). Test-file edits
(carried under `Test-Change` trailer): `test/render-page.test.ts:26`,
`test/photo-emission.test.ts:43`, `test/variant-geometry.test.ts:83` — add
`favicon: '/favicon.png'` to `SiteAssets` literals.
Prereq: U1 (bundle imports `marks` constants).

### Wave 3 — U3: orchestration
Owns: `scripts/favicon-assign.ts` (new), `scripts/render-sites.ts` (plan
phase, verify, commit, `favicon_reassign` option), `scripts/run-sites.ts`
(flag), `.claude/skills/dev-render-satellite/SKILL.md` (one line for the new
input). Uses committed test assets: `test/favicon-e2e.test.ts`,
`test/render-fixture-run.ts` flags, `test/fixture-ctx.ts` shared-copy support.
Prereq: U2 (frozen 1.7.0 must exist before the e2e runs green).

### Wave 4 — U4: spine fixture + docs
Owns: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/
site-{1..4}/07-build/` (re-recorded from a real 1.7.0 run),
`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:310`
(`renderer_version: '1.7.0'`). Prereq: U3.

Every wave holds one unit → serial-solo; implement-issue's rule has A
implement all units itself.

## Verification map (criterion → proof)

| # | Proof | Command | Catches | Size | Rerun |
|---|-------|---------|---------|------|-------|
| 1 dist link+PNG+record | favicon-e2e "render gives every site…" | `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` | missing record/png/link, logo-as-icon | minutes | any favicon or bundle change |
| 1 previews | favicon-e2e "photo-gate preview…" + photo-gate.test.ts edit | same + `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | icon on preview pages | minutes | same |
| 2 distinct+redraw | favicon-e2e first test | same | collision, nondeterministic draw, sha drift | minutes | same |
| 3 re-render stable + mismatch | favicon-e2e "re-render keeps record…" | same | recipe re-read, record drift, late halt | minutes | same |
| 3 catalog append | favicon-marks "catalog is 6×4…" | `bun test ./.claude/skills/dev-render-satellite/test/favicon-marks.test.ts` | catalog reorder/resize | seconds | same |
| 4 reassign + not-target | favicon-e2e reassign tests | favicon-e2e | broad reassignment, late halt | minutes | same |
| 5 exhausted new+reassigned | favicon-e2e exhausted tests | favicon-e2e | write-before-halt, wrong code/naming | minutes | same |
| 6 archived release | favicon-e2e held test | favicon-e2e | wrong held set | minutes | same |
| 7 draw failure | favicon-e2e break-draw test | favicon-e2e | fallback, partial artifacts | minutes | same |
| 8 old pin | favicon-e2e old-pin + `test:renderer-expectations` | favicon-e2e + `bun run test:renderer-expectations` | favicon leaking into 1.6.3 dists | minutes | same |
| 9 fontconfig | favicon-marks FONTCONFIG_FILE test | favicon-marks.test | `<text>`/font rasterisation | seconds | same |
| 10 distinct bytes + stamped tokens | favicon-marks "different shape…" + e2e recipe-colour assertions | both files | collapsed marks, wrong token scheme | seconds/minutes | same |

Intended red at plan.synthesis:
- `favicon-marks.test.ts`, `favicon-e2e.test.ts`: `Cannot find module
  '../../../shared/favicon-marks/draw'` (whole-file import error).
- `photo-gate.test.ts`: `expect(html).not.toContain('rel="icon"')` fails —
  preview head carries `<link rel="icon" type="image/svg+xml"
  href="../logo.svg">`.

Checks: `test_changed`, `selftest`, `cheap` (configured). Leaf tests: the
three files above. Whole-suite: none added.

## Docs

- `.claude/skills/dev-render-satellite/SKILL.md`: add `favicon_reassign`
  input line (one line).

## Noted limitation

- Brief cites `render-page.ts:491` logo-as-icon; the same line emitted the
  icon on photo-gate previews until this leaf. Fixed as part of criterion 1.
- `logo-model.mjs:15` reads `persona.brand_name`, not `business_name`; the
  design mandates `business_name` for favicons (design wins; noted for
  review).
