# Brief 4 (unit U5): drop the mkdtemp/rmSync case from batch-size-fit

Worktree: /home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u5
Leaf plan: selftest-no-copies, decision D6.

## 1. Goal
Delete the test `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` from `.claude/hooks/tests/batch-size-fit.test.ts` (the case spanning roughly lines 218-244, starting at the comment `// Writer route: every copy root is a disjoint mkdtemp...`). Nothing else in the file changes.

## 2. Acceptance criteria
1. The named test block and its preceding comment lines are gone; every other test, helper, and `afterAll` stays byte-identical.
2. `sizeFit`/`copyRootForCase`/`makeSizeFitCopy` imports still used by remaining tests stay imported.

## 3. Read-first
- Worktree `.claude/hooks/tests/batch-size-fit.test.ts` (the block to delete and its neighbors)
- Worktree `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` (what the deleted test exercised)
- ponytail.md of the implement-issue skill.

## 4. Change list
Owns: `.claude/hooks/tests/batch-size-fit.test.ts` only. No dependency on U1; runs in parallel with U2–U4 on disjoint paths.

## 5. Do-not
- Do not reformat, reorder, or touch any other test or helper in the file.
- Do not remove the `sizeFit` lazy-copy machinery — remaining copy cases use it.
- Do not edit any other file.

Restated: deletion of exactly that one test block; everything else returns as mismatch.

## 6. Ordered steps
1. Locate the block (starts at the `// Writer route` comment before the test, ends before `// fit prints one 'batch=...` comment).
2. Delete it. (≈1 file, <4 turns)
3. Run the targeted command.

## 7. Commands
- `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` — report results verbatim (ban case may still be red for other owned files; expected).
- Do NOT run `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` — it takes minutes and its green is A's criterion proof, not yours.

## 8. Done-when / evidence / report
Block deleted, committed in your worktree, commit ID reported. Carry `Test-Change: .claude/hooks/tests/batch-size-fit.test.ts deleted mkdtemp/rmSync mechanics case per leaf plan D6; leaked-root coverage stays in afterAll cleanup` on the commit.

Changed files and reasons: <fill>
Tests run: <fill>
Known limitations: <fill>
Unverified criteria: <fill>
