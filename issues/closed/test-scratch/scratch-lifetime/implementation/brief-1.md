# Unit U1: createScratchRepo removes its root on a post-mkdtemp failure

## 1. Goal

Plan D1, brief criterion 2: `createScratchRepo` in `.claude/hooks/tests/harness/scratch-repo.ts` must remove the root it created when `symlinkSync` or `execFileSync('git', ...)` throws, then rethrow. The committed test `scratch-repo-lifetime.test.ts` is red now and must go green.

## 2. Acceptance criteria

1. `createScratchRepo('x-')` with `git` absent from `PATH` throws and leaves no `x-*` dir under `os.tmpdir()`.
2. On success behavior is unchanged: returned `ScratchRepo` and `cleanup()` identical in shape; all existing callers (batch-lane-*, schema-spine, csp-spine, etc.) still compile and their `afterAll(() => scratch.cleanup())` registrations stay.
3. `bun run hooks:typecheck` clean for this file.
4. The committed test passes: `bun test ./.claude/hooks/tests/scratch-repo-lifetime.test.ts`.

## 3. Read-first list

- `.claude/hooks/tests/harness/scratch-repo.ts` — whole file (~32 lines); `createScratchRepo` at :17-31.
- `.claude/hooks/tests/scratch-repo-lifetime.test.ts` — the committed red proof.
- `learnings` n/a. `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/harness/scratch-repo.ts` only.
- Wrap the two post-`mkdtempSync` statements (`fs.symlinkSync(...)` :20 and `execFileSync('git', ['init','-q'], {cwd: root})` :21) in try/catch; in catch `fs.rmSync(root, { recursive: true, force: true })` then `throw`. Keep the `completed` flag and `Object.freeze` shape unchanged.
- No signature change; no new parameters; no new file.

## 5. Do-not, reasons and exceptions

- Do not touch any caller or test file — the test is locked; a red or wrong planned test is a mismatch returned to A, never edited.
- Do not add options, cleanup registries, or an allocation API — design 2a fixes the known sites only; exception: revised brief from A.
- Do not remove the existing doc comment; it already documents the afterAll contract.

Restated: only the constructor gap is fixed; anything beyond it returns a mismatch to A.

## 6. Ordered steps

1. Read scratch-repo.ts and the test file.
2. Apply the try/catch wrap.
3. Run the targeted test; paste output.
4. Run `bun run hooks:typecheck` (targeted check on the touched surface); paste tail.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/scratch-repo-lifetime.test.ts`
- `bun run hooks:typecheck`

If `js-yaml` errors appear, run `bun install --frozen-lockfile --backend=copyfile` first.

## 8. Done-when, evidence and report

Test green on the worker commit; typecheck clean. Commit on this worktree's detached HEAD with message naming the fix; your commit message must end with a `Test-Change:` trailer per path rule since `harness/scratch-repo.ts` is inside `tests/` — format `Test-Change: .claude/hooks/tests/harness/scratch-repo.ts <reason>` citing the brief criterion 2 constructor-leak fix. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
