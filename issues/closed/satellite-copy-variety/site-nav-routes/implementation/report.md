# Implementation report: site-nav-routes

Serial-solo run (config `subagents`, every plan wave holds one unit → A implements all three units itself). Base `3dece174f` (origin/main), head `e82ad91d6`, 6 commits.

## What changed

| Commit | Files | Content |
| --- | --- | --- |
| `ee9d78af9` | `chrome-copy.ts`, `render-sites.ts`, `check-chrome-set.ts`, `verify-network.ts`, `chrome.schema.json`, `record-satellite-write-stage.ts`, `chrome-gate.test.ts` | U1: `ChromeNavRule` (`roots`/`routes`), `siteUsesNavRoutes`, version resolution via `resolveRendererVersion` (upgrade intent → build record → 1.12.0) in both chrome checks, omitted-root home-link check in verify, `nav_routes` in schema |
| `0524d4ff9` | `site-dist.ts`, `site-package-render.ts`, `renderers/1.12.0/*`, `renderer-expectations/1.12.0.json` | U2: `SiteInputs.chrome`, `packageNav` consumes `nav_routes` (fallback preserved), 1.12.0 re-frozen + expectations re-recorded |
| `396cfaf7d` | `chrome-copy-instruction.md`, `prep.md`, `repair-chrome.md`, `write-satellite-content/SKILL.md`, `dev-render-satellite/SKILL.md` | U3: both contracts documented, repair items for nav_routes findings |
| `e82ad91d6` | `verify-network.ts` | lint fix: `let chrome: ChromeJson` (noImplicitAnyLet) |

## Key contract

- `chrome.json` carries `nav_routes: string[]` (ordered selection) + `nav_labels` (exact cover) on sites resolving ≥1.12.0; each route must be in the sitemap, non-noindex, unique. Below 1.12.0 the roots contract applies and `nav_routes` is refused (frozen renderers can't consume it).
- Omitted section root must be linked from the home page body (verify-only rule; prep can't see bodies).
- `nav_routes` absent from a package-site chrome → renderer keeps the old depth-0+roots fallback (design-check preview path).

## Commands run and results

- `check chrome-gate-u1c: 0` — 15/15 pass (`implementation/check-chrome-gate-u1c-1793066486379-587593.log`)
- `check verify-network-u1: 0` — 69/69 pass (`implementation/check-verify-network-u1-1793066491554-588153.log`)
- `check freeze-1.12.0: 0` — re-frozen bundle + re-recorded expectations (`implementation/check-freeze-1.12.0-1793066575583-591862.log`)
- `check site-nav-routes-e2e-u2: 0` — C1 proof, 147 s wall (`implementation/check-site-nav-routes-e2e-u2-1793066726632-592142.log`): every dist page of both chain seed sites emits the written `nav_routes` order + labels through the audited design chain + frozen bundle
- `check chrome-copy-unit: 0`, `check dedupe-chrome: 0`, `check render-frozen-nav-u2: 0`, `check site-package-render-u2: 0`
- `check build-record-nav-order: 0` (plan-time, C5 green)
- `bun run hooks:typecheck` clean
- `akrogon verify` on head e82ad91d6: `verify cheap: 0`, **leaf green** (`implementation/check-cheap-1793067093297-621160.log`)

## Criterion → evidence

1. **1.12.0 fixture site renders nav_routes order on every page** — `site-nav-routes-e2e-u2` green (was red at test commit: fallback nav emitted).
2. **Bad routes refused by gate + verify; passing selection renders** — `chrome-gate-u1c` cases (outside-sitemap, noindex, duplicate, missing, subset pass, upgrade resolution) + `verify-network-u1` variants; the rendered selection is the seed fixture proven by C1.
3. **Omitted root unlinked from home refused naming the root** — `verify-network-u1` pair: unlinked → `chrome_copy_invalid nav_routes:/about`; linked → clean.
4. **<1.12.0 keeps roots+About, checked as today** — gate legs in `chrome-gate-u1c` (old-shape pass, `nav_routes` refusal, missing-label refusal, upgrade override) + `render-frozen-nav-u2` green (1.11.3 bundle output unchanged).
5. **nav-order-only change stales the build** — `build-record-nav-order` green (`input_hashes.chrome` hashes the file bytes).

## Notable events

- **Fixture corrections during implement** (allowed exception): `chrome-gate.test.ts` `writeBuildRecord` now emits a schema-valid record (`parseBuildRecord` requires every field) and the noindex sitemap page gained `display_title`; both committed under the U1 `Test-Change:` trailer.
- **`akrogon verify` first run red on lint**: "Found 1 error" traced to `noImplicitAnyLet` on my `let chrome;` in `verify-network.ts` (Biome internal severity escalation, not a rule change); fixed in `e82ad91d6`, verify green.
- **`verify --known-red` detour**: base log was reused from the renderer-package-cutover leaf; after the lint fix the comparison became moot.

## Known limitations

- Whether real prep sessions pick useful menus stays unproven until the live run (design doc).
- `renderer-upgrade.json` gates version resolution only where the file exists (design-prep / fixture design-plan); `--upgrade` CLI flags alone leave gates resolving from the build record — same reachable resolution `renderSites` applies.
- Package-site chrome absent → fallback nav (deliberate, for design-check previews produced before content prep).
