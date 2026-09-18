# Review A: astro-baseline-migration

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d` · Reviewed head: `3be2498b6` · Slot: A · Phase: check.review (initial, blind)

## Verification evidence

- `AKROGON_BASE=bb020aac… bun run hooks:parity` → 17 pass, 0 fail (rerun by reviewer).
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only; rerun by reviewer).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 288 pass, 0 fail (rerun by reviewer; covers the new `version-migration.inputs.required.output_path` binding).
- `inject-context.ts` `subroutineFile()` resolves `phases/version-migration` → `subroutines/phases/version-migration.md` (exists); SKILL.md table row + `context_loading.targets.subroutines` entry present; not in `routes:` per D4.
- `kit/astro-baseline.mjs` exports `ASTRO_BASELINE` by name; `pattern-package.json` pins match it; `engines.node >=22.12.0`. `z` split to `astro/zod`, `security.csp` stable key, Node 22 in testing-setup, `src/content.config.ts` in content-collections-guide — all per D3.
- environment-check: existing-project branch notes added at 2B/3B/3C and Step 4; version-migration entered before those steps; Step 4 table unchanged.
- verification-gates Gate 3: `npx astro check` added before `npm run build` per D7.
- Fixtures: five present per D8; `run.js` asserts positive applied results, negative halt codes, and byte-identical trees via sha256 snapshots.
- Transform probes executed by reviewer against `scripts/migrate-to-baseline.js` exports (evidence inline per finding).
- `bun run test:version-migration` and `bun run test:mpa-navigation` not rerun by reviewer (heavy; report claims green). Findings below stand on direct probes.

## Findings

### Fix

**F1 — `astro:page-load` bridge rewrite emits broken syntax for inline handlers.** `transformLayout` captures the handler with `([\s\S]*?)\)\s*;`, which stops at the first `)` inside the handler body. `document.addEventListener('astro:page-load', () => { init(); })` produces `const __mpaInit = () => { init(;` plus a dangling `});`. Verified by direct probe: preflight classifies the file `legacy` (accepted for migration), the transform emits unparseable JS, and the run then halts `MIGRATION_CANDIDATE_UNBUILDABLE` — a late halt with the wrong code for a shape preflight should have either handled or rejected. Inline handlers are the dominant real-world `astro:page-load` shape (the identifier-only path is the rare case), so the router-removal step fails on the common input it exists to serve. Two additional holes in the same step: `astro:after-preparation` (a real event in astro 7.3.3's `view-transitions.d.ts`) is absent from `NON_PAGELOAD_ASTRO_EVENTS`, so a layout using it classifies `migrated` and the dead listener survives silently; and two non-identifier listeners in one file emit duplicate `const __mpaInit`. Criterion 2 (transaction semantics per D5: preflight halts on unrecognized shapes *before any edit*; migrate steps produce a buildable candidate) — reproducible defect.

**F2 — `stepCsp` mangles configs where `experimental:` does not start a line.** The replacement slices from `lineStart` and re-emits only `indent + 'security: {…}'`, deleting everything between line start and `experimental:`. Probe: `export default defineConfig({ site: 'https://x.com', experimental: { csp: true }, output: 'static' })` classifies `legacy`, then rewrites to `security: { csp: true }, output: 'static' });` — the `defineConfig({ site: …` head is destroyed. Same defect class as F1: classifier accepts a shape the transform cannot handle; result is a late `MIGRATION_CANDIDATE_UNBUILDABLE` instead of `PREFLIGHT_UNRECOGNIZED_SHAPE` naming `astro.config.mjs`. Criterion 2 — reproducible defect.

**F3 — `stepSitemapFinalizer` targets the wrong brace when `name:` is not the first key.** `text.lastIndexOf('{', nameIdx)` lands on the `hooks:` object's brace when `hooks:` precedes `name:` in the legacy integration. Probe: hooks-first `single-sitemap-output` classifies `legacy`, then the kit block is spliced inside the hooks object, leaving `name: 'single-sitemap-output'` orphaned and the config unparseable. The canonical legacy shape (name-first, per the pre-migration kit template) works; the classifier's substring check accepts the permutation it cannot transform. Same defect class as F1/F2. Criterion 2 — reproducible defect.

**F4 — `stepDeps` downgrades range specs and `engines.node`, violating "never downgrade".** The bump compares the *spec floor* (`baseVersion('^7.0.0')` → 7.0.0) to baseline, ignoring the resolved version preflight already read. A project on `astro: ^7.0.0` resolved to 7.5.0 is reported `atOrAboveBaseline`, then `stepDeps` rewrites the spec to `7.3.3` — pinning it below the resolved version. `pkg.engines.node` is overwritten unconditionally, so `>=24.0.0` becomes `>=22.12.0`. D5 step 3: "already-at-or-above baseline → validate, never downgrade". Criterion 2 — reproducible defect.

**F5 — Migrated projects cannot pass the new Gate 3 `astro check`.** `stepDeps` only bumps packages already present; `@astrojs/check` and `typescript` are never added. Verified against installed astro 7.3.3 (`dist/cli/check/index.js`): `astro check` requires both packages and fails when absent (probed live on the 5.x fixture — interactive prompt, then failure). Every migrated project that lacked them (the common case; neither positive fixture carries them) exits migration unable to pass the mandatory gate this same leaf adds (D7: `npx astro check` before `npm run build`, on the baseline toolchain). The baseline toolchain includes `@astrojs/check`/`typescript`; the transaction must ensure them at baseline versions, not only bump existing entries. Criterion 2/D7 contract — reproducible defect.

### Nits

**N1 — Halt-code table in `version-migration.md` is incomplete.** The engine also emits `PREFLIGHT_NODE_TOO_OLD`, `PREFLIGHT_MISSING_CONFIG`, `MIGRATION_PLAYWRIGHT_UNAVAILABLE`, `MIGRATION_USAGE`, `MIGRATION_KIT_SHAPE`, `MIGRATION_FAILED`. `PREFLIGHT_NODE_TOO_OLD` is user-facing (unsupported Node is a designed negative case per the standing design); the doc table lists only five codes. Doc completeness gap, not a behavior defect.

**N2 — Dead branch in `serveStatic`.** `if (pathname.endsWith('/')) pathname += 'index.html'` makes the following `else if (pathname === '/')` unreachable. Harmless.

## Verdict

**fix** — F1–F5 are reproducible defects against criterion 2 (D5 transaction semantics) and the D7 gate contract. F1–F3 share one root cause: preflight classifiers verify marker presence/removal, not transform applicability, so unrecognized-but-accepted shapes produce mangled output and late halts with wrong codes instead of `PREFLIGHT_UNRECOGNIZED_SHAPE` naming the file. The byte-safety guarantee itself held in every probe (all edits stay on the temp copy); the defects are wrong halt codes, silent listener loss, downgrade, and a gate the migration output cannot pass.

---

## Re-check after repair round 1 (head `2d77b9ec1`, diff `3be2498b6..2d77b9ec1`)

The repair commit addresses B's findings (page-load handler extraction, z-import split). Inspected only the repair diff; re-probed all A findings on the new head.

### Repair diff assessment

- `transformLayout` step 4 now extracts the handler argument by balanced scan (`balancedEnd` + `hasTopLevelComma`); unparseable calls, third-arg calls, and missing-`;` calls are left untouched so the marker survives and preflight halts `PREFLIGHT_UNRECOGNIZED_SHAPE`. Verified: `() => { init(); }` now produces valid `const __mpaInit = () => { init(); };` output. Skipped calls preserve original text correctly (cursor not advanced).
- `stepZImport` now rewrites only `astro:content` imports carrying `z`, preserves aliases, and merges into an existing `astro/zod` import. Verified against astro 6.4.7 types: `astro:content` still re-exports `z` (deprecated), so the split-import fixture builds.
- Fixture additions exercise both repairs (braced-arrow handler in origin-astro5; split `z` import in origin-astro6).
- No defect introduced by the repair.

### Finding status on `2d77b9ec1`

- **F1 — partially repaired.** Main case fixed. Two sub-cases remain open, re-verified by probe: (a) two inline `astro:page-load` listeners in one file emit duplicate `const __mpaInit` declarations → `SyntaxError` → late `MIGRATION_CANDIDATE_UNBUILDABLE`; (b) `astro:after-preparation` (a real event in astro 7.3.3's `view-transitions.d.ts`) is absent from `NON_PAGELOAD_ASTRO_EVENTS`, so a layout using it classifies `migrated` and the dead listener survives silently.
- **F2 — open.** Re-probed: mid-line `experimental:` still classifies `legacy` and `stepCsp` still destroys the line head (`security: { csp: true }, output: 'static' });`).
- **F3 — open.** Re-probed: hooks-first `single-sitemap-output` still classifies `legacy` and `stepSitemapFinalizer` still splices into the hooks object.
- **F4 — open.** `stepDeps` untouched by the repair; spec-floor comparison and unconditional `engines.node` overwrite still downgrade.
- **F5 — open.** `stepDeps` still never adds `@astrojs/check`/`typescript`; migrated projects still cannot pass Gate 3 `npx astro check`.
- **N1, N2 — open** (unchanged).

### Re-check verification

- `AKROGON_BASE=bb020aac… bun run hooks:parity` → 17 pass, 0 fail (rerun on `2d77b9ec1`).
- `bun run contracts:verify` → `contracts: ok` (rerun on `2d77b9ec1`).

### Re-check verdict

**fix** — F1 remnants (a, b), F2, F3, F4, F5 remain reproducible defects on the reviewed head.

---

## Re-check after repair round 2 (head `6ebdff576`, diff `2d77b9ec1..6ebdff576`)

Repair targets review-A F1–F5 and N1–N2. Inspected only the repair diff; re-probed each finding on the new head.

### Finding status on `6ebdff576`

- **F1 — fixed.** `__mpaInit`/`__mpaInit2` unique names verified by probe (two inline listeners produce valid output); `astro:after-preparation` added to `NON_PAGELOAD_ASTRO_EVENTS` → preflight halt.
- **F2 — fixed.** `stepCsp` now replaces only the `experimental: {...}` span; mid-line probe produces valid output (`defineConfig({ site: 'https://x.com', security: { csp: true }, output: 'static' })`), line-start case still correct.
- **F3 — fixed.** `enclosingBrace` stack scan + `hooks:` guard; hooks-first and name-first probes both produce the correct finalizer replacement.
- **F4 — partially fixed; mechanism broken on real bun.lock files (see F6).** Synthetic-lockfile probe passes (`^7.0.0` resolved 7.5.0 kept, `engines.node >=24` kept); the bun.lock parse path never reaches it.
- **F5 — fixed.** `@astrojs/check` + `typescript` added to devDependencies at baseline versions when absent; `check` script merged by `stepScripts`; verified in probe output.
- **N1 — fixed.** Halt-code table now lists all emitted codes.
- **N2 — fixed.** Dead `pathname === '/'` branch removed.

### New finding introduced by the repair

**F6 — `resolvePackageVersion` cannot parse any real `bun.lock`; never-downgrade is dead code for bun projects.** The JSONC pre-parse strips `//[^\n]*` unconditionally, which truncates sha512 integrity strings containing `//` (present throughout real bun.lock files — verified: `origin-astro5/bun.lock` fails `JSON.parse` at line 20 after stripping). `resolvePackageVersion` then returns `null` for every package, so `stepDeps` falls back to spec-floor comparison: `astro: ^7.0.0` resolved to 7.5.0 in bun.lock is still rewritten to `7.3.3` (probe-verified with a realistic lockfile). The same null-resolution makes preflight's `atOrAboveBaseline` wrong for bun projects — `^7.0.0` resolved 7.5.0 reports "below baseline; bump planned". Every fixture and the repo itself use bun.lock, so the F4 repair never executes its resolved-version path in practice. Criterion 2 (D5: never downgrade) — reproducible defect.

### Nit

**N3 — New scanners are not comment-aware.** `classifyCspShape` matches `experimental:` inside a `//` comment; `stepCsp` then splices multi-line `security: {...}` into the line, and lines after the first escape the comment into live syntax → late `MIGRATION_CANDIDATE_UNBUILDABLE`. Same class in `enclosingBrace`/`hasTopLevelComma`/`balancedEnd` (braces inside comments miscount). Narrow, safe-halt edge — the general fix is comment-awareness in the shared scanners.

### Re-check verification

- `bun run test:version-migration` → all five fixtures PASS on `6ebdff576` (rerun by reviewer; positives applied, negatives halt with named codes, trees byte-identical).
- `AKROGON_BASE=bb020aac… bun run hooks:parity` → 17 pass, 0 fail (rerun on `6ebdff576`).
- `bun run contracts:verify` → `contracts: ok` (rerun on `6ebdff576`).

### Re-check verdict

**fix** — F6 is a blocking defect: the repair's core mechanism (resolved-version comparison) does not function on the repo's own lockfile format, so the never-downgrade contract remains violated for every bun project.

---

## Re-check after repair round 3 (head `4b6f628d0`, diff `6ebdff576..4b6f628d0`)

Repair targets F6: `resolvePackageVersion` no longer parses bun.lock as JSONC; it matches the packages entry `"name": ["spec@version"]` on raw text, immune to `//` inside integrity strings. `run.js` gains a deterministic probe asserting the resolved-version path.

### Finding status on `4b6f628d0`

- **F6 — fixed.** Probed with the real `origin-astro5/bun.lock` (sha512 strings containing `//`) patched to `astro@7.5.0`: `astro: ^7.0.0` → `kept (resolved 7.5.0 at or above baseline)`; scoped `@astrojs/sitemap` resolves correctly; below-baseline `^5.0.0` still bumps to `7.3.3`; `engines.node` floor logic intact. The regex's greedy `[^"\s]+@` correctly lands on the last `@` (alias specs like `x@npm:y@1.2.3` resolve the target version). Non-semver entries (`file:`, `workspace:`) fall through to null → spec-floor fallback, the pre-repair behavior for those edge cases.
- **N3 — open** (nit; comment-awareness in scanners, unchanged).
- All earlier findings remain fixed; no defect introduced by this repair.

### Re-check verification

- `bun run test:version-migration` → PASS on `4b6f628d0`: bun.lock resolution probe + all five fixtures (rerun by reviewer).
- `AKROGON_BASE=bb020aac… bun run hooks:parity` → 17 pass, 0 fail (rerun on `4b6f628d0`).
- `bun run contracts:verify` → `contracts: ok` (rerun on `4b6f628d0`).

### Re-check verdict

**nits** — all Fix findings resolved across three repair rounds; N3 remains as a non-blocking nit.

---

## Merge rebase record

- Rebase target: `origin/main` = `819b4bc6f` (fetched 2026-09-18)
- Prior reviewed head: `4b6f628d0` (old base `bb020aacf`)
- Resolved head: `396fa4b9e`
- Conflicts resolved: `package.json` (kept both `test:lead-trigger` and `test:version-migration`); `mpa-navigation/src/components/ContactForm.astro` (upstream `__submit_count` name + our `astro check` casts); `mpa-navigation/e2e/mpa.spec.ts` (reverted to upstream `__submit_count` — our rename existed only to match our component name).
- `git range-diff bb020aacf..4b6f628d0 origin/main..396fa4b9e`: commits 2–4 identical; commit 1 differs only in the two conflict resolutions above.
