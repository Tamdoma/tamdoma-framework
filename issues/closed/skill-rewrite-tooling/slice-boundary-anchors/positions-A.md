# Position A: slice-boundary-anchors

## Recommendation

Extract the frontmatter slice in the "keeps no workspace-artifact-root path class" test (`orchestrator-wrapper.test.ts:194-205`) into one pure helper in the same file. The helper takes the skill text, asserts both anchors exist in order, and returns the bounded entry. The live test calls it on the real file and keeps its `path_class` assertion; a new test feeds it mutated string copies to prove missing and reordered anchors fail loudly. This is the design's stated approach and the minimum that makes both done-criteria verifiable.

## Concrete changes

All edits are in `.claude/hooks/tests/orchestrator-wrapper.test.ts` (owned surface, lines ~194-205 plus one new helper and one new test).

**C1. Helper.** Add a module-level function:

```ts
function outputPathEntry(source: string, label: string): string {
  const frontmatterEnd = source.indexOf('\n---', 4);
  const frontmatter = source.slice(0, frontmatterEnd < 0 ? undefined : frontmatterEnd);
  const start = frontmatter.indexOf('- key: output_path');
  const end = frontmatter.indexOf('- key: business_name');
  if (start < 0) throw new Error(`${label}: missing anchor '- key: output_path'`);
  if (end < 0) throw new Error(`${label}: missing anchor '- key: business_name'`);
  if (end <= start) throw new Error(`${label}: '- key: business_name' must follow '- key: output_path'`);
  return frontmatter.slice(start, end);
}
```

Two details:

- The existing `producer.indexOf('\n---', 4)` end-of-frontmatter search also returns -1 when the closing fence is missing, making `slice(0, -1)` chop the last char and still search the rest. Bounding it explicitly (slice to `undefined` instead of -1) removes that second silent drift for the same price. This is in scope: it is part of the slice logic being repaired, not an adjacent refactor.
- `label` identifies which input failed, so the counterexample failure message points at the mutation, not the skill file.

**C2. Live test.** The existing test becomes: `const outputPathEntry = outputPathEntrySlice(readRepoFile(SATELLITE_PRODUCER_SKILL), 'SKILL.md')` (name TBD at synthesis; one helper, three callers), assert the slice `startsWith('- key: output_path')`, keep the existing `!includes('path_class')` expect. Asserting the start makes a wrong-but-nonempty slice fail instead of only passing the `path_class` check.

**C3. Counterexample test.** New test building strings from the live text or a minimal frontmatter fixture:

- `withPathClass`: inject `path_class: workspace` inside the output_path entry on a copy -> helper returns a slice that now contains `path_class` -> the guard assertion fails. This part runs the real check against the mutation and expects rejection, proving the guard catches the thing it guards.
- `movedAnchor`: swap the two key lines so `business_name` precedes `output_path` -> `captureThrownMessage` (already in file, line 80) returns the order error -> expect it equals the named order message.
- `droppedAnchor`: remove the `- key: business_name` line -> thrown message names the missing anchor.
- `today`: call on `readRepoFile(SATELLITE_PRODUCER_SKILL)` -> slice starts with `- key: output_path` and excludes `path_class` (shared with C2 or asserted here once; counts must not shrink).

Use `captureThrownMessage`, matching the file's existing pattern at line 169, rather than bun's `toThrow`, so assertion style stays uniform.

## Risks

**R1. Count check.** The four-part proof requires test and assertion counts in the file not to shrink. The rewrite must keep the original `path_class` expect and adds assertions, so counts go up, never down. Recorded in the implementation report per design.

**R2. Sibling leaves editing the same file.** Checked: `spec-mutation-anchors` touches `test-verify` spec-contracts, `size-fixture-boundary` touches `slot-render-fit`/`batch-size-fit`, the others name no `orchestrator-wrapper.test.ts` edits. No ownership collision.

**R3. Over-asserting order.** Requiring `end > start` means a future legitimate frontmatter reorder (business_name moved before output_path without the rewrite's involvement) fails this test until the anchors are updated. That is the intent: the anchor stays protected until no test reads it, per protected-text 4a. A false failure is the guard doing its job.

**R4. Helper name/counterexample fixture details.** Minimal frontmatter string vs. mutating the live text: mutating the live text keeps the counterexample coupled to real structure (preferred, matches "counterexample on a copy of the text" in criterion 1).

## Simpler alternative

Inline `indexOf` assertions inside the one test instead of a helper: `expect(frontmatter.indexOf('- key: output_path') >= 0).toBe(true)` plus `expect(start < end).toBe(true)`. Rejected: the counterexample then cannot exercise the same slice code path as the live assertion, because the expects live inside the test rather than in the sliced logic. You would be asserting anchor presence, not proving the check fails on the counterexample — which is what criterion 1 names. The helper is the design's call for exactly this reason.

## Acceptance evidence

- `bun run hooks:selftest` (runs `.claude/hooks/tests/*.test.ts` including this file) green at base and after.
- Part 1: revert helper to old inline slice on the `withPathClass`+`movedAnchor` counterexample -> old shape passes falsely (empty or wrong slice, `!includes('path_class')` true). Proves the vacuous pass existed.
- Part 2: new code on the same counterexamples -> the moved/dropped-anchor cases throw named messages; the injected `path_class` case trips the guard expect.
- Part 3: new code on today's SKILL.md (anchors at lines 60, 63) -> passes.
- Part 4: `grep -c 'test('` and `expect(` counts in the file before vs. after; after >= before.
