# Brief: hook-tests-typecheck

## What

`bun run hooks:typecheck` compiles every `.ts` under `.claude/hooks/` at `strict: true` and passes, except the fixture data trees under `.claude/hooks/tests/fixtures/` named in the design. Fixture helper and replay scripts stay in. `.claude/workflow/**/*.ts` stays in. `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json` and the `hooks:typecheck:state-fixtures` script are deleted, and the verify coverage check accepts that deletion because `hooks:typecheck` now compiles those files. Every error the new program reports at the leaf's base is fixed at the type or the data. (A,B,C,D,E)

## Why

#665: hook tests sit outside every typecheck, so a type import of a symbol the module does not export (`gates.test.ts`) and a fixture helper typed as the consumer view (`satellite-config-fixture.ts`, errors at `orchestrator-wrapper.test.ts` call sites) pass. Test bodies also carry stale keys Bun ignores (`deliverable-verification.test.ts`, `handoff-resolver.test.ts`). `tsconfig.tests.json` has never run and at `strict:false` reports false errors in production code. A missing `types` pin makes `hooks:typecheck` fail on a stray `node_modules/@types/@types` entry.

## Done-criteria

1. `bun run hooks:typecheck` passes with every `.ts` under `.claude/hooks/` in its program except the named fixture data trees, and fails when a hook test imports a type its module does not export. Proof: `bun run hooks:typecheck` passes on the leaf's head; the leaf report lists the program's files (`tsc --listFilesOnly`) showing hook tests and fixture scripts present and the data trees absent; the reviewing seat plants the `gates.test.ts` import back once and sees it fail. (A,B,C,D,E)
2. `satelliteConfigFixture` accepts the schema-complete site objects its callers pass, with no cast at the `orchestrator-wrapper.test.ts` call sites. Proof: `bun run hooks:typecheck`; the reviewing seat reads the helper's type. (A,D,E)
3. `hooks:typecheck` passes in a checkout whose `node_modules/@types` holds a self-referencing `@types` entry. Proof: the leaf report shows the run.
4. With `AKROGON_BASE` at the pre-change revision, the verify coverage check passes with `hooks:typecheck:state-fixtures` removed, because its five files are in the `hooks:typecheck` program, and still fails when a removed `tsc -p` step's files are in no remaining program. Proof: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` with the leaf's own good case and broken case. (A,B,C)
5. Hook tests still pass after the type fixes. Proof: `bun run hooks:selftest`. (A,D)
6. The diff adds no `as unknown as`, `as any`, `@ts-ignore` or `@ts-expect-error`. Proof: the reviewing seat reads the diff.
7. The lessons stop: the `learnings/LESSONS.md` lines for `learnings/history/2026-09-13-fixture-helper-consumer-view-type.md` and `learnings/history/2026-09-14-test-type-import-unverified-export.md` are removed, and each history file gets `Applied <date> by <commit or file>: hook tests compile under hooks:typecheck`. Proof: the diff.
