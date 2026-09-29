# Implementation report: canonical-gates

Base: `17c2d82de9db17824adeaa42f7c846a21c4862bb`
Head: `c9273fcbd` (5 worker commits + 1 B repair, all on lane branch `canonical-gates`)
Mode: delegated, two waves (U1+U2+U3, then U4+U5). All worker worktrees removed before the full suite.

## Changed files and reasons

- `kit/pattern-build-origin.cjs` (new, U1): `build-origin` integration; `astro:config:done` captures resolved site/base, `astro:build:done` writes `dist/.build-origin.json`. Hook names confirmed against installed astro@7.3.3 types (`integrations.d.ts` carries both hooks; `dir` is a `URL`, resolved with `fileURLToPath`).
- `kit/pattern-astro-config-template.mjs` (U1): imports and registers `buildOrigin`.
- `scripts/verify-sitemap.js` (U2 + B repair): origin reader with `SITEMAP_ORIGIN_MISSING`/`SITEMAP_ORIGIN_MALFORMED` (both point at `kit/README.md "Existing-site canonical repair"`), standalone `expectedPageUrl` (no `pageUrl`/`normalizePathname` import in the builder; parity use of the normalizer untouched), head check with the four `HEAD_*` families via `node-html-parser` on `head` only, `SITEMAP_DIRTY_LOC` exact-match per loc, 404.html skipped. B repair: garbage `site` values now emit `MALFORMED:invalid site url` instead of an uncaught `TypeError` from `new URL`.
- `scripts/fixtures/sitemap/*` (U2 + B repair): 12 new plan cases plus `origin-malformed` (U2 extra) and `origin-bad-site` (B repair); `pass` and `over-limit-multifile-pass` gained records, correct tags and exact-string locs; every other old fixture except `missing` gained a valid record. All hand-written, no `pageUrl` import.
- `scripts/verify-404.js` (U3): head-scoped robots token-equality check (`FOUR_OH_FOUR_NOINDEX_MISSING`) and zero-tag check (`FOUR_OH_FOUR_TAGGED:<tag>`); existing missing/empty/refresh behavior and order unchanged; `expectStatus` now asserts finding prefixes.
- `scripts/fixtures/verify-404/*` (U3): 8 new hand-written cases.
- `verification-gates.json`, `subroutines/phases/verification-gates.md`, `kit/README.md` (`## Existing-site canonical repair`), `subroutines/phases/whole-skill-default.md` (U4): gate descriptions, bullets/commands/report/recovery rows, repair section, Phase 2 copy step.
- `test/mpa-navigation/build-origin.cjs` (new, U5): byte-equal copy (`cmp` clean) of the kit file.
- `test/mpa-navigation/astro.config.mjs` (U5): registers `buildOrigin`.
- `test/mpa-navigation/run.js` (U5): negative phase — temp copy in `os.tmpdir` (node_modules symlinked), `BaseLayout.astro` canonical default reverted to `Astro.url.href` in temp only, rebuilt with `SITE=http://localhost`, `verify-sitemap.js` asserted nonzero with `HEAD_TAG_MISMATCH`, temp removed in `finally`.

## Commands run with results

Worker red/green (pasted from returns, logs in `/tmp/canonical-gates-u{N}.log`):
- U1: temp hook-simulation red (`MODULE_NOT_FOUND`) then green (`{"site":"https://example.com","base":"/docs"}`, exact bytes asserted).
- U2: `bun run test:sitemap-shape` red (new cases fail open, e.g. `head-missing-tag expected exit 1, got 0`) then green (`[PASS] sitemap-shape fixtures verified`, 27 cases).
- U3: `node scripts/verify-404.js --self-test` red (all 7 negative fixtures exit 0) then green (`[PASS] verify-404 fixtures verified`).
- U4: `bun run lint` fails (see below); parity 17/17, contracts ok.
- U5: `bun run test:mpa-navigation` exit 0 including negative phase (`HEAD_TAG_MISMATCH:/:canonical:expected=http://localhost/:actual=http://localhost/index.html`, etc.).

Lane verification by B after all picks plus repair:
- `bun run test:sitemap-shape` → `[PASS] sitemap-shape fixtures verified` (28 cases with `origin-bad-site`).
- `node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test` → `[PASS] verify-404 fixtures verified`.
- `bun run test:sitemap-finalizer` → `[PASS] sitemap finalizer architecture fixtures verified`, `[PASS] sitemap finalizer fixtures verified`.
- `bun run test:site-url` → `[PASS] site URL architecture fixtures verified`.
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run hooks:selftest` → 1857 pass, 0 fail.
- `bun run test:mpa-navigation` (with `BROWSER_CORE_RUNTIME_DIR=/tmp/cg-lane-browser-core`; the shared profile is locked by a live sibling Chrome, same isolation U5 used) → `mpa-navigation: ok`, all 15 gates pass, negative phase emits `HEAD_TAG_MISMATCH` and passes. Full log: `/tmp/canonical-gates-lane-mpa.log`.
- `grep -rn "Astro.url.href" .claude/skills/dev-build-astro/test/mpa-navigation/src/` → no matches.
- `bun run lint` → 11 errors, byte-identical counts on a clean base worktree (11 errors / 1179 warnings / 4761 infos both sides). Lint config includes only `**/*.ts`; this diff touches zero `.ts` files, so the failures are pre-existing and unrelated. AC7's lint clause is therefore read as no-new-diagnostics, which holds.

## Playwright trace paths (AC6)

Under `.claude/skills/dev-build-astro/test/mpa-navigation/`:
- `test-results/form-archetype-form-archet-2eca4-emap-omits-archetype-routes-chromium/trace.zip`
- `test-results/form-archetype-form-archet-38d7f-nd-form-error-serve-noindex-chromium/trace.zip`
- `test-results/form-archetype-form-archet-71844-ies-static-Formspark-wiring-chromium/trace.zip`
- `test-results/form-archetype-form-archet-85f5f-irect-with-form-key-on-main-chromium/trace.zip`
- `test-results/mpa-MPA-navigation-native--47a30-us-forms-single-measurement-chromium/trace.zip`

## Known limitations

- L1 (plan): the gate proves tags equal the record-derived URL, not that the record site equals production DNS.
- Worker-disclosed: a relative loc emits both `SITEMAP_RELATIVE_LOC` and `SITEMAP_DIRTY_LOC`; on a route collision (`<route>.html` plus `<route>/index.html`) only the first candidate is head-checked — unreachable with `build.format: 'file'`.
- `bun run lint` is red at baseline (see evidence above); e2e needs `BROWSER_CORE_RUNTIME_DIR` isolation while a sibling browser-core session holds the shared profile lock.

## Unverified criteria

None. AC1-AC7 all verified on the lane with the lint baseline caveat recorded above.

## Repair (check.fix round 1)

- Before: `c9273fcbd`. After: `69daceb70`.
- Review B F1 repaired: `whole-skill-default.md:1484` report row rewritten to the new gate behavior (parseable record, exact-string locs, per-route head tags).
- Checks: `bun run hooks:parity` 17 pass, `bun run contracts:verify` ok. No code changed, so no test rerun was required.
