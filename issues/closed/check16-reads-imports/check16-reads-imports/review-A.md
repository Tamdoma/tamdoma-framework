# Review A: check16-reads-imports

- Base: `79ddb36cf274e794dc52a7617dc735103143c688`
- Reviewed head: `a41e1cb18feecd686669e3a4c98405633711fc37`
- Verdict: **ready**

## Diff judged

4 files: `typescript-resolve.js` (new), `composition-page-map-resolver.js` (`pageImports`), `composition-checks.js` (guards, regex arm, dedupe, `projectPath` threading), `composition-page-map.test.ts` (4 new tests). Matches plan D1–D6 exactly; nothing outside the plan's owned paths was touched.

## Verified against the plan and criteria

- **D1 locals derivation**: traced `localsOf` — `importClause.isTypeOnly` kills `import type …`; `specifier.isTypeOnly` kills brace type specifiers; namespace → `X.default`; `{ default as X }` → `X`. `import x = require(…)` parses as `ImportEqualsDeclaration`, not `ImportDeclaration`, so it emits nothing as planned. `.astro`-only specifier filter and relative/existsSync resolution keep prior semantics; non-relative specifiers keep `import-source-unresolvable`.
- **D2 resolve order**: `paths: [__dirname, projectPath]` — framework copy first, site fallback. Resolve failure throws (no silent skip), consistent with the defect class this leaf removes.
- **D3**: regex arm `(\.[A-Za-z0-9_]+)*` yields `local: 'X.default'`; `scanElements` already tokenizes `<X.default` correctly (traced its open-tag pattern). `<Ns.default />` render matching works via `local` equality; layout-scope logic unaffected (map components skip layout resolution before the local check).
- **D4**: absent path still skips; given nonexistent path fails `COMPOSITION_MAPS_MISSING` naming the path in both checks. Check 18 untouched per criteria scope.
- **D5**: dedupe Set sits inside `for (const scope of scopes)` — per scope+specifier as planned; check 17 already reports once via `.find`.
- **Criterion proofs**: report cites `c1-pass-forms 0`, `c1-fail-forms 0`, `c2-missing-maps 0`, `c3-resolve-order 0`, `c3-arch-selftests 0` (~3.5 min), `composition-page-map-full 0` (28 tests), `akrogon verify green` on head. The `a41e1cb18f` test-expectation correction is the allowed single correction of a wrong expectation, cites real output (log `check-c3-resolve-order-1795355290009-2528579.log` — verified: `ROOT` is `.claude/skills`, so `startsWith(ROOT)` could never hold), and the corrected test's green run is on the head commit.
- **Planned red evidence**: plan's red records match the logs' roles (missing-behavior reds for the unread forms/missing maps path/module, temp-edit reds for type-decl, no-import and absent-skip conditions). No skipped or filtered planned test.
- **Trailers**: `Test-Change:` trailers present and single-line on both test-touching commits; product commit `47c0a8bfbe` touches no test file.
- **Docs**: changed behavior lives only inside the checks; `post-build-gate.md` check-16/17 lines stay accurate; no AREA.md in the diff.

## Findings

None. One observation, not a finding: `form-broken-multi`'s dedupe proof asserts exactly one `Nope.astro` line, which also exercises the unresolvable-finding path for a multi-local declaration — covered, deliberate.

## Counts / grants

No grants; no paid or live operations. No count-line concerns.

## Operator actions

None.
