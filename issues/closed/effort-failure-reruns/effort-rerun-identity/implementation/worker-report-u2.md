# Worker report W2-U1: at-least-one admission in verification-gate-failure

Commit: 0a6e4bdf65f5634f2d3b434de4f70656b7b25beb (detached HEAD, owned path only)

## Changed files and reasons

- .claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts — effort-failure arm now admits when any open pinned mismatch matches the shared predicate effortFailureRerunMatch imported from ../../hook-state; private isEffortFailureRerun deleted; unused imports (EffortFailure, normalizeRepoRelative) dropped; header comment's effort-failure paragraph now describes at-least-one admission. Block message and failures metadata unchanged (built from all entries).

## Tests run

- bun install --frozen-lockfile --backend=copyfile — 619 packages, clean.
- akrogon run-check --name u2-rule -- bun run hooks:typecheck →
  check u2-rule: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u2-rule-1792574484172-3506513.log
- akrogon run-check --name u2-rule -- bun test ./.claude/hooks/tests/effort-failures.test.ts →
  check u2-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u2-rule-1792574486870-3507766.log
  36 pass / 1 fail. All verification-gate-failure admission tests pass, including the three previously red rerun-identity cases (either-of-two same-skill, different-skill co-failure, no-handoff-path no-match).

## Known limitations

The single failure is 'completeDispatch effort evidence > verified re-run clears only the same-handoff failure under a respelled path'. It exercises skill-completion.ts, whose private effortFailureRerunMatch does not normalize handoff paths — sibling-unit scope (brief section 5: do not edit skill-completion.ts). The sibling lane's own run of this file (check-u3-effort-tests-1792574492142-3508119.log) shows the same test passing once its switch to the shared predicate is in place; conversely that lane fails the three admission tests this unit just turned green. The file goes green when both units are merged.

## Unverified criteria

- Criterion 4 (bun test effort-failures exits 0): cannot hold at this HEAD in isolation — the remaining failure requires the sibling-owned skill-completion.ts change, which is excluded from this unit's scope. All criteria within the owned path (1–3) verified; diff inspected, typecheck clean, admission tests green.
