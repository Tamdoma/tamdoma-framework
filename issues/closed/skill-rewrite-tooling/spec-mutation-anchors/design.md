# Design: spec-mutation-anchors

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 4a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 4a: test-effectiveness repairs use a four-part scripted proof: the old test passes falsely on a named counterexample, the new test rejects it, the new test passes on valid text, test and assertion counts do not shrink. Covers the vacuous mutation and slice tests, the dead cross-check at `verify-spec-contracts.ts:142`, and the two size tests (`slot-render-fit`, `batch-size-fit`), which move to a fixed-size fixture before write-batch is rewritten. An anchor stays protected until no test reads it.

### K3 final-shape check, order (forks/protected-text.md, both peers agree)
- Each vacuous-test repair lands before the skill its anchor is in (B,C).

Excluded: the emitter cross-check is leaf `emitter-crosscheck`. The eleven other mutations in the file expect a failure, so a missing anchor already turns them red (skill-model-rewrite slots/protected-C.md V1). `hooks/tests/shared-promotion.test.ts:189-194` mutates live text without an anchor check, but no false pass was shown (slots/protected-B.md F6), so it is out of this leaf.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is a test-effectiveness repair under 4a, so the proof is the four-part proof, not a fail-first bug test.
- The counterexample is run on a temporary copy of the spec text, never by editing the real spec.
- Proof, recorded in the implementation report with the command for each part (B,C): the old test passes on the counterexample, the new test rejects it, the new test passes on today's text, and test and assertion counts in the file do not go down.
- The test stays where it is. It is run by `bun test ./.claude/skills/test-verify/test/`. The rewrite proof harness runs it through the test-verify register.
- No model call, no outside call, no secrets.

## Leaf architecture

Owned: `.claude/skills/test-verify/test/spec-contracts.test.ts` lines near :40-46 and :103-105. A small shared helper in that file (for example `replaceAnchor(text, anchor, replacement, expectedCount)`) is allowed if both tests use it.

Not owned: the spec markdown under `.claude/skills/test-verify/subroutines/verify/`, `verify-spec-contracts.ts`.
