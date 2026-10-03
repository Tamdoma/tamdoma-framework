# Brief U3: new test file `.claude/hooks/tests/verify-aliases.test.ts` (plan U3)

## 1. Goal

One new bun:test file proving brief done-criteria 1–4 against the live `package.json` and the exported traversal in `contracts-verify.ts`.

## 2. Acceptance criteria

- **C1 (composition):** read `package.json` scripts; prove (a) `framework:verify:fast` is the `--sequential --no-exit-on-error` list of exactly `hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index`; (b) the `bun run` closure of `framework:verify` equals the closure of `framework:verify:fast` unioned with the closure of base `framework:verify:core` at `git show $AKROGON_BASE:package.json` — treat pure composition aliases (a script whose body is only `bun run`/`bun run --*` invocations, e.g. base `hooks:verify:core`) as preserved by their member commands, so the union compares the effective step set; fail on any base-reachable step missing.
- **C2 (reporting shape):** `mkdtempSync` fixture `package.json` with `framework:verify` = `bun run --sequential --no-exit-on-error ok-one bad-two ok-three bad-four`, `bad-*` = `exit 1`; spawn `bun run framework:verify` in the fixture; assert output names `bad-two` and `bad-four` and exit code is non-zero.
- **C3 (traversal):** fixture root `package.json` where `framework:verify` chains `--sequential` and `--parallel` lists to leaf scripts that run `bun .claude/...` paths; assert `collectFrameworkVerifyEvidence(fixtureRoot)` contains the leaf `.claude/` paths and `reachableScriptNames` returns the listed names. Add a comment: on the base version this fails at the missing export / flag capture.
- **C4 (guard):** `framework:verify` script equals `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core` (the behavioral sentinel test already lives in `run-with-root-state-guard.test.ts`; reference it by name).

## 3. Read-first

- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — fixture patterns (`mkdtempSync`, `spawnSync('bun', ...)`, `sourceRoot`).
- `.claude/hooks/tests/contracts-verify.test.ts` — how `contracts-verify` exports are imported: `import { ... } from '../../workflow/scripts/contracts-verify'`.
- `package.json` — the new `framework:verify*` scripts.
- `ponytail.md` in this skill folder.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/verify-aliases.test.ts` (new file only).

- `reachableScriptNames(scripts: Record<string, string>, rootScript: string): Set<string>` and `collectFrameworkVerifyEvidence(repoRoot?: string): Set<string>` are exported from `../../workflow/scripts/contracts-verify`.
- `AKROGON_BASE` env is set at run time; use `process.env.AKROGON_BASE ?? 'HEAD'` so the file also runs standalone.

## 5. Do-not

- Do not edit `package.json`, `contracts-verify.ts`, or `run-with-root-state-guard.test.ts` — owned by other units; a needed change there is a mismatch return.
- Do not run `bun test` without `./` prefix (name-filter footgun); target the file as `./.claude/hooks/tests/verify-aliases.test.ts`.
- Do not add fixture helpers with `as unknown`/`as any`; type the script map (see existing `PackageManifest` pattern).

## 6. Ordered steps (~1 file, <15 turns)

1. `bun install` in the worktree.
2. Write the test file.
3. Run §7 commands; all green.

## 7. Commands

- `export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
- `bun test ./.claude/hooks/tests/verify-aliases.test.ts`
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence, report

Commit only the new test file; return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
