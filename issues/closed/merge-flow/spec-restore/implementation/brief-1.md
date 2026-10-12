# Sub-brief 1: spec-restore unit U1

## 1. Goal

Make `setTestSpecRoot` in `.claude/hooks/infrastructure/paths.ts` return a restore function, delete `resetTestSpecRoot`, and migrate all 11 callers to the restore in ONE commit. Plan decisions D1-D6.

## 2. Numbered acceptance criteria

1. `setTestSpecRoot(specRoot: string): () => void` — captures `process.env.TAMDOMA_TEST_SPEC_ROOT` before overwrite; returned function re-assigns the captured value or `delete`s the var when absent, then calls `resetWorkspaceCache()`. `resetTestSpecRoot` no longer exists.
2. `grep -rn "resetTestSpecRoot" --include="*.ts" .claude/` returns zero hits.
3. `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` passes 10 tests (3 previously-red assertions now green).
4. `bun run hooks:selftest` passes (3547 tests).
5. `bun run test:satellite-network` passes.
6. Exactly ONE commit contains the `paths.ts` change and all 11 caller edits; its message ends with a `Test-Change:` trailer line for each of the 12 modified test files.

## 3. Read-first list

- `.claude/hooks/infrastructure/paths.ts` (:305-321 — `resetWorkspaceCache`, `setTestSpecRoot`, `resetTestSpecRoot`)
- `.claude/hooks/tests/spec-sandbox-paths.test.ts` (planned tests already committed, currently 3 red)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `setter normalizes and reset removes only the spec override` test's try/finally shape in spec-sandbox-paths.test.ts

## 4. Change list and needed interfaces

`paths.ts` only:

```ts
export function setTestSpecRoot(specRoot: string): () => void {
  const previous = process.env[TEST_SPEC_ROOT_ENV];
  process.env[TEST_SPEC_ROOT_ENV] = path.resolve(specRoot);
  resetWorkspaceCache();
  return () => {
    if (previous === undefined) {
      delete process.env[TEST_SPEC_ROOT_ENV];
    } else {
      process.env[TEST_SPEC_ROOT_ENV] = previous;
    }
    resetWorkspaceCache();
  };
}
```

Delete `resetTestSpecRoot` entirely.

Owned paths (all in the one commit):

- `.claude/hooks/infrastructure/paths.ts`
- `.claude/hooks/tests/paths.test.ts` — local annotation at :31 `(specRoot: string) => void` → `(specRoot: string) => () => void`
- `.claude/hooks/tests/context-paging-walk.test.ts` — module `let restoreSpecRoot: (() => void) | undefined`; both in-loop `setTestSpecRoot(specRoot)` → `restoreSpecRoot ??= setTestSpecRoot(specRoot)`; `afterAll` `resetTestSpecRoot()` → `restoreSpecRoot?.()`; drop import
- `.claude/hooks/tests/deliverable-verification.test.ts` — same `restoreSpecRoot ??=` at both set calls (:239,:254); `afterAll` replaces the `origSpecRoot` conditional with `restoreSpecRoot?.()`; delete module const `origSpecRoot` (:23); drop `resetTestSpecRoot` from import
- `.claude/hooks/tests/frontmatter-fence-closure.test.ts` — `const restoreSpecRoot = setTestSpecRoot(tempRoot)` moved to before `try` (:120); `finally` `resetTestSpecRoot()` → `restoreSpecRoot()`; drop import
- `.claude/hooks/tests/session-lease-held.test.ts` — module `let restoreSpecRoot`; `beforeEach` captures `setTestSpecRoot(specRoot)`; `afterEach` replaces the `PRELOAD_SPEC_ROOT` conditional with `restoreSpecRoot?.()`; delete `PRELOAD_SPEC_ROOT` const (:30); drop import
- `.claude/hooks/tests/slot-render-fit.test.ts` — delete `resetTestSpecRoot` let-binding (:16) and its assignment (:49); `beforeAll` captures `restoreSpecRoot = setTestSpecRoot(specRoot)`; `afterAll` `resetTestSpecRoot()` → `restoreSpecRoot()`
- `.claude/hooks/tests/spec-sandbox-paths.test.ts` — in test `setter normalizes and reset removes only the spec override`, `resetTestSpecRoot()` → the restore returned by `setTestSpecRoot(relativeRoot)` (rename test if wording demands, keep assertions); `finally { setTestSpecRoot(sandboxRoot); }` stays; drop `resetTestSpecRoot` from the import list (:10)
- `.claude/hooks/tests/validation-profile.test.ts` — in `envWithLogDispatch` (:154-176): `const restoreSpecRoot = setTestSpecRoot(specRoot)` before `try`; `finally` → `restoreSpecRoot()`; delete `previousSpecRoot` (:154) and the conditional (:174-175); drop `resetTestSpecRoot` from the require (:155)
- `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts` — module `let restoreSpecRoot`; `beforeAll` captures `setTestSpecRoot(specRoot)`; `afterAll` `resetTestSpecRoot()` → `restoreSpecRoot?.()` (keep `process.chdir(originalCwd)` first); drop import
- `v2-close-order.test.ts` — same as v2-bindings
- `v2-parallel.test.ts` — same (afterAll has no chdir)
- `v2-resume.test.ts` — same, plus delete `let previousSpecRoot` and its assignment; reword the stale comment at :86-88 to note restore hands the preload's root back

## 5. Do-not, reasons and exceptions

- Do NOT write or edit tests beyond the mechanical reset→restore migration above; the planned assertions are already committed. A red planned test is a mismatch, not a fix.
- Do NOT touch `unit-outcome-spine.test.ts`, `step-commit.test.ts`, `batch-scripts.test.ts` — their inline `delete process.env.TAMDOMA_TEST_SPEC_ROOT` is design-excluded (they pin `CLAUDE_PROJECT_DIR` to temp roots).
- Do NOT touch `setTestSpecRoot` callers that never called `resetTestSpecRoot` (preload.ts, content-path-matching, close-attempt-records, declared-output-window, phase-close-obligations, retirement-signals, shared-promotion, slot-dispatch, stop-excluded-worker, subagent-stop-completion, retirement-retry, batch-admission) — file-lifetime overrides, ignoring the return is correct.
- Do NOT add a test-mode branch or second API to paths.ts; the locked design forbids both.
- Do NOT commit anything under `issues/` or the worktree `.pi-command-logs`.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `paths.ts` per section 4.
3. Edit the 12 test files per section 4. Criteria 2.
4. `grep -rn "resetTestSpecRoot" --include="*.ts" .claude/` → zero hits. Criterion 2.
5. `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` → 10 pass. Criterion 3.
6. `bun run hooks:selftest` → all pass. Criterion 4.
7. `bun run test:satellite-network` → all pass. Criterion 5.
8. Commit ALL files in ONE commit, message ending with one `Test-Change:` trailer per modified test file:

```
fix(spec-restore): setTestSpecRoot returns restore; resetTestSpecRoot removed

The deleted API dropped the sandbox var the test preload installed, so a
spawned hook could write .spec into the real checkout. The restore
closure returns the captured previous value or deletes the var when it
was absent, and all 11 former resetTestSpecRoot callers move to it in
this commit per the locked design.

Test-Change: .claude/hooks/tests/context-paging-walk.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/deliverable-verification.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/frontmatter-fence-closure.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/session-lease-held.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/slot-render-fit.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts migrated the setter test from resetTestSpecRoot to the returned restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/validation-profile.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/hooks/tests/paths.test.ts updated local setTestSpecRoot type annotation to () => void return per locked design Q1 1a; no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/v2-resume.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
```

Advisory size: 13 files, under 60 turns.

## 7. Commands

Changed-test command (run with `AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383`):

```
AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383 akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

Plus the targeted runs in steps 5-7.

## 8. Done-when, evidence and report

All 6 acceptance criteria green, one commit on the branch carrying the trailers, clean `git status` (worktree `.pi-command-logs/` ignored or untracked-excluded), and pasted outputs for steps 4-7 plus the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
