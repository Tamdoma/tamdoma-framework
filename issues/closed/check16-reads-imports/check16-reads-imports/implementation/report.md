# Implementation report: check16-reads-imports

Serial-solo run (plan wave 1 holds one unit); implemented by A, no workers.

## Base and head

- Base (`AKROGON_BASE`): `79ddb36cf274e794dc52a7617dc735103143c688` (`origin/main`)
- Committed head: `a41e1cb18feecd686669e3a4c98405633711fc37`
- Refreshes: none needed — fetch showed `origin/main` unchanged; rebase was a no-op.

## Changed files

- `.claude/skills/dev-build-astro/scripts/lib/architecture/typescript-resolve.js` (new, D2): `resolveTypeScriptPath` / `loadTypeScript`, `paths: [__dirname, projectPath]`, throw on resolve failure.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` (D1): `pageImports(pageFileAbs, projectPath)` parses `splitFrontmatter().frontmatter` with `ts.createSourceFile`, walks `ImportDeclaration`s, emits one `{ local, specifier, resolved }` per non-type local (`X` for default/`{ default as X }`, `X.default` for `* as X`, specifier names for non-type named specifiers, nothing for type declarations/specifiers); `.astro` specifiers only, same resolution/finding behavior.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (D3–D5): component-tag regex gains dotted member (`<X.default />`); `renderScopes` passes `projectPath` to both `pageImports` calls; checks 16/17 keep the absent-path skip but fail `COMPOSITION_MAPS_MISSING` naming a given nonexistent path; check 16 dedupes `import source not resolvable` per scope+specifier.
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (tests committed at `6553fa7d28` before product code; expectation correction at `a41e1cb18f`).

## Commits

- `6553fa7d28` test: reproduce check 16 import reading gaps and skipped missing maps path (`Test-Change:` trailer)
- `47c0a8bfbe` fix: read page frontmatter imports with the typescript parser and fail a missing maps path
- `a41e1cb18f` test: correct typescript-resolve expectation to the site copy check (`Test-Change:` trailer; planned-test correction under the test exception, citing check-c3-resolve-order-1795355290009-2528579.log — `ROOT` is `.claude/skills`, so the framework copy fails `startsWith(ROOT)`; now asserts the resolved path is not inside the fixture project)

## Proofs (all on head `a41e1cb18` unless noted; logs under `implementation/`)

- Criterion 1: `check c1-pass-forms: 0` (check-c1-pass-forms-1795355286674-2526319.log, run on `47c0a8bfbe` tree) and `check c1-fail-forms: 0` (check-c1-fail-forms-1795355289442-2528135.log) — the four import forms pass check 16; type-only, absent, and broken multi-binding imports fail `missing import for comp-body`; `Nope.astro` reported exactly once.
- Criterion 2: `check c2-missing-maps: 0` (check-c2-missing-maps-1795355289835-2528411.log, run on `47c0a8bfbe` tree) — nonexistent maps path fails checks 16 and 17 naming the path; absent flag still skips.
- Criterion 3: `check c3-arch-selftests: 0` (check-c3-arch-selftests-1795355320503-2532178.log, run on `47c0a8bfbe` tree, ~3.5 min wall) — the whole `test:sb-arch-selftests` bundle green with no site `node_modules`; `check c3-resolve-order: 0` (check-c3-resolve-order-1795355300085-2530286.log, on head) — framework copy wins over a fixture site copy. Site-fallback arm covered by the recorded consumer proof in state.yaml `proofs[]`.
- Regression: `check composition-page-map-full: 0` (check-composition-page-map-full-1795355308145-2530423.log, on `47c0a8bfbe` tree) — all 28 tests in the file pass.
- `akrogon verify`: `verify leaf a41e1cb18feecd686669e3a4c98405633711fc37: green`.

## Implementation notes

- `cond-side-effect`: `import './x.astro'` and dynamic `import()` produce no entry (no `ImportClause` name or `ImportDeclaration` respectively) — traced, no case added.
- Non-relative `.astro` specifiers keep `import-source-unresolvable` (pre-existing stated limit, unchanged).
- `Nope.astro` dedupe assertion is `=== 1`: the multi-local declaration reports its specifier once.

## Known limitations / unverified

- None. All three done-criteria proven above.
- The site-fallback arm is now proven by the F2 test (spawned `process.execPath` bun run, site copy selected, THREW on bare roots) — see check.fix section.

## check.fix repairs (review-B F1, F2 — head `f1184098bcf2cf7b31c18ea9c8988cd3794747d1`)

- F1 (test expectation, criterion 1): the pass test asserted only absent slugs; the Check 16 heading prints before the checker, so a crash passed it. Added `toMatch(/\[(PASS|FAIL)\]/)` + `toContain('[PASS]')`. Red evidence: deliberate `throw` in `checkCompositionParity` made the strengthened test fail (`check f1-crash-red: 1`, check-f1-crash-red-1795355987753-3712034.log); green rerun `check c1-pass-forms: 0` (check-c1-pass-forms-1795356035203-3761888.log).
- F2 (locked-order mechanism, criterion 3): `require.resolve('typescript', { paths: [__dirname, projectPath] })` under `bun <script>`/`bun -e` answers from the install cache (B's diagnostics; locally reproduced: `typescript@7.0.2` cache selected over the site copy). Replaced with a manual Node-style `node_modules` ancestor walk in `typescript-resolve.js` — same framework-first, site-second order (the locked semantic), failure throws naming both roots. New fallback test spawns `process.execPath` (the real gate runtime) against a copied helper with a site-only install: red on the old mechanism (`check f2-fallback-red: 1`, check-f2-fallback-red-1795356017951-3740688.log — cache selected, `NOTHREW`), green on the fix (`check f2-fallback-green: 0`, check-f2-fallback-green-1795356031689-3756742.log, plus the direct `bun probe.js` scratch run selecting the site copy).
- Commits: `10b3bf9d8` test corrections (`Test-Change:` trailer citing criterion 1/F1 and criterion 3/F2 with red logs), `f1184098b` resolver fix.
- Reruns on head `f1184098b`: `check composition-page-map-full: 0` (29 tests, check-composition-page-map-full-1795356044958-3764024.log), `check c3-arch-selftests: 0` (~3.5 min, check-c3-arch-selftests-1795356118713-3838377.log), `akrogon verify` green (`verify leaf f1184098bcf2cf7b31c18ea9c8988cd3794747d1: green`).
- plan.md `## Implementation notes` (2026-11-22): D2 refines — `require.resolve` cannot carry the locked order under Bun's cache resolution; a manual Node-style `node_modules` ancestor walk preserves framework-first, site-second.

## check.fix after second red merge (handed head `420aad9dd4`, rebased `f71e77aeb8`)

- Rejected run: merge run `b24f3365-529a-45eb-8cdb-ba2b0bb32ecc` on head `3a21fb6b5f57e82eb9915f9601307646ad85ef14`, receipt base `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`; `bun run framework:verify` core stage red with six failures (check-verify-1795369701112-365796.log). Reproducing command: `bun run test:lighthouse-floor` (the leaf-caused failure: `reuse: checker, helper, static server or mockup-types code changes rerun every sampled page`).
- Slot B repaired the leaf cause in `420aad9dd4` (parser-side requires moved inside `pageImports`; the Lighthouse mirror no longer sees a changed dependency) and ran the focused test + `test:sb-arch-selftests` green (check-merge-red-lighthouse-repair-1795371752859-3203693.log). Remaining failures judged main-caused by B (receipts cited in review-B.md).
- This pass: refresh rebased the 6-commit branch onto `origin/main` `b9c7bef498deb85a31b466c386bd13a986a584ae` (new head `f71e77aeb8943943693c6b755a4e565698646337`, old base `79ddb36c`, old head `420aad9dd4`; range-diff clean, no conflicts).
- Reproducing rerun on rebased head: `check merge-red-lighthouse-repro: 0` — `bun run test:lighthouse-floor`, 25 pass/0 fail in 46.7s including the reuse case (check-merge-red-lighthouse-repro-1795375633675-2497246.log). First attempt hit the shell timeout at 300s under host load with no `check` line; recovered by rerunning — no abandoned capture pair existed because the wrapper never started.
- Proofs on rebased head: `check composition-page-map-full: 0` (29 tests, check-composition-page-map-full-1795375656132-4048568.log); `akrogon verify` green (`verify leaf f71e77aeb8943943693c6b755a4e565698646337: green`; cheap log check-cheap-1795375692627-4066516.log).
- No fixes were handed to A; no code changed in this pass. Operator actions: none open (F3 closed by the operator's resolver approval in design.md).
