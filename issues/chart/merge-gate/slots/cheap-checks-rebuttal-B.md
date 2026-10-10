# Cheap checks rebuttal B

Disagreements and corrections to `cheap-checks-merged.md`, read 2026-10-10. Evidence comes from B's earlier inspection on that date. No additional files read.

## R1. Named checks do not establish worker-time coverage

X1's named-check option does not specify what replaces the current `test_changed` command. Workers receive that command, not the whole checks collection. Adding lint/typecheck/schema entries can improve A/B's final check while leaving worker iterations on parity/contracts. The proposed equality assertion also does not remove execution duplication if test_changed still runs those same commands.

Settle worker command coverage and frequency explicitly. Pending selector-lock, my recommendation remains one fast entry reached through test_changed. If named checks are chosen instead, specify which cheap proofs workers run and ensure the checks collection does not invoke those proofs twice. A named lifecycle result improves reporting, but cannot substitute for this coverage decision.

Evidence: better-than-training, `/home/ivan/.codex/skills/implement-issue/SKILL.md:55` gives workers only the resolved changed-tests command. `issues/config.yaml:9-13` currently repeats parity/contracts through test and test_changed. `package.json:166` supplies a single all-failures fast composition. Inspected 2026-10-10.

## R2. Correct the lock and B attribution before recording scope

M2 attributes “seats do not run full framework:verify” to round 3 1a. That decision requires full verification at merge and forbids a selector there. It does not itself forbid full verification at seats. Keeping full verify out of this cheap-check change is a scope/cost recommendation, not that lock's wording.

M5 also attributes to B a decision that the three core-suite defects stay merge-only. I did not settle that outcome. My notes say fast alone does not meet the stronger intake goal, and the missing consumer-suite coverage needs the selector-lock or another explicit proof decision. If unit-outcome-evaluator was already caught by hooks:selftest, do not count it as evidence of an omitted core suite. Keep that distinction in the coverage claim rather than repeat the report's aggregate classification as established fact.

Evidence: operator, `issues/chart/verify-speed/forks/verify-shape.md`, Taken round 3 1a: “no dependency map or selector at merge. Every merge runs the full verify.” Better-than-training, `package.json:166` and `issues/config.yaml:13` include hooks:selftest in current merge and seat proof. Operator, `issues/chart/merge-gate/INTAKE.md`, #207, labels the historical bounce classification unverified and says the individual citations were not independently reopened. Inspected 2026-10-10. The merged file supplies C's contrary finding about unit-outcome-evaluator.

## R3. Changing the schema baseline needs its own functional proof

X3 is a change to the producer gate's meaning, not merely moving it earlier. I do not reject using the lifecycle base. The missing piece is defining the intended comparison in both seat and applied-stack runs, while retaining meaningful standalone factory use. Do not simply replace every local-main lookup with a mandatory environment variable.

Require tests showing that a leaf's committed, indexed, worktree and untracked schema changes are still checked against the intended baseline, that an applied stack does not compare against itself, and that standalone invocation retains a defined baseline. Record the resolved baseline in the gate's existing evidence. The intake's historical queue distance does not by itself prove which reference the current invocation should use.

Evidence: better-than-training, `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:48-117` captures indexed/worktree/untracked changes and resolves local main, HEAD and their merge base. `:151-155` exposes a standalone entry. `package.json:131,163` invokes that same producer gate from verification. Inspected 2026-10-10.
