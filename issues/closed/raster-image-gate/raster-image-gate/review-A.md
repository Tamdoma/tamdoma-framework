# Review A: raster-image-gate

Base: cbc1a8d3ba61ae7c2d192c956dbf83361eff210c
Reviewed head: d0235784b6 feat(raster-image-gate): same-site raster URL check in architecture gate
Commits: f41b6c555c (fixtures + package script), d0235784b6 (feature + docs + fixture case rewrites, Test-Change trailers present)

## Diff scope

- New `.claude/skills/dev-build-astro/scripts/lib/architecture/raster-image-check.js` (~177 lines): parses dist HTML with `node-html-parser`, resolves `<img src>`/`<img srcset>`/`<picture><source srcset>` same-site paths against route, strips `base`, matches against `dist/site-media-map.json` plus `dist/offers/<slug>/site-media-map.json` when `--offer-slug` binds; fail-closed `RASTER_MAP_UNREADABLE`, `RASTER_IMAGE_PUBLIC_UNMAPPED`, `RASTER_IMAGE_EMITTED_UNMAPPED` (webp/avif-only dist escape).
- `verify-astro-architecture.js`: Check 29 header line, require, blocking insertion after Check 28, summary line, `runRasterGateSelfTest` + `--self-test-raster-gate` + `spawnSync` import, `checkRasterImages` export.
- `verification-gates.json` description, `SKILL.md` prohibited-ops row, `libraries/prohibitions.md` Prohibition 0, `package.json` selftest wiring, `fixtures/raster-gate/{project,offer-bound}` pair.

## Verification evidence

- check rg-selftest-review: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-rg-selftest-review-1794158367268-2819133.log — all 12 self-test assertions pass on re-run.
- check rg-emit-demo4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-rg-emit-demo4-1794158382795-2830365.log — F1 probe; mapped raster whose filename contains a space is flagged `RASTER_IMAGE_EMITTED_UNMAPPED` anyway.
- Plan P1–P5 checked against the diff: all hold. Offer-bound pass + unbound fail + `violations-strict` blocking verified by the self-test run above.

## Findings

- F1 (Fix): `raster-image-check.js` compares `new URL(ref).pathname` — which is percent-encoded — against raw map URLs and raw filesystem paths (`site-media-publisher.ts` writes `rawUrlPath` straight from source filenames, no sanitization). A published raster whose filename contains a space or other encoded character (e.g. `my pic.png`) resolves to `/media/photos/my%20pic.png`, misses `mapUrls` and `public/` lookups, and fails `RASTER_IMAGE_EMITTED_UNMAPPED` (png) or `PUBLIC_UNMAPPED` despite being a compliant mapped asset. Same applies to the emitted-escape branch: a legit `x.webp` emit in dist whose name carries a space is flagged because `existsSync(distRoot + '/x%20y.webp')` is false. Reachable on real consumer assets; blocks a compliant build. See Repair brief.

## Non-blocking nits

- N1: `runRasterGateSelfTest` unconditionally overwrites `dist/second/index.html`, so the committed copy of that fixture page is dead weight — the test only ever reads its own written version. Harmless duplication between README description and reality.
- N2: `srcset` URLs with raw spaces would split mid-URL (they're not srcset-parseable anyway); an encoded `%20` srcset hits the same F1 path.

## Verdict

Changes requested. One defect inside the leaf's own new module, one-condition repair, no scope expansion.

## Repair brief (for slot B)

- Required outcome: a same-site raster URL whose filename contains percent-encoded characters still resolves to its mapped/published/raw-dist file. `<img src="/media/photos/my%20pic.png">` with map `url` `/media/photos/my pic.png` and `public/media/photos/my pic.png` present passes clean.
- Likely repair: in `checkRasterImages` (raster-image-check.js, after line ~140-157), decode the resolved pathname before matching — e.g. `const decoded = decodeURIComponent(pathname)` with a `try/catch` that keeps the encoded value on malformed escapes (a literal bare `%` in a filename). Use the decoded path for `mapUrls.has`, `RASTER_EXT` test, `existsSync(publicRoot + ...)`, and `existsSync(distRoot + ...)`. Alternative: keep both `sitePath` and decoded forms in a small `paths` list and check membership/existence against either — equivalent; pick whichever reads cleaner.
- Tests to rerun: `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-raster-gate` and `bun run test:sb-arch-selftests`. Add a fixture line to `dist/index.html` (or the mutation step) covering an encoded-space URL that maps cleanly, so the self-test pins the decode path.
- Explicitly out of scope: `--offer-slug` gate-arg wiring (pre-existing gap identical to Check 21), `RASTER_MAP_UNREADABLE` fixture coverage, `dist/second/index.html` committed content (N1).
- Risks: none material — decoding widens matching to the byte-faithful filename, it cannot accept a URL that decodes to nothing on disk or in the map.
