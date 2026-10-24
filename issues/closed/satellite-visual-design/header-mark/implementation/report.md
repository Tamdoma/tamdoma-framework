# Implementation report: header-mark

Serial-solo run (config `implement: subagents`, every plan wave holds one
unit). A implemented all three units itself; no sub-briefs, no workers.

Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12` (origin/main after refresh)
Head: `89824c1af5085d1aa901cfebc4bd9fc5e250c964`

## Refresh

Fetched origin, rebased `header-mark` onto `origin/main`: base moved
`c57a71350` → `a66a2ff9e`, red-test commit re-landed as `c7a3be865`. No
conflicts.

## Commits

| Commit | Contents |
|--------|----------|
| `c7a3be865` | Red tests (committed in plan phase): brand/mark assertions, flipped preview assertions, SiteAssets literal updates, viewport mark case |
| `8ca2d9d62` | U1: header brand = favicon mark + name once; `site-logo`→`site-mark`; `SiteAssets` drops `logo`, `favicon: string`; prepare `../favicon.png`; dist drops `logo.<hash>.svg`; `no-photos-page.html` golden re-recorded |
| `05b98bdf1` | U2: `RENDERER_VERSION`/`modules.json` → 1.9.2; `renderers/1.9.2/` sealed (bundle, modules, assets, `upgrade-note.md`, closure, runtimes); `renderer-expectations/1.9.2.json` recorded; fav-e2e upgrade stub repinned |
| `89824c1af` | U3: photo-gate `planFavicons` before writes + per-site verify/commit into `06-images/` gated on current renderer; `photo-gate.md` outputs line |

## Criterion proofs

| # | Criterion | Command | Head | Result | Log |
|---|-----------|---------|------|--------|-----|
| 1 | Header mark + name once, no logo image; bytes equal record; preview `../favicon.png` | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` | 89824c1af | 14 pass 0 fail | `check-u3-favicon-e2e-1792617669362-2898481.log` |
| 1 | Per-site brand line + no logo.*.svg in dist/assets | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | 89824c1af | 16 pass 0 fail | `check-u3-run-render-sites-1792617685546-2900872.log` |
| 1 | Unit markup (header brand, icon link) | `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts` | 8ca2d9d62 (code unchanged since) | 29 pass 0 fail | `check-u1-render-page-1792617525910-2888642.log` |
| 2 | Prepare produces first record + PNG; render reuses it | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` | 89824c1af | 29 pass 0 fail | `check-u3-photo-gate-1792617650745-2897400.log` |
| 3 | logo.svg consumer inventory + dist drop | run-render-sites asserts no `logo.*.svg` in dist/assets (above); inventory below | 89824c1af | pass | same log |
| 4 | Header surface per declared theme mode, 360 + 1440 | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts` + capture PNGs | 89824c1af | 12 pass 0 fail + captures | `check-c4-viewport-fit-1792617971030-3025754.log`, `c4-captures/` |
| 5 | Frozen 1.9.2; old versions reproduce recorded output | `bun run test:renderer-expectations` | 89824c1af | all versions PASS incl. 1.9.2; source == frozen 1.9.2; old-pin scenario pass | `check-c5-expectations-1792617702165-2905180.log` |
| 5 | Upgrade note names the change | `renderers/1.9.2/upgrade-note.md` authored pre-freeze, sealed in `closure.json` (sha `4739d5ce…`) | 89824c1af | present | this report |

Other targeted proofs: `u1-unit` (variant-geometry + photo-emission +
readable-outbound-links) green on `8ca2d9d62` after the fixture re-record;
`bun run hooks:typecheck` green on `89824c1af`; `u2-freeze` exit 0
(recorded `1.9.2` expectations during the freeze).

`akrogon verify` on head: `verify leaf 89824c1af…: green`
(`check-cheap-1792617957606-2962177.log`, wall ~5 min).

## Red record (planned tests on the base)

`implementation/check-red-*.log`: render-page 21 fail (`esc` on missing
`assets.logo` + brand assertions), site-dist-photos 1 fail
(`../logo.svg` vs `../favicon.png`), viewport-fit 9 fail (`esc` +
`site-mark` selector), photo-gate 1 fail (ENOENT record),
favicon-e2e 2 fail (no `site-mark`, no preview icon link/PNG),
run-render-sites 1 fail (brand/logo-file assertions).

## Deliberate break → test

Header brand: removing `assets.favicon` from the prepare ctx would re-break
`site-dist-photos` (`src="../favicon.png"`) and preview assertions —
verified implicitly: the same assertions were red against the old
`../logo.svg` prepare before the change.

## logo.svg consumer inventory (criterion 3)

- Producer: `design-bootstrap-image-slots` `generate-logo.mjs` via
  `run-bootstrap` → `06-images/logo.svg`. Kept: `BOOTSTRAP_SVGS` stamp
  contract requires it on every prepare/render and older pinned bundles
  still copy it into their `dist/assets/` and preview roots.
- Renderer consumers: `render-page.ts` header `<img>` (was the only markup
  consumer) → replaced by `img.site-mark`; `site-dist.ts` dist copy +
  prepare `assets.logo` → removed. `dist/assets/logo.<hash>.svg` no longer
  ships (asserted absent in run-render-sites).
- `og-card-template.svg`: generated from tokens + persona text; never embeds
  logo.svg. Unchanged.
- `02-schema` payloads, audit, deploy: no `logo.svg` reference found in
  `arch-discover-page-schema`, fixture payload producers, audit or deploy
  paths. Unchanged.
- Fixture tooling `fixture-network/tools/record-model-artifacts.ts`: emits
  its own `<img src="/logo.svg">` model artifacts and keeps `logo.svg` in
  its own keep-list. Unchanged (it records model artifacts, not renderer
  output).

## Criterion 4 evidence

Fixture `tokens.yaml` theme modes after the real render: site-1 `both`,
sites 2-4 `dark`. `.bg-surface-*` binds light vars when `theme_mode: both`
(the dark `@media` block declares tokens the utility classes never
reference), so site-1's rendered header surface is light under either
emulation; rendered schemes exercised are light surface (site-1) and dark
surfaces (sites 2-4). `blepsis render_html` has no color-scheme flag, so
`both`'s dark gate cannot be forced; its token declarations are unused by
surface classes anyway (checked: 24 `--bg-light-*`/`--fg-light-*` var
references, 0 dark).

Captures (real `blepsis render_html` on a static server of each rendered
dist, home page, header rows at 360 and 1440 px wide):
`c4-captures/site-{1..4}-{360,1440}.png` — every capture shows the letter
mark PNG left of the business name on the scheme surface; the mark decodes
and reads at the `viewport-fit`-asserted heights (32 px standard, 20 px
nav-minimal).

## Wall times (minutes-sized commands)

- `test:renderer-expectations`: ~13s (all frozen versions replay; recorded
  size class hours, actual fast).
- favicon-e2e: ~12s; run-render-sites: ~14s; photo-gate +
  site-dist-photos: ~40s; viewport-fit: ~3s (Chromium already cached).
- `render-fixture-run.ts` (C4 capture basis): ~90s.
- `akrogon verify` (cheap): ~5 min.

## Limitations

- A bare `mode:"prepare"` bundle call outside the gate emits preview pages
  referencing `../favicon.png` without a PNG when no record exists
  (`site-dist-photos` exercises that shape); production prepare is always
  photo-gate, which commits the file.
- Recorded fixture-network `07-build` data (renderer 1.7.0) still shows the
  old logo header — recorded input, not regenerated by this leaf; its tests
  never open those files' markup.
- Old pinned renderers keep their template-logo previews and dists by
  design; prepare favicon production is gated on
  `plan.rendererVersion === RENDERER_VERSION`.
