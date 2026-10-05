# Design: emitter-crosscheck

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 4a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 4a: test-effectiveness repairs use a four-part scripted proof: the old test passes falsely on a named counterexample, the new test rejects it, the new test passes on valid text, test and assertion counts do not shrink. Covers the vacuous mutation and slice tests, the dead cross-check at `verify-spec-contracts.ts:142`, and the two size tests (`slot-render-fit`, `batch-size-fit`), which move to a fixed-size fixture before write-batch is rewritten. An anchor stays protected until no test reads it.

### K3 final-shape check, order (forks/protected-text.md, both peers agree)
- Each vacuous-test repair lands before the skill its anchor is in (B,C).

Excluded: the wording-test anchors are leaf `spec-mutation-anchors`.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is a test-effectiveness repair under 4a, plus a bug fix in the checker. Criterion 1 is both the four-part counterexample and the fail-first test.
- Counterexamples use emitter text passed to the exported check, never an edit to the real emitter.
- Proof, recorded in the implementation report with the command for each part (B,C): the four-part proof for criterion 1, plus test and assertion counts in `spec-contracts.test.ts` not going down.
- Criterion 3 goes beyond the 4a row: a rewrite cannot delete the emitter. It is kept because it is the same defect (a check that cannot fire) in the same function. (C)
- Tests stay in `.claude/skills/test-verify/test/spec-contracts.test.ts`, run by `bun test ./.claude/skills/test-verify/test/` and by the test-verify register in the rewrite proof harness.
- No model call, no outside call, no secrets.

## Leaf architecture

Owned: `checkMetaContentCoverageSpec` and the `readOr(emitterPath)` call in `.claude/skills/test-verify/scripts/verify-spec-contracts.ts`, and its tests in `spec-contracts.test.ts`.

Code pattern: match `META_[A-Z0-9_]+` where it starts a string the emitter pushes (backtick or quote, followed by `:` or the closing quote). The implementer states the final pattern and the test pins the two real codes.

`emitterSource` stays a parameter so tests can pass text. The `runAll` path reads the real file and fails when it is absent.

Not owned: `verify-h1-meta-content.js`, the spec markdown.
