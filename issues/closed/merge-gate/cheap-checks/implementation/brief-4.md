# Sub-brief 4: verify-aliases assertions for cheap/fast

## 1. Goal
Update `.claude/hooks/tests/verify-aliases.test.ts` for the new cheap/fast composition (plan D4). Proves done-criterion 2's static half: fast = cheap + hooks:selftest, schema-version-bumps reached exactly once in the `framework:verify` closure.

## 2. Acceptance criteria
1. `fastBaseline` becomes the cheap member list in this exact order: `bun:verify-pin`, `hooks:parity`, `contracts:verify`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `lint`, `test:schema-version-bumps`, `validators:verify-secret-env`, `validators:verify-secret-env-index`. `hooks:selftest` is NOT in it.
2. The existing test `framework:verify:fast is one sequential no-exit-on-error list of exactly the baseline` is updated to assert fast's body is `bun run --sequential --no-exit-on-error framework:verify:cheap hooks:selftest`, AND that `framework:verify:cheap` is exactly `bun run --sequential --no-exit-on-error ` + fastBaseline. Cited source for changing this existing expectation: leaf brief done-criterion 2 / design Taken 1a ("fast = cheap + hooks:selftest is asserted") — the old flat list contradicts the locked decision.
3. One new test asserts `test:schema-version-bumps` is reached exactly once inside the `framework:verify` closure: reachable via `framework:verify:cheap` (or count occurrences across `reachableScriptNames(current.scripts, 'framework:verify')` membership AND absent from `reachableScriptNames(current.scripts, 'framework:verify:core')`). Count membership, not just direct tokens — the design's phrase is "runs once across fast and core".
4. All other existing tests unchanged.

## 3. Read-first
- `.claude/hooks/tests/verify-aliases.test.ts` — the file; helpers `reachableScriptNames`, `effectiveSteps`, `directTokens`, `manifestAt`, `script`.
- `package.json` :162-168 — the landed cheap/fast scripts (unit 1 already merged: `framework:verify:cheap` exists, `framework:verify:fast` is `cheap hooks:selftest`).
- ponytail.md (skill folder); plan D4 at `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/cheap-checks/plan.md`.

## 4. Change list and interfaces
Owns: `.claude/hooks/tests/verify-aliases.test.ts`. Prerequisite: landed (package.json cheap/fast exist on this HEAD). No shared resource. Note `akrogonBase` in this file is `process.env.AKROGON_BASE ?? 'HEAD'`; base manifest at `AKROGON_BASE` still has the OLD script shapes, so keep its uses unchanged — the base-coverage test compares base core vs current core, unaffected by fast changes.

## 5. Do-not
- Do not change any other test in the file or helpers. Reason: scope; criteria name exactly two edits + one new test.
- Do not touch `package.json`. Reason: unit 1 landed it.
- Exception: a revised brief from A.

## 6. Ordered steps
1. Read the file; apply AC1-3.
2. `bun test ./.claude/hooks/tests/verify-aliases.test.ts` — `./` prefix required. All green. (The deliberate break is already visible: run it BEFORE editing once to see the stale fastBaseline fail — cheap red/green evidence.)
3. Run section 7 command.
4. Commit: `test(verify-aliases): assert cheap composition and single schema-bump run` or equivalent. Existing test file changed → commit MUST end with `Test-Change: .claude/hooks/tests/verify-aliases.test.ts <source and reason>` trailer (reason: fastBaseline rewritten to the cheap list per leaf criterion 2/design Taken 1a; single-run assertion added; no unrelated expectations changed). Return SHA.

Advisory size: 1 file, under 8 turns.

## 7. Commands
After `bun install --frozen-lockfile` in the worktree:
```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```
with `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188` exported. Plus `bun test ./.claude/hooks/tests/verify-aliases.test.ts`. Paste tails.

## 8. Done-when, evidence and report
AC1-4 true; targeted test green; commit SHA returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
