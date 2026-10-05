# Design: slice-boundary-anchors

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 4a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 4a: test-effectiveness repairs use a four-part scripted proof: the old test passes falsely on a named counterexample, the new test rejects it, the new test passes on valid text, test and assertion counts do not shrink. Covers the vacuous mutation and slice tests, the dead cross-check at `verify-spec-contracts.ts:142`, and the two size tests (`slot-render-fit`, `batch-size-fit`), which move to a fixed-size fixture before write-batch is rewritten. An anchor stays protected until no test reads it.

### K3 final-shape check, order (forks/protected-text.md, both peers agree)
- Each vacuous-test repair lands before the skill its anchor is in (B,C).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Test-effectiveness repair under 4a, proven by the four-part proof.
- The counterexample runs on a string copy, never on the real skill file. To make that possible the slice logic moves into a small function in the test file that takes the text.
- Proof, recorded in the implementation report with the command for each part (B,C): the old test passes on the counterexample, the new test rejects it, the new test passes on today's text, and test and assertion counts in the file do not go down.
- The test is in `.claude/hooks/tests/`, so `hooks:selftest` runs it.
- No model call, no outside call, no secrets.

## Leaf architecture

Owned: the test near `.claude/hooks/tests/orchestrator-wrapper.test.ts:194-205`.

Not owned: `design-create-design-system/SKILL.md`, other tests in the file.
