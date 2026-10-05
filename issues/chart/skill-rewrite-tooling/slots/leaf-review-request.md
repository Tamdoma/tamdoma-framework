# Leaf review: skill-rewrite-tooling drafts, plus round 8 final-shape check

Main `852bf22ef`. Read `issues/chart/skill-rewrite-tooling/CHART.md`, its two forks, and the drafts in `issues/chart/skill-rewrite-tooling/slots/drafts/<leaf>/` (brief.md, design.md, readiness.yaml, state.yaml). Eight leaves, one issue `skill-rewrite-tooling`, repo `framework`, debate no.

Write disagreements only to `issues/chart/skill-rewrite-tooling/slots/leaf-review-<your slot>.md`. Plain short sentences, file:line evidence, under 80 lines. Write "No disagreement" for a part with none. Do not edit the drafts.

## Task 1: review each draft as its implementer
For each leaf:
1. Can every done-criterion be met inside the owned files and the named prerequisites? Is anything left to guess?
2. Is any criterion a test file, assertion or test count, a `merge_checks` command, or a repo-health claim? (Blocking checks here are `hooks:parity`, `contracts:verify`, `hooks:selftest`. `framework:verify` is a merge check.)
3. Is a binding decision missing, wrongly copied, or wrongly excluded?
4. Is a `blocked-by` missing or not real? Does the dependent's brief name the output it consumes?
5. Are the code facts right (lines, function names, current behavior)?

Points I want checked:
- A1 `model-run-harness` reuses the trusted consumer path `.temp/proof-34b/consumer` from context-acceptance with a shared lock, to avoid a new trust dialog (a human step). Is that sound?
- A2 `rewrite-proof-harness` reuses head's `node_modules` in the base worktree, justified by the path filter. Is that sound?
- A3 `emitter-crosscheck` also makes a missing emitter file fail (`verify-spec-contracts.ts:179` `readOr`). In scope of 4a, or widening?
- A4 `spec-mutation-anchors` excludes `shared-promotion.test.ts:189-194` (no false pass shown). Agree?
- A5 New tests placed under `.claude/hooks/tests/` so `hooks:selftest` runs them. The test-verify tests stay in their own folder (not a blocking check). Is that a gap for the rewrite leaves?
- A6 Is any leaf missing from the tooling set (leaf-merged G2 minus the IA checker and the components verifier, which stay in skill-model-rewrite)?

## Task 2: round 8 final-shape check (skill-model-rewrite)
Read `issues/chart/skill-model-rewrite/forks/leaf-shape.md`, section "Answer (round 8)". Check the final shape once as the implementer. Can each answer be built as written (route files frozen with two size numbers, units up to about 200K with workers beside parents, prep leaf plus rewrite leaf, the 90% auditor calibration gate)? Name anything an implementer would guess, and any conflict with an earlier lock.
