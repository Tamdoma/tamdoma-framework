# Test typecheck (#665)

## Question

1. Which test code goes under the compiler, and at what strictness?
   - 1a (recommended) Every `.ts` under `.claude/hooks/` including `tests/` and fixture scripts, in `hooks:typecheck` at its strict options with `types` pinned; delete `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`, `hooks:typecheck:state-fixtures` and its pin; fix what the compiler reports with no new casts.
   - 1b Harness only (`tests/harness/*.ts`) strict, plus the one `gates.test.ts` import fix. Cost: the seed's first case and stale keys in test bodies stay unseen.
   - 1c Wire `tsconfig.tests.json` as is. Cost: `strict:false` makes about 154 false errors in production code.

### Carries

Signposts 2a, 3a, 4a. skills-typecheck (handed off 2026-11-14): operator kept skill tests out.

## Findings

- better-than-training · `tsconfig.hooks.json` excludes `.claude/**/tests/**`; `tsconfig.tests.json` unrun since 2026-04-20; `tsc -p tsconfig.tests.json --types bun` 511 errors, about 154 in production files from `strict:false` (A,B,C,D,E; E R3a for the 154).
- better-than-training · strict run over hook tests: about 507 errors in 115 test files plus 22 DOM errors in an imported `verify-form-delivery.ts` (C,E); the total depends on the program definition (B R2, E R3b).
- better-than-training · `satellite-config-fixture.ts` compiles clean alone; errors show at `orchestrator-wrapper.test.ts:33,93` (C R2). Stale keys Bun ignores: `deliverable-verification.test.ts:388`, `handoff-resolver.test.ts:450`, `effort-failures.test.ts:748` (C R2) · decides against 1b.
- better-than-training · local `node_modules/@types/@types` self-symlink makes `hooks:typecheck` exit 2 (TS2688) because no `types` is pinned (C,D,E).
- record · `LESSONS.md` names casts hiding type errors (D).

## Taken

A's pick under full autopilot, not operator words: 1a, with option alignment. Decided by signpost 3a (extend the existing owner, the compiler, rather than add a check) and 2a (delete the dead and special-case configs), and by evidence that test bodies hold the seed's own error and stale keys Bun ignores (C R2).

Binding decisions:
1. `hooks:typecheck` covers every `.ts` under `.claude/hooks/`, including `tests/` and `tests/fixtures/*/scripts/`, and excludes fixture data trees under `tests/fixtures/` (recorded or synthetic site sources judged as bytes, and deliberately negative inputs such as `fixtures/browser-policy/scanner-negative/`) (D X4).
2. Strictness stays `strict: true` from `tsconfig.base.json`. The hooks program may adopt the skills program's `lib` (`DOM`, `DOM.Iterable`), `bundler` resolution with `allowImportingTsExtensions`, and pins `types` (`bun`, `node`), so imported skill files compile as they do in `skills:typecheck` and the local `@types/@types` self-link no longer breaks it (C, E). Production hook errors caused by the option change are fixed at source.
3. `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`, `hooks:typecheck:state-fixtures` and the pin test "hooks core includes the focused strict fixture-helper check" are deleted.
4. Errors are fixed at the type or the data, never by a new `as unknown as`, `as any`, `@ts-ignore` or `@ts-expect-error`; the reviewing seat reads the diff for that. The repair set is what the program reports at the leaf's base (695 in 128 files at 08e322db25 before excluding fixture data, D X5).
5. Skill tests stay out (Off route, operator's skills-typecheck decision 2026-11-14).

Rejected: 1b harness only (misses the seed's call-site error and stale keys); 1c `tsconfig.tests.json` as is. Standing dissent: E (harness only).
