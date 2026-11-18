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

Correction 2026-11-18 (A under autopilot, leaf review): every non-data `.ts` under `tests/fixtures/` is in, not only `*/scripts/` (C). The `hooks-verify-chain.test.ts:50` member pin goes with the script, and `verify-aliases.test.ts` gains a retirement rule for a `tsc -p` step whose files `hooks:typecheck` now covers (B, C, D, E). The fixture helper criterion is acceptance of schema-complete sites with no cast. No new boundary schema type (D). Held: B (planted excess key rejected).

## Charting observations

- tsc reports hook-test type errors under strict options (leaf hook-tests-typecheck): command `npx tsc --noEmit -p <scratch tsconfig extending tsconfig.hooks.json with types [bun] over .claude/hooks/**>`; identity door A local shell (t1xr); target framework repo at 9ed11cb185 (A) and 08e322db25 (D); version typescript from node_modules at those heads; date 2026-11-18; result 695 errors in 128 files including gates.test.ts(13,8) TS2459 and orchestrator-wrapper.test.ts TS2353; cleanup scratch tsconfig deleted with the scratchpad; limits counts include fixture data trees the leaf excludes; does not size the option-change effect.
- hooks:typecheck fails on a self-referencing @types entry without a types pin (leaf hook-tests-typecheck): command `bun run hooks:typecheck (main checkout)`; identity door A local shell (t1xr); target framework main checkout; version 08e322db25; date 2026-11-18; result TS2688 Cannot find type definition file for '@types'; passes with --types bun (slots C, D, E); cleanup none; limits the stray entry is local to this checkout.
- verify coverage check has no retirement rule for a removed tsc -p step (leaf hook-tests-typecheck): command `reading of .claude/hooks/tests/verify-aliases.test.ts lines 275-319 and 434-454 (slots B, C)`; identity door A local shell (t1xr); target framework main checkout; version d5f0d61912; date 2026-11-18; result retirement covers bun, node and python3 entry files and tsconfig.skills.json takeovers only; removing hooks:typecheck:state-fixtures would report a missing base name; cleanup none, read only; limits reading only; not run with AKROGON_BASE at charting.
- second pin on hooks:typecheck:state-fixtures (leaf hook-tests-typecheck): command `sed -n 43,58p .claude/hooks/tests/hooks-verify-chain.test.ts`; identity door A local shell (t1xr); target framework main checkout; version d5f0d61912; date 2026-11-18; result hooks:verify:core member list at line 50 includes hooks:typecheck:state-fixtures; cleanup none, read only; limits reading only.
