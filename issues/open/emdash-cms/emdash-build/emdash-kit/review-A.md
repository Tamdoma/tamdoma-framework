# Review A: emdash-kit (initial)

Base: `384c2599f50283875587ec62d9128e34dddadc17`
Reviewed head: `9d4b48231d82a3a57ed7f72c0baa8615187dc856`
Mode: blind initial review (no peer contact; debate off so no position/rebuttal artifacts expected).

## Verdict: fix

One Fix (unimported type breaks client typecheck), one Nit (silent value drop on cleared images).

## Findings

### F1 (Fix): `pattern-emdash-worker.ts` uses `ExportedHandler` without importing it

- Files: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:49` and the identical fixture copy `test/emdash-kit/site/src/worker.ts:49` (`} satisfies ExportedHandler;`, no import).
- Reproduction: with site deps installed, `bunx tsc --noEmit --strict --skipLibCheck --module esnext --moduleResolution bundler --target es2022 --ignoreConfig src/worker.ts` reports `src/worker.ts(49,13): error TS2304: Cannot find name 'ExportedHandler'`.
- Why it is real: `@cloudflare/workers-types/index.d.ts` (present transitively via `@astrojs/cloudflare`) has no `declare global` and 65 module exports, so the name is unresolvable unless imported. `astro dev`/`astro build` strip types without checking, which is why the e2e run stays green; any client running `astro check` (the framework's own `ASTRO_BASELINE` ships `@astrojs/check`) fails on the copied file.
- Criterion: done-criterion 1 (the Worker entry pattern must be a working runtime file the conversion writes into every client project), plus reproducible defect above.
- Recommended repair: add `import type { ExportedHandler } from "@cloudflare/workers-types"` to both files (transitive-hoisted today, same class as the existing `kysely` import in the sitemap route; pin the dep if preferred), then re-run the unit suite and `tsc` probe. All sibling type imports were checked against the emdash/astro export maps and resolve (`emdash` root loaders/types, `emdash/runtime`, `emdash/ui`, `emdash/astro`, `emdash/auth/providers/github`, `@emdash-cms/*`, `@astrojs/cloudflare/cache`, `astro:content`, `astro:middleware`, `astro/runtime/server/index.js`).

### N1 (Nit): `withAlt` silently drops non-string/non-object values

- File: `kit/emdash/adapters.ts` (`withAlt` returns `{ alt }` when the value is neither a record nor a string).
- Reason: a cleared image field (`null`) with a stale `<field>_alt` sibling becomes `{ alt }`, which is truthy, so `ClientGallery` renders `<EmDashImage image={{alt}}>` instead of nothing. No criterion covers cleared-image behavior and the failure needs a stale-alt input, so this is hardening, not a defect: consider passing `null`/`undefined` through so the `media &&` guard skips.

## Verification evidence

- Reran, all green at the reviewed head: `bun run test:emdash-kit` (91 pass, 12 files); seed checker on both fixture seeds (exit 0) and `SEED_OPTION_NOT_STRING` negative (exit 1 with the code); query checker on `site/` (exit 0) and `CACHE_SET_OUTSIDE_ROUTE` negative (exit 1 with the code); `Astro.cache.set` present only in the five `.astro` route patterns; no `locals.emdash.db`/`getSiteSettings(` in `kit/emdash/`.
- Accepted from the report without rerun (diff unchanged since): e2e 11 pass with per-test `trace.zip` files confirmed present under `.e2e-evidence/`; block-map `--check` both ways; AC1 diff stat re-verified (`kit/` shows only README.md, astro-baseline.mjs, quickref.md among pre-existing files); `skills:scan`, `hooks:typecheck`, `hooks:parity`, `contracts:verify` green; `framework:verify` red only on failures each reproduced at clean base (selftest 2, lint 17, secret-env-index, 6 suites) plus machine `/tmp` inode pressure.
- Docs: every file under `kit/emdash/` plus all three scripts is indexed in both `kit/README.md` and `kit/quickref.md` (scripted filename check, zero misses); the runtime guide cites all 12 codes by name without restating logic; `package.json` holds exactly the two new scripts. No `AREA.md` in the diff. `SKILL.md` enumerates no per-file lists, so nothing else went stale.
- E2e spec read against AC7: 11 tests cover routing+SEO head (titles, single `@graph`, no EmDash JSON-LD/toolbar, canonical local-origin incl. `/about` baseline), headers, image markup, flat sitemap + all five collection-404s, publish/noindex/delete refresh, offer slug, real 404, origin naming + `wrangler.jsonc` hash, admin branding + `latest: null`, fresh-ID empty site. No token printing. R5a filter arithmetic checked (per-collection dropped totals subtracted from equal per-chunk expectedCounts; builder takes max, so partial-walk detection still holds). R1 translation checked (`_type`/`_key` dropped before translation, `_alt` folded first, hero dual-spelling reads). `EMDASH_BASELINE` pins are exact with the emdash pair equal. Seeds: setup carries no content/redirects/menus keys; fill passes with the registry whose default export matches the Sections import.
- Tests judge fairly: `site-settings.test.ts` mocks the `emdash` dependency (not installed in-repo), not the unit under test; no prose/wording assertions beyond literal codes and commands.

## Out of scope, noted

- `framework:verify` as one command stays red on the base-proven set above; the leaf diff (dev-build-astro + `package.json` only) cannot cause any of it.
- No reusable framework lesson found here; the EmDash-specific discoveries (list loader skips `_emdash_seo`, routable requires slugs) are recorded in-plan and in-code for sibling leaves.

## Review round 3 (2026-09-30) — F9 delta under operator decision D1=O1

Base: `384c2599f50283875587ec62d9128e34dddadc17`
Reviewed head: `7ba3588b7e0a56dce296ba4e4fa615f90f6479bc` (unchanged since B's recheck 2; blind to B's current-round review)
Operator rule: AC8 is satisfied when `framework:verify` shows no new errors versus base; any new error from this leaf is still a Fix.

### Base-vs-head failure delta (each component run at both, outputs normalized)

| Check | Base | Head | Error-line delta |
|---|---|---|---|
| hooks:selftest | pass (flaky pair green this run) | pass | none |
| lint | 17 errors | 17 errors, byte-identical error-level list | none (head adds 20 warnings + 38 infos on new files; gate fails on errors only) |
| validators:verify-secret-env-index | fail (.env.example drift) | fail, identical output | none |
| test:cf-workers-deploy | 1 fail | 1 fail, identical test name | none |
| test:satellite-vocabulary-enums | fail | fail, identical output | none |
| test:render-satellite | 2 fail | 2 fail, identical test names (random tmp suffixes only) | none |
| test:renderer-colour | fail | fail, identical output | none |
| test:audit-satellite-network | 2 fail | 2 fail, identical test names (ports only) | none |
| test:satellite-update-discard | fail | fail, identical output | none |
| all other 64 chain components | pass | pass (full sweep re-run) | none |

Delta: EMPTY. No new error from this leaf. (Machine `/tmp` inode pressure required `TMPDIR` redirect for the runs; unrelated to the leaf.)

### Verdict: ready

- F9/AC8 satisfied under D1=O1 by the empty delta above.
- Round-1 A findings both repaired and verified: ExportedHandler import (R-A, tsc-clean with negative control) and withAlt null passthrough (R-B, goldens).
- B's recheck 2 (prior round) verified all code repairs: unit 111 pass (reconfirmed this round), e2e 15 pass with traces, checkers exit 0, byte-identical kit/fixture copies, `git diff --check` clean.
- No new defect found this round; no AREA.md in the cumulative diff.
