# Plan: spec-mutation-anchors

Two wording tests in `.claude/skills/test-verify/test/spec-contracts.test.ts` pass falsely when their anchor phrase is gone: `.replace` no-ops, the checker sees valid text, the test reports green. Repair: prove the anchor occurs the intended number of times and that the replacement changed the text, before running the check.

## Decisions

- D1. Add one file-local helper `replaceAnchor(text, anchor, replacement, expectedCount = 1): string` next to `readSpec`, used by both wording tests. It asserts `text.split(anchor).length - 1` equals `expectedCount` with the diagnostic message `anchor "${anchor}"`, performs the literal `.replace(anchor, replacement)`, asserts the result differs from the input, and returns it. Helper over inline (B's inline conceded in rebuttal-B; the design permits it and both call sites use it). Verified: `expect(value, message)` is supported by `bun:test` and prints the message on failure.
- D2. Both call sites pass default `expectedCount` (each anchor occurs exactly once today). No support for duplicate-anchor prose is in scope; a duplicated anchor correctly turns the test red.
- D3. Keep both replacement strings unchanged: `both sections 3 and 4 carry` → `each of sections 3 and 4 carries` (test :40-46), `must hard-fail` → `must halt with failure` (test :103-105). Keep both existing checker assertions (`toEqual([])`) untouched.
- D4. Single-file change. No edits to spec markdown, `verify-spec-contracts.ts`, registrations, or docs. No new exports or modules.
- D5. Proof is the locked 4a four-part script on scratch copies: the real spec files are never edited for a counterexample. Scratch test copies redirect only the `readSpec` path line to an absolute scratch dir; cwd stays at the worktree so corpus, emitter and hook reads stay real.
- D6. Both anchors stay protected after this leaf: the repaired tests still read them, so protection cannot be released (design: an anchor stays protected until no test reads it).

## Read first

- `brief.md`, `design.md` (leaf folder)
- `.claude/skills/test-verify/test/spec-contracts.test.ts` — the owned file
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — checker surface; confirms neither anchor is a checked reference
- `.claude/skills/test-verify/subroutines/verify/report-coverage.md` (:44 anchor), `invariant-adherence.md` (:43 anchor)
- `learnings/LESSONS.md` — `bun test` needs `./` path prefix (2026-09-13)

## Interfaces

None new. `replaceAnchor` is file-local, unexported.

## Checklist

### Wave 1 — one unit

- W1: `spec-contracts.test.ts` — add `replaceAnchor` helper; rewrite the two wording test bodies to call it.
  - Owns: `.claude/skills/test-verify/test/spec-contracts.test.ts` (lines near :40-46 and :103-105, plus helper beside `readSpec` at top)
  - Shared test resource: none (scratch copies only; no live fixture, account or site)
  - Depends on: nothing — sole unit

Docs: no agent or human doc is affected.

## Verification

Done-criteria mapped to proof, failure caught, size, rerun trigger:

- Criterion 1 (missing anchor reported on reworded spec): scratch proof below, parts 1-2. Catches the vacuous `.replace` false-pass. Seconds. Rerun whenever the test file, helper, or either spec changes.
- Criterion 2 (wording checks pass on today's spec): `bun test ./.claude/skills/test-verify/test/` fully green. Catches over-strict anchoring against real text. Seconds. Same rerun trigger.
- Configured checks (per `checks.test`): `bun run hooks:parity && bun run contracts:verify`. Catches contract drift outside the file. Seconds to minutes. Rerun on any change.

### Four-part proof (record each command + output in the implementation report; all scratch under a temp dir removed afterward)

Baseline: save the pre-edit test file (`git show HEAD:.claude/skills/test-verify/test/spec-contracts.test.ts > $SCRATCH/old.test.ts`) and the two spec files into `$SCRATCH/specs/`.

1. Old test passes falsely on counterexample: copy `old.test.ts` to `$SCRATCH/old-wording.test.ts`, rewrite its `readSpec` path line to `$SCRATCH/specs/`, reword each anchor in the scratch specs (`must hard-fail` → `must stop with failure`; `both sections 3 and 4 carry` → `sections 3 and 4 each carry`), run `bun test $SCRATCH/old-wording.test.ts -t '<each wording test name>'` from the worktree. Require exit 0 (the false pass). Verify setup first by asserting each scratch spec actually lost its anchor.
2. New test rejects counterexample: same procedure with the candidate test file copied and retargeted. Require nonzero exit and a diagnostic naming the anchor. Add a second scratch case with the anchor duplicated — the count assertion must reject it too.
3. New test passes on today's text: `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` green (17 tests).
4. Counts do not shrink: old file has 17 `test(` and 19 `expect(` calls; candidate must have ≥17 `test(` and ≥19 `expect(` (expected: 21 source `expect(`, 23 executed assertions since both tests invoke the helper).

## Open limitations

The repaired tests still depend on the two prose anchors; a later rewrite that removes an anchor turns its test red until that test stops reading the anchor. That visibility is the point of this leaf.
