# Brief 3 — U3: emit-boundary verification (gate-repairs.ts must stay unchanged)

## 1. Goal

Verify that `gate-repairs.ts` `emit` already satisfies criterion 3 and carries no leaf diff: a `producer: operator`, `kind: rendered_review` finding at `route: development-render-verify` emits `repairs: []`/`operator_dispositions` and never a `repairs[]` entry. Plan decision D8. This is a verification-only unit: the expected code diff is zero.

## 2. Numbered acceptance criteria

1. `bun test` on `.claude/hooks/tests/gate-repairs-adapter.test.ts` is green, including the committed case `emit routes a producer: operator rendered_review finding to operator_dispositions, never repairs` (added by `d0226974`).
2. `git diff <base> -- .claude/skills/_shared/scripts/gate-repairs.ts` is empty (base `4e5832fe2c319e2b74081d538f86a92e4f5571b0`; the worktree HEAD contains only the test commit `d0226974` on top).
3. If the test is red or the file differs from base, do not repair: return the failing output verbatim to A as a mismatch (D8 forbids emit edits in this leaf).

## 3. Read-first list

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `mapFindings` disposition predicate: `f.producer === 'operator' && (route === 'development-render-verify' && f.kind === 'rendered_review') || …` (~L164).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — the criterion-3 case (~L275–320); read, never edit.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/_shared/scripts/gate-repairs.ts` for verification; expected zero edits. If a diff is truly required, that is a mismatch — return it.
- Shared test resource: none. Must land first: nothing. Worker worktree creation commit: `d022697433` (leaf HEAD at wave start).
- Report a commit only if something legitimate was committed (should be nothing); the return is the two verification outputs.

## 5. Do-not, reasons and exceptions

- Do not edit `gate-repairs.ts` or any other file — verification only; any needed fix is a mismatch returned to A with evidence.
- Do not run the full suite or `akrogon verify` — A runs those at leaf level.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand (one shared stash across worktrees); to check base behavior use a second worktree of the base. To set work aside: commit as WIP, then before returning `git reset --soft d022697433` and make the unit's one returned commit (expected: no commit at all).

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (dependencies are not installed in a fresh worktree).
2. Read `mapFindings` and the criterion-3 test; confirm the predicate routes the case.
3. Run: `akrogon run-check --name u3-emit-boundary -- bun test --timeout=30000 ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
4. Run: `git diff 4e5832fe2c319e2b74081d538f86a92e4f5571b0 -- .claude/skills/_shared/scripts/gate-repairs.ts` — must print nothing.
5. Return both outputs.

Advisory size: 1 file read, under 5 turns.

## 7. Commands

- `akrogon run-check --name u3-emit-boundary -- bun test --timeout=30000 ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `git diff 4e5832fe2c319e2b74081d538f86a92e4f5571b0 -- .claude/skills/_shared/scripts/gate-repairs.ts`

## 8. Done-when, evidence and report

- Test file green (paste the cited `check <label>: <exit> <path>` line); empty diff confirmed; no commit or a mismatch report.

Changed files and reasons: <paths and why — expected none>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
