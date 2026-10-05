# Design: size-fixture-boundary

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 4a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 4a: test-effectiveness repairs use a four-part scripted proof: the old test passes falsely on a named counterexample, the new test rejects it, the new test passes on valid text, test and assertion counts do not shrink. Covers the vacuous mutation and slice tests, the dead cross-check at `verify-spec-contracts.ts:142`, and the two size tests (`slot-render-fit`, `batch-size-fit`), which move to a fixed-size fixture before write-batch is rewritten. An anchor stays protected until no test reads it.

### K3 final-shape check, size tests (forks/protected-text.md, both peers agree)
- Size tests (4a): the four-part proof does not fit, because they fail falsely instead of passing falsely. Their rule: the old test fails on valid shorter text, the new fixed-size test passes on current code and fails on a named break of the limit or split logic, counts including fixture cases do not shrink, and the real fit stays tested by `hooks/tests/context-paging-walk.test.ts:162-178` (B,C).
- Order: the size fixture lands before the first rewrite of write-batch, write-content, `_shared/libraries/humanizer-contract/INDEX.md` or `_principles/principles-write.md` (B,C).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is a size-test repair under the K3 size-test rule above, not the four-part false-pass proof. The two named breaks in criterion 2 are run once on a scratch edit and recorded in the implementation report, then reverted.
- Tests go under `.claude/hooks/tests/` so the blocking `hooks:selftest` check runs them. A later rewrite leaf cannot change tests, so the guard must be in a check every merge runs.
- No vanity tests. Each negative case proves a done-criterion or names the rewrite mistake it catches.
- No model call, no outside call, no auth, no secrets. Chain and live-run rules do not apply.
- Group-size rule: the fixture states the size it needs to cross the slot limit and to make a batch span 2 pages, counting what renders, and the test checks that size at real page limits.
- Proof, recorded in the implementation report (B,C): test counts including fixture cases do not go down, and the real write-batch fit stays covered by `.claude/hooks/tests/context-paging-walk.test.ts`, unchanged. Correction to the copied line range: the batch fit case is at `:293` ("fixture batch cases"), not `:162-178` (B).

## Leaf architecture

Owned: the two tests named in What, and a new fixture skill tree under `.claude/hooks/tests/fixtures/` (for example `size-fit-worker/` with a parent and worker pair shaped like write-batch, with padding text of fixed length).

Runtime root (A, resolving B F12 and C R21): `buildContext` takes its root from its own file location (`_shared/scripts/context-build.ts:15-16,130`), so a fixture skill outside `.claude/skills/` is never found, and a fixture inside it would change the real skill count. The tests copy the framework `.claude/` tree into a temp root, add the fixture skill under the copy's `.claude/skills/`, and import (`await import(<copy path>)`) or spawn the real modules and CLIs from the copy, so their module-relative root is the temp root. No production code changes. This was chosen over a root argument because the context build's fixed root stays untouched.

The fixture uses the same context build, slot render, paging, fit and repair code as write-batch, only with fixture skill text. Padding is plain text so no reader treats it as a contract.

Not owned: write-batch and every real skill, `context-paging-walk.test.ts`, paging code.
