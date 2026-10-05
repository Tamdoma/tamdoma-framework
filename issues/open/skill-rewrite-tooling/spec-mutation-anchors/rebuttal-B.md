# Slot B rebuttal: spec-mutation-anchors

Both positions agree on behavior and locked scope. There is no substantive behavioral fork. The helper versus inline assertions is an implementation preference, and the design explicitly permits the helper.

## Resolution

D1. Accept A's file-local helper used by both wording tests. This replaces B's inline preference while preserving the same order: assert exactly one literal anchor occurrence, assert changed text, then execute the original checker assertion. Keep both original replacement strings. Both call sites must continue to expect one occurrence. No requirement to support future duplicate-anchor prose is part of this leaf.

D2. Keep the single-file ownership boundary and both existing checker assertions. The live worktree still contains the original unguarded replacements and is clean. Neither spec nor checker needs modification. Both anchors remain protected because the repaired tests still read them.

D3. Retain the four-part temporary-copy proof and tighten its evidence in synthesis:

- A's proposed `expect(occurrences).toBe(expectedCount)` reports numbers but does not explicitly include the anchor. Add assertion context naming the anchor, so the missing-anchor proof identifies what is absent. A's risk/proof prose already asks for this diagnostic, so this is a correction to its sample, not a new behavior.
- Run actual old and candidate wording tests against independently reworded scratch specs. Require the old test to pass and the candidate to fail at the anchor-count assertion. Validate scratch setup and imports separately so an unrelated failure cannot count as rejection. Include a duplicate-anchor scratch case for the exact-count requirement.
- Preserve both source and executed counts. The baseline is 17 tests and 19 assertions. With A's shared helper, source contains 21 `expect(` calls and a successful file run executes 23 assertions because both tests call the helper. These numbers differ legitimately. Neither count may shrink.

## Verification and limits

Run `bun test ./.claude/skills/test-verify/test/` on today's untouched specs, plus configured `bun run hooks:parity` and `bun run contracts:verify`. Record the exact command and result for every proof part in the implementation report. Temporary proof scripts and copies are removed afterward.

No new exported interface, test registration, agent documentation or human documentation is needed. The limitation remains explicit: a later prose rewrite removes an anchor and turns its wording test red until that test stops depending on the anchor. This repair makes that dependency observable and must land before the affected skill rewrite.
