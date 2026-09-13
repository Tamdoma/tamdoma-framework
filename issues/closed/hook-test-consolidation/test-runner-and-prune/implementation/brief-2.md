# Brief 2: mechanical batch A — 40 files, test-agent-lane-scope-tripwires … test-hook-syntax

## 1. Goal

Rename and convert the first mechanical batch (plan D2, D3): 40 files under `.claude/hooks/tests/` from `test-*.ts` to `<name>.test.ts`, harness → `bun:test`.

## 2. Acceptance criteria

1. Each of the 40 files exists as `<name>.test.ts` (strip `test-` prefix), old name gone.
2. Each file imports `test`/`expect` from `bun:test`, has no `harness/test-harness` or `harness/asserts` import, no `finish()`, no `process.exit`, no `require.main` footer, no self-executing runner tail.
3. Each converted file passes `bun test --isolate .claude/hooks/tests/<name>.test.ts` run from the repo root.
4. Module-scope code that interleaved between `test()` calls is moved into `beforeEach`/`beforeAll` or the test body — audited per file, not assumed.
5. `test-agent-lane-scope-tripwires.ts` internal path map keys updated to the new file names (`agent-lane-scope-tripwires.test.ts`, `normalize-agent-canonicalization.test.ts` — the second file is renamed in batch B; write the final name now).
6. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D2/D3 assert-mapping table
- `.claude/hooks/tests/harness/{test-harness,asserts}.ts` (what is being replaced)
- `.claude/hooks/tests/state-fixtures.test.ts` + `temp-project-root.test.ts` (converted pattern to copy — brief-1 output)
- Skill `ponytail.md`

## 4. Change list and needed interfaces

Files (all under `.claude/hooks/tests/`): agent-lane-scope-tripwires, analytics-config-contracts, blueprint-call-refs, blueprint-checkpoint-cadence, blueprint-extension-points, blueprint-output-declarations, blueprint-pack-refs, browser-core-install, browser-override-schema, browser-pack-schema, browser-packs-phase-field, browser-path-policy-hooks, browser-path-policy, browser-policy-classifier, browser-recipe-schema, browser-run-manifest-schema, content-path-matching, context-embed-top-level-subroutine, contracts-verify, declared-output-window, deliverable-verification-lifecycle, effective-phase-closure, effective-phases, engine-v2-smoke, extension-selection-flow, extension-verify-gates, fixture-consumer-state-isolation, frontmatter-fence-closure, handoff-extraction, handoff-resolver, handoff-schema-conformance, handoff-schema-delta, handoff-schema-ownership, handoff-schema-subroutine-contracts, handoff-schema-verified-inputs, handoff-schema-when-mode, hash-canonical, hook-runtime-overhead, hook-syntax — each `test-X.ts` → `X.test.ts`.

Conversion per file: `import { test, expect } from 'bun:test'`; assert map: `assertEqual(a,b,msg)` → `expect(a,msg).toBe(b)`; `assertContains` → `toContain`; `assertNull`/`assertNotNull` → `toBeNull()`/`not.toBeNull()`; `assertDeepEqual` → `toEqual`; `assert`/`assertTrue`/`assertFalse` → `toBe(true)`/`toBe(false)`; delete `finish()`/`process.exit`/`require.main`/runner tails. Files spawning `bun`/`spawnSync` get an explicit timeout on the spawning test (`test(name, fn, { timeout: ms })` — pick from the spawn's own timeout, typically 30000+). A codemod for the mechanical transforms is encouraged; write it under `/tmp`, never in the repo, and delete it after.

## 5. Do-not, reasons and exceptions

- Do not touch files outside the 40 listed — other batches own them, including `test-enforcement-parity.ts`, the git files, and the orphans.
- Do not delete `harness/test-harness.ts` or `harness/asserts.ts` — unconverted files still use them; brief-6 deletes.
- Do not change `package.json`, `bunfig.toml`, or any harness file — brief-1/4/6 own those surfaces.
- Do not weaken a failing assertion to go green — return a mismatch with evidence instead; the exception is a revised brief from B.
- Keep `fixtures/` free of `*.test.ts` — `bun test` discovers that suffix recursively.

## 6. Ordered steps

1. `git mv` all 40 files to their new names.
2. Codemod the mechanical transforms; then per-file audit for interleaved module-scope code (criterion 4) and spawn timeouts.
3. Update `agent-lane-scope-tripwires.test.ts` internal path keys (criterion 5).
4. Run each file: `bun test --isolate .claude/hooks/tests/<name>.test.ts` from repo root; repair conversion defects within these files only.
5. Run the section-7 command.

Advisory size: ~40 files, under 60 turns. If the audit reveals a file needing redesign rather than conversion, return a mismatch naming it.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All 40 files green individually + section-7 output pasted. Fill in below and return the report.

Changed files and reasons: 40 files `test-*.ts` → `<name>.test.ts` converted to bun:test (worker sa-4 codemod + audit, exhausted turns before verification); `normalize-agent-canonicalization.test.ts` converted by B (module-scope `finally` cleanup moved to `afterAll` — collect-first ordering bug); `frontmatter-fence-closure.test.ts` 38 bare assert* calls converted by B (codemod missed them); `handoff-resolver.test.ts` module-scope `cleanup();cleanupFixture()` moved to `afterAll` and one `assert(obj)` → `toBeTruthy()` fix by B; `hook-syntax.test.ts` entrypoint hooks (10 files calling `main()` at top level) switched from `require()` to `spawnSync` with a generic payload — requiring them exits the runner.
Tests run: `bun test --isolate` over all 40 files: 573 pass, 0 fail; `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 34 passed, 0 failed; `bun run contracts:verify` → contracts: ok.
Known limitations: none.
Unverified criteria: none.
