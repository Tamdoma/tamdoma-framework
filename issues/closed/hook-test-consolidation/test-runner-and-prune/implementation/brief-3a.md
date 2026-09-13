# Brief 3a: mechanical batch B1 — 23 files, test-inject-context … test-resume-state-contract

## 1. Goal

Rename and convert the first half of mechanical batch B (plan D2, D3): 23 files under `.claude/hooks/tests/` from `test-*.ts` to `<name>.test.ts`, harness → `bun:test`.

## 2. Acceptance criteria

1. Each of the 23 files exists as `<name>.test.ts` (strip `test-` prefix), old name gone.
2. Each file imports `test`/`expect` from `bun:test`, has no `harness/test-harness` or `harness/asserts` import, no `finish()`, no `process.exit`, no `require.main` footer, no self-executing runner tail.
3. Each converted file passes `bun test --isolate ./.claude/hooks/tests/<name>.test.ts` run from the repo root (note the `./` prefix — bare paths are treated as name filters).
4. Module-scope code interleaved between `test()` calls moved into `beforeEach`/`beforeAll` or the test body — audited per file. Module-scope cleanup/setup calls after the last `test()` must move to `afterAll`/`beforeAll` (collect-first semantics: they would run before any test body).
5. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D2/D3 assert-mapping table
- `.claude/hooks/tests/harness/{test-harness,asserts}.ts`
- `.claude/hooks/tests/state-fixtures.test.ts`, `handoff-resolver.test.ts` (converted patterns — note its `afterAll` usage)
- Skill `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

Files (all under `.claude/hooks/tests/`): inject-context, input-manifest-vocabulary, integration-write-non-canonical, library-injection-regressions, library-injection, manifest-enforcement-batch, merge-docs-scripts, migrate-mode-source, migrate-patch-archive, mode-drift-pretool, override-ref-integrity, page-assembly-fidelity-carrier, parallel-execution-mandate, parallel-with-phase-flow, path-security-golden, phase-actor, phase-advancement, phase-decomposition-rules, phase-precondition, producer-consumer-bindings, recipe-pack-id-collision, registry-path-normalization, resume-state-contract — each `test-X.ts` → `X.test.ts`.

Conversion per file: `import { test, expect } from 'bun:test'` (add `beforeAll`/`beforeEach`/`afterAll`/`afterEach` as needed); assert map: `assertEqual(a,b,msg)` → `expect(a,msg).toBe(b)`; `assertContains` → `toContain`; `assertNull`/`assertNotNull` → `toBeNull()`/`not.toBeNull()`; `assertDeepEqual` → `toEqual`; `assert`/`assertTrue`/`assertFalse` → `toBe(true)`/`toBe(false)` — but `assert(x, msg)` where x is not strictly boolean → `expect(x, msg).toBeTruthy()`. Delete `finish()`/`process.exit`/`require.main`/runner tails. Spawn-heavy tests get explicit `{ timeout }`. Codemod under `/tmp` allowed; delete after. Never `require()` an entrypoint hook that calls `main()` at top level — spawn it.

`test-registry-path-normalization.ts` and `test-resume-state-contract.ts` already import `bun:test` — still need rename, `process.exit`/`finish` removal if present, and the ordering audit.

## 5. Do-not, reasons and exceptions

- Do not touch files outside the 23 listed — other units own them.
- Do not delete `harness/test-harness.ts` or `harness/asserts.ts` — unconverted files still use them.
- Do not change `package.json`, `bunfig.toml`, or harness files.
- Do not weaken a failing assertion — return a mismatch with evidence; exception is a revised brief from B.
- Keep `fixtures/` free of `*.test.ts`.

## 6. Ordered steps

1. `git mv` all 23 files to their new names.
2. Codemod mechanical transforms; per-file audit for interleaved module-scope code, trailing setup/cleanup calls, non-boolean asserts, and spawn timeouts.
3. Run each file: `bun test --isolate ./.claude/hooks/tests/<name>.test.ts` from repo root; repair conversion defects within these files only.
4. Run the section-7 command.

Advisory size: ~23 files, under 50 turns. A file needing redesign rather than conversion returns as a mismatch.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All 23 files green individually + section-7 output pasted. Fill in below and return the report.

Changed files and reasons: 23 files `test-*.ts` → `<name>.test.ts` converted to bun:test (worker sa-7 codemod + audit, exhausted turns before verification). B repairs: `phase-actor.test.ts` module-scope `cleanupFixture()` tail moved to `afterAll` and module-scope `activateWorkspace` moved into the test (collect-first ordering); `integration-write-non-canonical.test.ts` one `assertEqual` arg-order fix; `library-injection.test.ts` rebound `SKILLS_ROOT` to a `createTempProjectRoot` root with `.claude/skills` copied in — it was writing fixture skills into the real `.claude/skills/` (hermeticity violation, leaked dirs cleaned).
Tests run: `bun test --isolate` over all 23 files: 288 pass, 0 fail; `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 34 passed, 0 failed; `bun run contracts:verify` → contracts: ok.
Known limitations: none.
Unverified criteria: none.
