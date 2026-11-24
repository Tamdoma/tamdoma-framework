# Plan: check16-reads-imports

Brief and design agree; no conflicts to note. Design's `Open for the plan:` is empty.

## Read-first

- `docs/reference-index.md` — entry point used for grounding.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `pageImports` (the regex being replaced), `matchComponent`, `sectionComponent`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — checks 16/17 guards, `renderScopes` (only `pageImports` caller), `renderElements` (component-tag regex).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — `splitFrontmatter`, `stripNonMarkupText`.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — CLI wiring: checks 16–18 invoked with `projectPath`, `compositionMapsPath` from `--composition-maps-path`.
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — existing fixture harness (`materialize`, `materializeShared`, `runArchitecture`, `checkBlock`, `check16Block`); new cases extend this file.
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` — `Test-Change:` trailer must be one line per cited test path, last trailer block.
- `package.json` — `test:sb-composition-page-map`, `test:sb-arch-selftests` (the "architecture tests" of criterion 3).

## Decisions

- D1 — `pageImports(pageFileAbs, projectPath)` parses `splitFrontmatter(content).frontmatter` with `ts.createSourceFile(file, fm, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)` and walks `ImportDeclaration` statements only. Per non-type local it emits `{ local, specifier, resolved }`:
  - `import X` → `local: 'X'`
  - `import { default as X }` and any other non-type named specifier `{ A }`, `{ A as B }` → `local: specifier.name.text` (`'X'`, `'A'`, `'B'`)
  - `import * as X` → `local: 'X.default'`
  - `import type …` declarations (`importClause.isTypeOnly`) and `type` specifiers (`specifier.isTypeOnly`) emit nothing; `import x = require(…)` and dynamic `import()` never appear in statements as `ImportDeclaration`/emit nothing.
  - Only `*.astro` specifiers produce entries (unchanged scope); non-relative or missing-file specifiers keep `resolved: { finding: 'import-source-unresolvable' }`. One declaration yields one entry per local, so duplicate `specifier`s are expected.
  - Signature gains `projectPath` (design lock); `renderScopes` passes it at both call sites.
- D2 — New `scripts/lib/architecture/typescript-resolve.js` exports `resolveTypeScriptPath(projectPath)` (`require.resolve('typescript', { paths: [__dirname, projectPath] })`, framework copy first, site copy fallback) and `loadTypeScript(projectPath)` (`require` of the resolved path). Resolve failure throws; no silent fallback — silent-skip is exactly the defect class this leaf removes. `pageImports` calls `loadTypeScript(projectPath)` inside its existing `content`-read branch so unreadable files still return `[]`.
- D3 — `renderElements`' component-tag regex gains a dotted-member arm: `/^<([A-Z][A-Za-z0-9]*(?:\.[A-Za-z0-9_]+)*)[\s/>]/`, so `<X.default />` yields `local: 'X.default'`. `scanElements`/`stripNonMarkupText` already treat `<X.default` as a capitalized tag; `routeRenderOrder`, layout `local` matching and the extra-import scan work unchanged.
- D4 — Checks 16/17 keep the skip only when `compositionMapsPath` is absent; a provided path that does not exist fails naming it: check 16 → `files: ['COMPOSITION_MAPS_MISSING: <path>']`, message `Composition parity violations found: 1`; check 17 → `files: [{ file: '<path>', section: '-', issue: 'COMPOSITION_MAPS_MISSING' }]`. Check 18 is untouched (not in the done-criteria).
- D5 — Check 16's `import source not resolvable` finding is deduplicated per `scope.name + specifier` (a `Set` beside the loop), because D1 can emit several locals for one specifier. Check 17 already reports once via `.find`.
- D6 — Serial-solo: one unit owns all files, so A implements it directly at implement phase. Tests land in one commit before product code, carrying a one-line `Test-Change:` trailer for `composition-page-map.test.ts`.

## Interfaces

- `typescript-resolve.js` → `{ resolveTypeScriptPath(projectPath), loadTypeScript(projectPath) }` (CommonJS, matching the folder).
- `pageImports(pageFileAbs, projectPath)` → `[{ local: string, specifier: string, resolved: string | { finding: 'import-source-unresolvable' } }]` — shape unchanged; `local` may now be dotted.

## Checklist

### Wave 1 (serial-solo, one unit)

- U1 — Check 16/17 import reading and maps-path guard.
  - Owns: `scripts/lib/architecture/typescript-resolve.js` (new), `scripts/lib/architecture/composition-page-map-resolver.js`, `scripts/lib/architecture/composition-checks.js`, `test/composition-page-map.test.ts`.
  - Edits: D1 reimplementation + `projectPath` threading (resolver, `renderScopes` call sites); D2 new helper; D3 regex arm; D4 guards; D5 dedupe Set.
  - No other unit depends on or shares these paths.

### Docs

- No agent or human doc is affected: `post-build-gate.md`'s check-16 checklist lines and the CLI header comment stay true under the new import reading and the missing-path failure.

## Verification

### Criterion 1 — Check 16 passes `import X, { type Y }`, multiline, `import * as X` rendered `<X.default />`, `import { default as X }`; fails a `import type`-only page and a non-importing page.

- Mechanical: D1 local derivation + D3 render matching at the checker boundary.
- Observation: run the architecture CLI on materialized projects; Check 16 block shows no `[FAIL]`/`missing import` for the four pass pages, and `[FAIL]` + `<slug>: missing import for comp-body` for the two fail pages. Catches the product failure from #813 (false "missing import") and over-counting from type imports.
- Boundary: real CLI (`spawnSync node verify-astro-architecture.js`) against tmp fixture projects — the same boundary existing tests use.
- Tests (new, in `composition-page-map.test.ts`):
  - `'#813: pages importing the component through mixed, multiline, namespace, and named-default forms pass check 16'` — pages `form-mixed` (`import X, { type HeroVariant }` + a second `import { type AltListProps }` of an unused map component), `form-multiline` (mixed multiline), `form-ns` (`* as Ns` + `<Ns.default />`), `form-named` (`{ default as RenamedBody }`).
  - `'#813: a type-only component import, no component import, and a shared broken multi-binding fail check 16'` — pages `form-type-only`, `form-no-import`, `form-broken-multi` (`{ default as Gone, AlsoGone }` from a missing file).
- Commands:
  - `akrogon run-check --name c1-pass-forms -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts -t 'pass check 16'`
  - `akrogon run-check --name c1-fail-forms -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts -t 'fail check 16'`
- Size: seconds. Rerun trigger: any edit under `scripts/lib/architecture/` or the test file.

Condition trace (what the decisions could break, where the case runs):

- cond-type-decl (D1): an `import type { Props }` declaration must emit no local. Case: `form-type-only` fails check 16. Red at planning: temporary edit widening the regex to brace/type forms → expected red, recorded below; restored before commit. (Without the temp edit the case is green today for the wrong reason: the old regex misses it anyway.)
- cond-type-specifier (D1): a `type` specifier inside braces (`{ type AltListProps }`, `{ type Y }`) must emit no local — discriminating because the specifier's file is an unused map component, so a wrongly counted local surfaces as `extra imported component`. Case lives on `form-mixed`. Red at planning: same temporary edit.
- cond-no-import (existing behavior D1 must keep): a page with no component import must still produce `missing import`. Case: `form-no-import`. Red at planning: temporary edit dropping the `!scope` push in check 16.
- cond-namespace-render (D1+D3): `<Ns.default />` must match the `Ns.default` local both for presence and render order. Case: `form-ns`. Genuinely missing today (regex can't parse `* as`) — new-test red, no temp edit.
- cond-multi-local (D1+D5): two locals bound to one unresolvable specifier must report `import source not resolvable` once. Case: `form-broken-multi`, assertion `(block.match(/Nope\.astro/g) ?? []).length === 1`. Genuinely missing today (brace imports unread).
- cond-unresolvable (existing): same-name-other-folder and missing-file specifiers stay findings — proven by existing test `'break: import resolving to a same-named file in another folder, or to no file, is a named finding'`; no new case.
- cond-side-effect (D1): `import './x.astro'` binds no local — traced: an entry without `local` cannot satisfy `imports.some(i => matchComponent(i.resolved, …))` usefully and has no render local, so no entry is emitted; no case needed beyond grammar-walk correctness (an expression-statement `import()` isn't an `ImportDeclaration`).

Red evidence recorded below after runs.

### Criterion 2 — Checks 16 and 17 fail naming a given composition maps path that does not exist.

- Mechanical: D4 guard replacing the silent `skipped` return.
- Observation: CLI exit 1; Check 16 and Check 17 blocks each `[FAIL]` and contain the missing path string. Catches the product failure where a wrong maps path passed the whole gate as skipped.
- Test (new): `'#813: a composition maps path that does not exist fails checks 16 and 17 naming the path'` — `materialize()` project, `runArchitecture(project, join(project, 'no-such-maps'), library)`.
- Command: `akrogon run-check --name c2-missing-maps -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts -t 'maps path that does not exist'`
- Size: seconds. Rerun trigger: edits to `composition-checks.js` guards.

Condition trace:

- cond-absent-skip (D4 must keep): a run with no `--composition-maps-path` still skips check 16 — case: `runCli`-style call without the flag asserting `[PASS] ... skipped`. Add inside the c2 test as a second run. Red at planning: temporary edit making `!compositionMapsPath` fail.
- cond-names-path (D4): the failure must name the path — asserted via `block.toContain(missingMaps)`; a violation (not naming it) fails the assertion. Red at planning: genuinely missing behavior today (run exits 0 skipped).

### Criterion 3 — Architecture tests pass from the framework root with no site `node_modules`.

- Mechanical: D2's `paths: [__dirname, projectPath]` order — fixtures materialize no `node_modules`, so the framework copy at `__dirname` is the only resolvable source; the criterion-1/2 runs exercise it.
- Observation: the full architecture selftest bundle exits 0; plus a unit proof that the framework copy wins even when a site copy exists.
- Commands:
  - `akrogon run-check --name c3-arch-selftests -- bun run test:sb-arch-selftests`
  - `akrogon run-check --name c3-resolve-order -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts -t 'typescript-resolve'`
- Test (new): `'typescript-resolve prefers the framework copy over the project copy'` — fixture `node_modules/typescript` in the tmp project; `resolveTypeScriptPath` must return a path under the repo root. Red at planning: module does not exist yet (missing behavior). The site-fallback arm (framework copy absent) is already proven by the recorded consumer proof (`typescript 5.9.3 resolved at <Buffalo>/node_modules/typescript`, state.yaml `proofs[]`); no fixture can delete the real framework `node_modules` safely.
- Size: minutes. Rerun trigger: `merge_checks`/any diff under `dev-build-astro/scripts` or its tests.

## Red run records

All runs: `akrogon run-check --name <label> -- bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts -t <pattern>`, exit 1 each. `check <label>: 1 <log>` lines:

- `check c1-pass-forms: 1 .../check-c1-pass-forms-1795355171221-2485761.log` — intended red (missing behavior): check 16 reports `missing import for comp-hero`/`comp-body` on all four pass pages; the regex reads none of the forms.
- `check c1-fail-forms: 1 .../check-c1-fail-forms-1795355173951-2487078.log` — intended red for `cond-multi-local`: `Nope.astro` never reported (brace import unread). The three `missing import` lines pass today for the wrong reason (regex reads no imports at all).
- `check c1-violation-type-forms: 1 .../check-c1-violation-type-forms-1795355204012-2499922.log` — temp-edit red for `cond-type-decl` + `cond-type-specifier` (regex widened to `import\s+([\s\S]*?)\s+from`, discarded): `form-type-only` produced "Render count mismatch" instead of `missing import`, and `form-mixed` produced `extra imported component AltListProps (comp-alt-list)`.
- `check c1-violation-no-import: 1 .../check-c1-violation-no-import-1795355215742-2504401.log` — temp-edit red for `cond-no-import` (`missing import` push dropped, discarded): check 16 reported `[PASS] Composition map parity verified`.
- `check c2-missing-maps: 1 .../check-c2-missing-maps-1795355176317-2487488.log` — intended red (missing behavior): run exits 0, check 16 prints `[PASS] Composition maps not provided — skipped`.
- `check c2-violation-absent-skip: 1 .../check-c2-violation-absent-skip-1795355226196-2505716.log` — temp-edit red for `cond-absent-skip` (both guards forced to `COMPOSITION_MAPS_MISSING`, discarded): no-flag run prints `COMPOSITION_MAPS_MISSING: null` instead of `skipped`.
- `check c3-resolve-order: 1 .../check-c3-resolve-order-1795355177769-2487731.log` — intended red (missing module): `Cannot find module '../scripts/lib/architecture/typescript-resolve.js'`.
- `check c3-arch-selftests: not run at planning` — whole-suite proof; run at implement end and merge gates, not a per-criterion red.
- `cond-namespace-render`, `cond-names-path` — covered by the genuine missing-behavior reds above, no separate temp edit needed.
- `cond-unresolvable`, `cond-side-effect` — existing test coverage / traced reason per criterion 1's table.

Note: the first `c1-pass-forms` run (`check-c1-pass-forms-1795355167460-2485189.log`) failed on a module-level `require` of the not-yet-existing `typescript-resolve.js`; the require was moved inside the test. Logs cited under `implementation/`.

## Implementation notes

- 2026-11-22: D2 refines — `require.resolve('typescript', { paths })` cannot carry the locked order under Bun, which answers from its install cache ahead of the site copy (review-B F2). `typescript-resolve.js` instead walks `node_modules` ancestor chains by hand (Node semantics): `__dirname` chain first, `projectPath` chain second; a missing install throws naming both roots.
