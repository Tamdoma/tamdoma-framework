# Sub-brief 1: wording-test anchor guards (unit W1)

## 1. Goal

Make the two wording-mutation tests in `.claude/skills/test-verify/test/spec-contracts.test.ts` fail loudly when their anchor phrase is absent or duplicated, per plan decisions D1–D4 of leaf `spec-mutation-anchors`. Today each test does `.replace(anchor, replacement)` then asserts the checker returns `[]`; when the anchor is gone the replace no-ops and the test passes falsely.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/test-verify/test/` from the worktree root is fully green: 17 tests pass.
2. The file contains a file-local helper `replaceAnchor` used by both wording tests; it asserts the literal anchor occurs `expectedCount` times and asserts the replaced text differs from the input, before the checker call.
3. Source `test(` count stays 17; source `expect(` count is 21 (was 19; helper adds 2). Executed assertions on a green run: 23.
4. Both original replacement strings and both checker assertions (`toEqual([])`) are unchanged.

## 3. Read-first list

- `.claude/skills/test-verify/test/spec-contracts.test.ts` — the file you edit (only file owned).
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — context only; neither anchor is a checked reference.
- Pattern to copy: none; the helper is new. Match the file's existing `const` arrow-function style and typed parameters.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Add this top-level const beside `readSpec` (before the `describe` blocks), unexported:

```ts
const replaceAnchor = (text: string, anchor: string, replacement: string, expectedCount = 1): string => {
  const occurrences = text.split(anchor).length - 1;
  expect(occurrences, `anchor "${anchor}"`).toBe(expectedCount);
  const changed = text.replace(anchor, replacement);
  expect(changed).not.toBe(text);
  return changed;
};
```

`expect(value, message)` is verified supported by `bun:test` v1.4.2 — the message prints as the failure diagnostic.

Then edit the two call sites:

- Test `'an equivalent wording change passes the check'` (near :40-46): its `const reworded = ...` line becomes
  `const reworded = replaceAnchor(readSpec('report-coverage'), 'both sections 3 and 4 carry', 'each of sections 3 and 4 carries');`
- Test `'equivalent unsupported-recipe failure wording preserves the contract'` (near :103-105): its `const reworded: string = ...` line becomes
  `const reworded = replaceAnchor(readSpec('invariant-adherence'), 'must hard-fail', 'must halt with failure');`

No new imports; `expect` is already imported. Owned paths: only `spec-contracts.test.ts`. Shared test resource: none. Depends on: nothing (sole unit).

## 5. Do-not, reasons and exceptions

- Do not edit spec markdown under `subroutines/verify/` or `verify-spec-contracts.ts` — not owned; the repair lives in the test only. Exception: none.
- Do not change replacement strings or the `toEqual([])` assertions — they are the contract being proven. Exception: none.
- Do not export the helper or add a new module — design allows a file-local helper only. Exception: none.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from A.

Restated: spec and checker files are read-only, replacement strings and checker assertions are fixed, the helper stays file-local, and any scope conflict comes back to A as a mismatch.

## 6. Ordered steps

1. Read the test file; confirm the two call sites and the `readSpec` const.
2. Add the helper; rewrite the two call-site lines. (criteria 1, 2, 4)
3. Run `bun test ./.claude/skills/test-verify/test/` — must be green. (criterion 1)
4. `grep -c 'test('` = 17, `grep -c 'expect('` = 21 on the file. (criterion 3)
5. Commit on the worktree's detached HEAD. Commit message: `test(spec-contracts): pin wording anchors before mutation` with final trailer block:
   `Test-Change: .claude/skills/test-verify/test/spec-contracts.test.ts leaf spec-mutation-anchors design 4a: anchor-count + changed-text assertions added so a missing or duplicated anchor fails instead of passing falsely; no existing expectation changed`

Advisory size: 1 file, under 8 turns.

## 7. Commands

`cd <worktree> && AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify` — run once after the test run; this is the resolved test_changed surface.

## 8. Done-when, evidence and report

Both criteria green with pasted command output, plus commit ID. This is a test-effectiveness repair: A runs the four-part counterexample proof separately; your evidence is the green run plus counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
