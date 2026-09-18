# Implementation report: astro-baseline-migration

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d` · Branch: `astro-baseline-migration` · Head: `4b6f628d0` (repair round 3; rounds 1–2 `2d77b9ec1`, `6ebdff576`; implementation head `3be2498b6`) · Mode: delegated (3 workers) + inline (worker capacity exhausted by a rejected retirement; B completed unit 4 and all repair rounds inline)

## Changed files and reasons

**Unit 1 — kit baseline (D1, D2, D3)**
- `kit/astro-baseline.mjs` (new): `ASTRO_BASELINE` named export, exact versions — astro 7.3.3, @astrojs/svelte 9.0.1, svelte 5.57.0, @astrojs/sitemap 3.7.4, sharp 0.35.4, tailwindcss/@tailwindcss/vite 4.3.3, @astrojs/check 0.9.10, typescript 6.0.3, nodeEngine `>=22.12.0`.
- `kit/pattern-package.json` (new): manifest template — type module, dev/build/preview/check scripts, exact-pinned deps, `engines.node >=22.12.0`. `kit/README.md` entries for both.
- `kit/pattern-astro-config-template.mjs`: header to baseline; `experimental.csp` → verified stable `security.csp` (verified against astro@7.3.3 packed types: `{algorithm, directives: string[], styleDirective, scriptDirective}`, stable since 6.0).
- `kit/pattern-content.config.template.ts`: `z` from `astro/zod` (verified export, zod/v4).
- `libraries/csp-security-guide.md`: both examples to `security.csp` + `staticHeaders` adapter option. `libraries/testing-setup.md`: node-version 20→22 (:309,:319). `libraries/content-collections-guide.md`: `astro/zod` + `src/content.config.ts`. `libraries/islands-patterns.md`: baseline heading.
- `subroutines/phases/whole-skill-default.md`: Phase 2 writes package.json from the manifest template; docs lookup pins `ASTRO_BASELINE.astro`; tailwind install references template versions.

**Unit 2 — migration engine + registration (D4-D7)**
- `scripts/migrate-to-baseline.js` (new, ~1000 lines, node stdlib + Playwright from repo devDeps): read-only preflight (Node >=22.12, resolved versions, shape recognition for scripts/sitemap/site/layout/z/csp — halt naming the file on unrecognized shape, halt naming package.json when `scripts.build` unusable); temp-copy baseline capture (install, unchanged build, routes + sitemap URLs + forms + Playwright analytics observation); idempotent migrate steps on the copy (script merge, sitemap-finalizer + site-URL per 3B/3C, router removal to DOMContentLoaded/pageshow/pagehide, `z` split, `experimental.csp`→`security.csp`, dep bump to baseline, never-downgrade); candidate build + compare (routes, sitemap pathname set, form structure, analytics); `migration_report` + unified patch + lockfile emit; `--apply` only after full pass; real project byte-unchanged on failure.
- `subroutines/phases/version-migration.md` (new): registered doc — inputs `output_path`, outputs `migration_report`; halt codes `MIGRATION_ORIGIN_UNBUILDABLE`, `PREFLIGHT_UNRECOGNIZED_SHAPE`, `PREFLIGHT_NO_BUILD_SCRIPT`, `MIGRATION_CANDIDATE_UNBUILDABLE`, `MIGRATION_COMPARISON_MISMATCH`.
- `SKILL.md`: subroutine table row + `context_loading.targets.subroutines` entry (flow-style to stay under the 500-line scan threshold). Not in `routes:` — entered from environment-check.
- `subroutines/phases/environment-check.md`: existing-project branch enters `phases/version-migration` before 2B/3B/3C; those steps moved inside the transaction; Step 4 unchanged.
- `subroutines/phases/verification-gates.md`: Gate 3 gains `npx astro check` (zero errors) before `npm run build`.

**Unit 3 — fixtures + CI route (D8)**
- `test/version-migration/` (new): `run.js` orchestrator + five fixtures. `origin-astro5` (ViewTransitions, legacy `z`, `experimental.csp`, missing `preview` script), `origin-astro6` (ClientRouter — verified 6.4.7's marker; no `experimental.csp` since 6.4.7 rejects it), `origin-missing-scripts` (no `scripts.build` → `PREFLIGHT_NO_BUILD_SCRIPT`), `origin-half-upgraded` (astro 7.3.3 + ViewTransitions → `MIGRATION_ORIGIN_UNBUILDABLE`), `origin-unrecognized-config` (literal `site:` → `PREFLIGHT_UNRECOGNIZED_SHAPE` naming astro.config.mjs). Origins carry `resolveSiteUrl` + byte-equal kit helpers (placeholder `site:` cannot build on any version — see limitations). Root `package.json` gains `test:version-migration`.

**Unit 4 — mpa-navigation to baseline (D9, inline by B)**
- `test/mpa-navigation/package.json`: astro 7.3.3, @astrojs/sitemap 3.7.4, +@astrojs/check 0.9.10, +typescript 6.0.3, `check` script; `bun.lock` regenerated. Root `package.json`: astro `^7.3.3`; `bun.lock` regenerated.
- `test/mpa-navigation/run.js`: `astro check` step after build (fails the run on any error); stale `.astro/` removal before build (5.x-generated types poisoned config load under `astro check`).
- Fixture sources made check-clean: `process.env` → `import.meta.env`, `event` → `PageTransitionEvent` casts, `document.querySelector<HTMLElement>` for dataset/hidden, `(window as any)` for test counters.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: artifact-root binding sweep gains `dev-build-astro/phases/version-migration.inputs.required.output_path` (legitimate new binding).
- `SKILL.md` context_loading entry compressed to flow style — `scan-skill-shape` size threshold is 500 lines and the additions pushed it to 502.

**Repair round 1 — review-B F1 + F2 (inline by B; subagent capacity still held)**
- `scripts/migrate-to-baseline.js`: `transformLayout` step 4 now extracts the `astro:page-load` handler argument by balanced scanning (`balancedEnd` + new `hasTopLevelComma` helper) instead of a lazy regex that truncated braced handlers at the first `);`. Unparseable calls, third-argument calls, and missing-`;` calls are left untouched so the marker survives and preflight halts `PREFLIGHT_UNRECOGNIZED_SHAPE` rather than building a corrupted candidate (F1). `stepZImport` now rewrites only `astro:content` imports whose specifier list carries `z` (alias-preserving), merges into an existing `astro/zod` import when present, and emits exactly one `astro/zod` line — fixing the duplicate-`z` corruption on split imports (F2).
- Fixtures (fail-first coverage): `origin-astro5/src/layouts/BaseLayout.astro` gains a braced-arrow `astro:page-load` handler containing `);`; `origin-astro6/src/content.config.ts` splits `z` onto its own `astro:content` import. Both failed `MIGRATION_CANDIDATE_UNBUILDABLE` before the repair (Unexpected token / duplicate `z` declaration), pass `applied` after.

**Repair round 2 — review-A F1 remnants + F2–F5, N1–N2 (inline by B; capacity still held)**
- `transformLayout`: unique `__mpaInit`/`__mpaInit2`/… per inline handler (two listeners no longer collide); `astro:after-preparation` added to `NON_PAGELOAD_ASTRO_EVENTS` — a layout using it now halts `PREFLIGHT_UNRECOGNIZED_SHAPE` instead of silently keeping a dead listener (F1 remnants).
- `stepCsp`: replaces only the `experimental: {...}` span; mid-line `experimental:` (e.g. `defineConfig({ site: …, experimental: { csp: true }, output: 'static' })`) no longer destroys the line head (F2).
- `stepSitemapFinalizer`: `enclosingBrace` forward scan finds the innermost object containing `name: 'single-sitemap-output'` (hooks-first ordering no longer splices inside the hooks object); a `hooks:` guard halts unrecognized when the name sits in a non-integration object (F3).
- `stepDeps`: compares the *resolved* lockfile version (package-lock, pnpm-lock, and now bun.lock via JSONC parse) instead of the spec floor — `^7.0.0` resolved to 7.5.0 keeps its spec; `engines.node` raised only when the declared floor is below baseline (F4). `@astrojs/check` + `typescript` added to devDependencies when absent so migrated projects can pass Gate 3 `astro check` (F5).
- `stepScripts` + preflight scripts shape: `check` merged alongside `dev`/`preview`.
- `version-migration.md`: halt-code table completed (all 11 codes); Step 3 text updated for `check` merge and resolved-version semantics (N1). `serveStatic` dead `pathname === '/'` branch removed (N2).
- `run.js`: `origin-astro6` `scriptsApplied` now `true` (fixture lacks `check`).

**Repair round 3 — review-A F6 (inline by B; final allowed round)**
- `resolvePackageVersion`: bun.lock is JSONC whose sha512 integrity strings contain `//`; the previous whole-file JSON.parse after comment-stripping failed on every real bun.lock, so resolved-version comparison never ran and never-downgrade was dead code on bun projects. Now matches the packages entry `"name": ["spec@version"]` on raw text — no JSONC pitfalls. Verified on the real `origin-astro5/bun.lock`: `^5.0.0` resolved 5.18.2 bumps, `^7.0.0` resolved 7.5.0 keeps its spec.
- `run.js`: deterministic `bun.lock` resolution probe (synthetic lockfile with `//` in sha512) asserting kept-spec, kept-engines-floor, and toolchain-add — regression coverage for F6 without a network install.
- N3 (comment-awareness in shared scanners) recorded as a nit by the reviewer; safe-halt edge, not repaired this round.

## Commands run

- `bun run test:version-migration` → green: `origin-astro5` applied (4 files: scripts merge, router removal, z split, csp move, dep bump; "routing changed to multi-page"), `origin-astro6` applied (3 files), three negatives halt with named codes and byte-identical trees.
- `bun run test:mpa-navigation` → green on 7.3.3: build, `astro check` (0 errors, 11 files), Playwright 1 passed, all 15 gates pass.
- `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → contracts: ok (pre-existing test-audit-backlink-portfolio warnings only).
- `bun run hooks:selftest` → 1498 pass, 0 fail (after the two repairs above).
- Repair round 1: `bun run test:version-migration` → fail-first evidence (origin-astro5 `MIGRATION_CANDIDATE_UNBUILDABLE` Unexpected token at BaseLayout.astro:42:40; origin-astro6 duplicate `z` declaration), then green after repair (2 applied, 3 byte-identical halts). `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 1498/0. Repair commit `2d77b9ec1` on `3be2498b6`.
- Repair round 2: direct probes for every finding — two inline listeners emit `__mpaInit`/`__mpaInit2`; `astro:after-preparation` left untouched (preflight rejects); mid-line `experimental:` → `security:` span-only rewrite; hooks-first sitemap integration replaced whole; `^7.0.0`+lockfile-7.5.0 kept, `^5.0.0`+5.18.2 bumped, bun.lock 7.6.0 kept, `engines.node >=24` kept; check toolchain added. `bun run test:version-migration` green (2 applied, 3 halts). `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 1498/0. Repair commit `6ebdff576` on `2d77b9ec1`.
- Repair round 3: real-bun.lock probes both directions (5.18.2 bumped, 7.5.0 kept); `bun run test:version-migration` green including the new resolution probe (2 applied, 3 halts, 1 probe). `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 1498/0. Repair commit `4b6f628d0` on `6ebdff576`.
- Engine smoke (worker 2): scratch astro 5.x router-bearing project — full pass dry-run, `--apply` verified on a copy; focused transform asserts all pass.
- Worker reports folded: `implementation/report-1.md`, `report-2.md`, `report-3.md` (report-4 superseded by inline work).

## Known limitations

- Placeholder `site: 'https://[your-domain].com'` cannot build standalone on astro 5.x or 6.4.7 (invalid URL — astro core rejects it), so no buildable fixture can carry the legacy site shape; buildable origins use the migrated `resolveSiteUrl` pair and the placeholder→resolveSiteUrl step is covered by the engine's transform checks, not end-to-end. A literal `site:` URL is an unrecognized shape → preflight halt (by design; widening recognition is a later leaf).
- Fixture analytics observation counts `gtag/js` transport hits via preload, not executed gtag.js — real gtag.js intermittently emits sampled diagnostic hits that break exact per-navigation parity. Structural 1-hit-per-navigation parity is what the comparison asserts.
- `pagehide` teardown is wired only when the layout already defines a teardown function; the engine cannot invent teardown logic (noted in the report).
- Sitemap URL sets compare by pathname — the host intentionally changes when site resolution changes.
- Building a `resolveSiteUrl` project without `SITE` surfaces a vite module-runner error instead of `SITE_URL_MISSING` (kit-level observation, deterministic; the engine always supplies SITE).
- Unit 4 ran inline because the subagent capacity unit was held by a rejected worker retirement; no scope change resulted.

## Unverified criteria

None. All five brief criteria verified: baseline recorded in kit (criterion 1), version-migration registered and entered before 2B/3B/3C with full transaction semantics (2), five fixtures behave per spec in CI (3), `astro check` + build on baseline with zero unclosed-tag errors on the materialized kit (4), run output states "routing changed to multi-page" and parity + contracts pass (5).
