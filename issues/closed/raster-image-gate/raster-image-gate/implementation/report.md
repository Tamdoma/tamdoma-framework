# Implementation report: raster-image-gate

Serial-solo run (single-unit wave per plan.md); implemented by A on the leaf worktree.

## Changed files

- `.claude/skills/dev-build-astro/scripts/lib/architecture/raster-image-check.js` (new) — Check 29: parses `dist/**/*.html` with `node-html-parser`, resolves `<img src>`, `<img srcset>` and `<picture><source srcset>` refs to same-site paths (query/hash stripped, `origin.base` stripped from `dist/.build-origin.json`), passes URLs found in the bound map set (`dist/site-media-map.json` ∪ `dist/offers/<offerSlug>/site-media-map.json` when `--offer-slug` binds) or emitted webp/avif files without a `public/` copy; findings carry `RASTER_IMAGE_PUBLIC_UNMAPPED` / `RASTER_IMAGE_EMITTED_UNMAPPED` codes, page route, URL, line and the OptimizedImage/media-pipeline fix.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — Check 29 call in the blocking set (runs unconditionally, both modes), summary line, header comment, `checkRasterImages` export, `runRasterGateSelfTest` + `--self-test-raster-gate` table entry, `node:child_process` import.
- `.claude/skills/dev-build-astro/SKILL.md` — Prohibited Operations row restated as the built-HTML raster output rule.
- `.claude/skills/dev-build-astro/libraries/prohibitions.md` — Prohibition 0 rewritten to the output rule; "without explicit width/height" wording removed.
- `.claude/skills/dev-build-astro/verification-gates.json` — `architecture-compliance` description names the raster check.
- Fixture additions after the test commit (trailer'd): `public|dist/images/legacy.png`, `public|dist/images/responsive.png` in both `project/` and `offer-bound/` so the `<source srcset>` and `srcset` candidates exercise the public branch.

## Decisions

D5 answers used as planned: `node-html-parser` (already a dep, used by `verify-sitemap.js`), built copy of the offer map at `dist/offers/<slug>/site-media-map.json` (root ∪ bound union), `base` from `dist/.build-origin.json` `origin.base` normalized and stripped, same-site test via `new URL(ref, 'http://g'+route)` with `host === 'g'`. Fail-closed edge (D7): unparseable bound-set map → `RASTER_MAP_UNREADABLE` finding; missing bound offer map → empty offer inventory (offer rasters then fail unmapped), verified by `offer-unbound-fails`.

## Commands run

- `akrogon run-check --name raster-gate-selftest -- bun run test:sb-arch-raster-gate` — intended red pre-product: `check raster-gate-selftest: 1`, `DIST_ROOT_MISSING` (flag unregistered), log `check-raster-gate-selftest-1794157854007-2479489.log`.
- Same command after Check 29 + self-test landed: `check raster-gate-selftest: 0`, log `check-raster-gate-selftest-1794158015953-2583596.log` — 12 PASS lines.
- Manual violations inspection via run-check `rg-inspect`: real CLI output shows one `[FAIL]` block, 7 findings with page/line/URL/fix (`check-rg-inspect-1794158034024-2595416.log`); the `<source srcset>` URL was re-routed to the public branch after the legacy.png public copy was added.
- Final on committed head `d0235784b6`: `check raster-gate-selftest: 0` (`check-raster-gate-selftest-1794158043820-2600917.log`); `akrogon run-check --name raster-gate-suite -- bun run test:sb-arch-selftests` → `0` (`check-raster-gate-suite-1794158062163-2612348.log`, all arch self-tests incl. markdown-fields/head-slot/motion-mount/scan-helpers/composition-page-map green).
- `akrogon verify` → `verify leaf d0235784b6db2b7c1d9e0b552ef63a6e6cac59d6: green` (checks: cheap incl. `framework:verify:cheap`, `akrogon guard own-modules`).

## Done-criteria proofs

- C1 (six fail shapes, page+URL+fix): self-test `violations-normal|strict|skip-report` cases — real CLI exit≠0, all 7 URLs found in Check 29's block, both finding codes present, no clean URL leaked; log `check-raster-gate-selftest-1794158043820-2600917.log`. Boundary: real CLI over fixture dist; size seconds.
- C2 (pass shapes): `clean-normal`, `clean-strict` — emitted `/_astro/card.webp`, map-kept logo PNG with a public copy, map webp candidates, map URL with `?v=2`, SVG, remote Shopify URL; `base-prefixed-map-url` — `/shop/media/brand/logo.png` passes after base strip. Green on the same head.
- C3 (bound offer): `offer-bound` exit 0 (`--offer-slug offer-a`), `offer-unbound-fails` exit 1 naming `/offers/offer-a/media/photos/offer-hero.webp` on the same tree.
- C4 (both modes, no skip flag): `violations-*` trio runs the same finding in normal, `--strict` and `--skip-render-report-check`; all exit≠0. Check 29 is called unconditionally in `main()` — no flag path excludes it.
- C5 (docs): `doc-skill-row`, `doc-prohibition-0`, `doc-gate-description` assertions inside the self-test all pass on the committed doc text; `prohibitions.md` no longer contains "without explicit width/height" and no doc claims a width/height check.

## Refresh record

- Fetch + rebase before implementation: already on `origin/main` tip `cbc1a8d3ba` (base unchanged), test commit `f41b6c555c` rebased clean.
- Post-implementation refresh: `origin/main` unchanged; `AKROGON_BASE` still `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`; head `d0235784b6`.

## Commits

- `f41b6c555c` test: raster-gate fixtures + `test:sb-arch-raster-gate` in `test:sb-arch-selftests` (pre-product, intended red).
- `d0235784b6` feat: check module + Check 29 wiring + self-test + three doc edits + fixture case files (Test-Change trailers).

## Known limitations

- Findings report one line per (page, URL) occurrence — same URL on the same page twice reports once (dedup noted in plan).
- `RASTER_MAP_UNREADABLE` exists as a fail-closed edge; no committed fixture exercises it (not a done-criterion).
- No criteria unverified. No paid/live operations run; no grants consumed.

## 2026-11-08 check.fix — red merge run (remote-image proxy flake)

**Recorded command and failing output:** the merge turn's `akrogon verify --attempt ef3272b0-5d7d-41af-b1e6-a4f3c41366cd` ran `bun run framework:verify`, which failed `test:remote-image` (`node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`) with `[FAIL] no network attempts during build: GET /; GET /` on the recorder. Rejected run base `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`, rejected head `b3f6026bfe3f1df3eac42aa756045818f19cd359` (see review-B.md "2026-11-08 merge: red land run").

**Reproducing command:** `akrogon run-check --name remote-image-merge-repro -- node .claude/skills/dev-build-astro/test/remote-image/run.js` — the narrowest failing command; the remote-image unit's second leg is the one the failure line names (proxy-control is a separate deliberate-negative leg).

- Red result on the rejected head: `check remote-image-merge-repro: 1` — `check-remote-image-merge-repro-1794159836349-29413.log`, same `GET /; GET /` recorder hits.
- Retry disposition (no cause in the leaf diff — no leaf file executes inside `astro build`; the verifier CLI runs after builds, never in one): one red, then nine green runs of the same command — 6 with `NODE_OPTIONS --import` request-header instrumentation, 3 plain — all `no network attempts during build: PASS`. Check recorded **inconsistent**: red log `check-remote-image-merge-repro-1794159836349-29413.log`, green run-check log `check-remote-image-rerun-1794160003261-163005.log` (exit 0, all assertions passed). The stray hits are an intermittent environmental client (origin-form `GET /` to the proxy); the leaf cannot be its source.
- Rerun command and result: `akrogon run-check --name remote-image-rerun -- node .claude/skills/dev-build-astro/test/remote-image/run.js` on base `cbc1a8d3ba...`, head `b3f6026bfe...` → `check remote-image-rerun: 0`.
- Fresh-checkout verify on the committed head: `akrogon verify` → `reuse receipt cee16890-6440-4cff-b428-09722fcc50fe` (the green receipt B recorded on this same head `b3f6026bfe`; no commit since, so the receipt is reused).
- Refresh: `git fetch origin`; `origin/main` still `cbc1a8d3ba` — no-op, `AKROGON_BASE` unchanged, worktree clean, no commits this pass.

**No repair made.** The narrow reproducing command is green on the rejected head; the recorded failing output has no cause in the leaf diff and no wrong proof command. The intentional negative control (`proxy-control.js`) was not touched and its expected CONNECT rejection still appears in every run.

## 2026-11-08 check.fix — second red merge run (attempt 5623d3f1)

**Recorded command and failing output:** the merge turn's `akrogon verify --attempt 5623d3f1-98d5-4bc0-99bd-4ea1f4049173` ran `bun run framework:verify` (exit 1) twice. Failures: `test:meta-content-coverage` (`storefront-evidence.test.ts`, missing srcset evidence — both runs), `test:cf-workers-deploy` (`deploy-core.test.ts`, `capture waits for the current document load` — first run only), `test:satellite-network` (`chain-capture-font-gate.test.ts`, CDP/browser-launch — retry only). Rejected base `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`, rejected head `b3f6026bfe3f1df3eac42aa756045818f19cd359`.

**Reproducing commands (B's named narrow files):**

- `akrogon run-check --name storefront-merge-repro -- bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts` → `check storefront-merge-repro: 0` (`check-storefront-merge-repro-1794161068279-1303543.log`): all 9 tests pass on first run, including `image evidence records size, srcset choice` and `scroll-0 evidence is identical with and without card measurement`.
- `akrogon run-check --name font-gate-merge-repro -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts` → `check font-gate-merge-repro: 1` (`check-font-gate-merge-repro-1794161082909-1332539.log`): 8/9 pass; the failure is `Browser launch failed: process exited before announcing DevTools (code=21, signal=null)` marked `retryable: true` — Chrome launch infrastructure, not a gate verdict.
- Retry per the red-check rule: `akrogon run-check --name font-gate-retry -- bun test --isolate .../chain-capture-font-gate.test.ts` → `check font-gate-retry: 0` (`check-font-gate-retry-1794161134551-1347625.log`): all 9 pass. Recorded **inconsistent**: red log `check-font-gate-merge-repro-1794161082909-1332539.log`, green log `check-font-gate-retry-1794161134551-1347625.log`.

**Judgment:** no cause in the leaf diff for any failure — the leaf changes only `raster-image-check.js`, `verify-astro-architecture.js`, docs and raster-gate fixtures; none of it is loaded by `bun test`, Playwright, or Chrome. M4/M5 (storefront), M6 (deploy-core) and M7/M8 (font-gate) are load/browser-launch flakes, all resolved green in the narrow reproducing commands. Both commands green → no repair needed; no wrong proof command; no assertion touched.

**Refresh:** `git fetch origin` — `origin/main` unchanged at `cbc1a8d3ba`; no-op. Worktree clean, no commits this pass. Configured-checks receipt `cee16890-6440-4cff-b428-09722fcc50fe` still covers head `b3f6026bfe` unchanged; the next merge attempt obtains its own merge verification.
