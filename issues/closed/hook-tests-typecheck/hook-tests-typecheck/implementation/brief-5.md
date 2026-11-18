# Sub-brief U5 — repair shard B: handoff-schema + selection flow

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files (89 base errors). Plan decision D4: fix at the type or the data; invalid-input literals are typed at the boundary input type (e.g. `unknown` passed where the test deliberately feeds invalid data to a validator), never a cast.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned `.test.ts` files still pass under `bun test --isolate`.

Owned files (base errors):
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (44)
- `.claude/hooks/tests/extension-selection-flow.test.ts` (28)
- `.claude/hooks/tests/phase-actor.test.ts` (20)
- `.claude/hooks/tests/context-embed.test.ts` (1 — TS2739 `handoff` literal missing `id, outputs` from `ParsedHandoff` at ~line 95)

## 3. Read-first list

Owned files, `.claude/hooks/validation/validate-handoff-schema.ts` (`HandoffObject`, `InputManifest`, `ManifestEntry` from `../types/contracts`), `ParsedHandoff`'s declaration for context-embed, `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`.

## 4. Change list and needed interfaces

Owned paths: the four files. Prerequisite: U1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- `validate-handoff-schema.test.ts` exclusion: the `process.on('exit', ...)` exit-handler lines (~1838, ~3356) belong to leaf `bun-test-exit-cleanup`; do not touch them.
- The validate-handoff-schema errors are literals passed where `InputManifest`/`HandoffObject` is expected while the test deliberately supplies incomplete/invalid data — the production function validates data at runtime; type the argument as the boundary input (`unknown` at the call site or a variable typed `unknown`) rather than completing a fake or casting. Where a literal is *meant* to be valid, fix the data instead.
- Do not edit other files; imported-module causes are mismatches.
- Do not change test expectations; wrong expectations are mismatches.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: four files, strict-clean, no casts, exit-handler lines untouched; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths for the live list.
3. Fix file by file; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per owned `.test.ts` file changed (all four are test files), naming the type/data fixes and that no expectation changed.

Advisory size: 4 files, ~89 errors, under 50 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u5-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; report owned-error count as `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u5-tests -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/extension-selection-flow.test.ts ./.claude/hooks/tests/phase-actor.test.ts ./.claude/hooks/tests/context-embed.test.ts` — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers per test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
