# Design: audit-route-steps

## Binding decisions, verbatim

From `issues/chart/review-prep-contract/forks/audit-steps.md`, A's pick under autopilot, 2026-10-22: 1a, delete Steps 1 and 3, `scripts/preflight.ts`, `scripts/post-audit.ts`, `postAudit`, the `validation/preflight` and `validation/post-audit` subroutines and their catalog rows, because every mode already runs both in-process. Plus `readConfig` refuses an absent `network_config_path` with `MISSING_INPUTS network_config_path`, and `failureConfig` reads config only when that field is present. The fix removes the duplicated steps instead of guarding them, so no route can reach a log-overwriting script.

- Rejected 1b, keep the steps and gate them by mode: a mode gate keeps a second entry point whose only new behavior is the overwrite.
- `resolveRepoPathField` in `.claude/skills/_shared/libraries/repo-paths/index.ts` has 122 callers, and changing its falsy handling is outside this chart.

From `issues/chart/review-prep-contract/forks/split.md`, A's pick under autopilot, 2026-10-22: two standalone issues, one leaf each. This leaf owns #363. `review-prep-log` owns #359 and is excluded here.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- Criterion 2 is a bug fix with a red-first reproduction in the skill's own fixtures (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`).
- Criterion 3 keeps behavior the removal could break. Existing fixtures that already prove it are named in the report, and a new case is added only where none exists.
- The fixture at the `POST_AUDIT_VALIDATION_FAILED` case calls the removed `postAudit` after corrupting output. It tests the removed entry point. Delete it with that reason only after naming the test that still proves the schema refusal, or replace it with one that reaches `validatePostAudit` through a real run.
- No machinery is built.

## Leaf architecture

Owned surfaces:

- `.claude/skills/test-audit-satellite-network/SKILL.md`: Process Steps 1 and 3 and the catalog rows `validation/preflight` and `validation/post-audit`.
- `.claude/skills/test-audit-satellite-network/scripts/preflight.ts` and `scripts/post-audit.ts`: deleted.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md` and `subroutines/validation/post-audit.md`: deleted.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `postAudit` and its `runCli` branch removed, `failureConfig`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts`: `readConfig`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: criteria 2 and 3.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: remove the two `LEAF_DECLARED_INPUTS` rows for `test-audit-satellite-network`'s `validation/post-audit` and `validation/preflight`. The test loads every listed subroutine and fails on a deleted file. (A,B)

Exclusions:

- `resolvePreflight`, `preflight` as an internal function and `validatePostAudit` stay. Runners keep calling them.
- `prepare-rendered-review.ts`, `rendered-review-prep.md` and the log-facts contract belong to `review-prep-log`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` is unchanged.

States the change alters, with their consumers:

- The skill's Process and catalog. Consumers: `.claude/skills/_shared/scripts/inject-context.ts`, which renders SKILL.md pages, the repo's skill scans in `checks` (`skills:scan`, `sections:scan`), and `LEAF_DECLARED_INPUTS` in `.claude/hooks/tests/validate-handoff-schema.test.ts`, which this leaf edits. (A,B) Open for the plan: confirm no other scan or catalog index lists the removed subroutines.
- `readConfig`'s refusal. Consumers: `resolvePreflight`, `runPerSiteStrict`, `runNamedCheck` (the `check-*.ts` scripts) and `runNetworkComparisonStrict`. Each now gets `MISSING_INPUTS` where it got EISDIR.
- `failureConfig`. Consumers: `failPerSite`, and Open for the plan: whether `failNetworkComparison` reads config the same way and needs the same change.
- Open for the plan: `preflight` is exported. Keep it unexported if no caller remains outside `audit-core.ts`.
- Open for the plan: docs outside the skill folder (`docs/`, runbooks) that tell a worker to run `preflight.ts` or `post-audit.ts` for this skill.
