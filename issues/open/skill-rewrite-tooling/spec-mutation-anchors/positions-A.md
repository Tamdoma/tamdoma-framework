# Position A: spec-mutation-anchors

## Recommendation

Repair both wording tests in `.claude/skills/test-verify/test/spec-contracts.test.ts` with one file-local helper plus a two-line call-site change in each test. The helper pins the anchor's occurrence count in the raw spec text, performs the literal replacement, and asserts the text actually changed. The check call and its verdict assertion stay untouched.

```ts
const replaceAnchor = (text: string, anchor: string, replacement: string, expectedCount = 1): string => {
  const occurrences = text.split(anchor).length - 1;
  expect(occurrences).toBe(expectedCount);
  const changed = text.replace(anchor, replacement);
  expect(changed).not.toBe(text);
  return changed;
};
```

This is the design-sanctioned shape ("a small shared helper ... for example `replaceAnchor(text, anchor, replacement, expectedCount)`") and it satisfies the brief's order: prove the anchor is present, prove the replacement did something, then run the check.

## Concrete changes

1. Add `replaceAnchor` as a top-level `const` next to `readSpec` (before the `describe` blocks).
2. Test at :40-46 (`report-coverage`, "an equivalent wording change passes the check"): replace
   `const reworded = readSpec('report-coverage').replace('both sections 3 and 4 carry', 'each of sections 3 and 4 carries');`
   with
   `const reworded = replaceAnchor(readSpec('report-coverage'), 'both sections 3 and 4 carry', 'each of sections 3 and 4 carries');`
3. Test at :103-105 (`invariant-adherence`, "equivalent unsupported-recipe failure wording preserves the contract"): replace
   `const reworded: string = readSpec('invariant-adherence').replace('must hard-fail', 'must halt with failure');`
   with
   `const reworded = replaceAnchor(readSpec('invariant-adherence'), 'must hard-fail', 'must halt with failure');`

Verified on the live worktree:

- `report-coverage.md:44` contains `both sections 3 and 4 carry` exactly once.
- `invariant-adherence.md:43` contains `must hard-fail` exactly once.
- Neither check the tests call (`checkReportCoverageSpec`, `checkInvariantAdherenceSpec`) reads either phrase, so the reworded text legitimately passes once the anchor is proven present.
- `expectedCount` defaults to 1; both anchors occur once today, so neither call site needs the argument, but it stays available if the rewrite legitimately duplicates an anchor.

Why `split(anchor).length - 1` and `.replace(anchor, ...)`: both are literal-string operations, so no regex-escaping concern exists for these anchors and the count pin cannot disagree with the mutation. `expect` inside the helper produces assertion-style diffs and keeps the "assertion counts do not shrink" arm of the 4a proof honest.

## Risks

- R1: Pinning `expectedCount` is stricter than the brief's minimum. A rewrite that legitimately reuses `must hard-fail` in a second sentence would turn this test red. That is the intended behavior: an anchor under protection should fail loudly when its assumption changes, and the failure message names the phrase and the count.
- R2: The helper lives in the same file as the tests it serves. If a sibling leaf later needs the same guard in a different test file, this stays file-local and is duplicated or extracted then. No premature extraction now.
- R3: None found for check-ordering. `readSpec` still reads the real spec, so on today's text the count pin and the check both pass.

## Simpler alternative

Assert `expect(spec).toContain(anchor)` before the existing `.replace`. This catches the missing-anchor case and nothing else: it lets a duplicated anchor mutate only its first occurrence while a later copy still carries the old wording into the check input, and it cannot show the replacement ran. The helper costs two more lines and covers both gaps. The per-test inline assertions are also nearly identical, so a shared helper removes duplication rather than adding abstraction.

## Acceptance evidence

Four-part scripted proof under protected-text 4a, run on a temporary copy of each spec (never the real file; the test reads the spec via `readSpec`, so the counterexample copy is swapped in for that run):

1. Old test on counterexample: with `must hard-fail` reworded (for example `must stop with failure`) in a spec copy, the old `:103-105` test still reports green. Same for `both sections 3 and 4 carry` reworded at :40-46.
2. New test on counterexample: same copies, new tests fail with the anchor-count assertion naming the phrase.
3. New test on today's spec text: `bun test ./.claude/skills/test-verify/test/` fully green (covers brief done-criterion 2).
4. Counts: `grep -c 'test('` and `grep -c 'expect('` on the test file before and after; neither goes down.
