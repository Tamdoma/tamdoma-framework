# Audit steps

## Question

Q1. How do SKILL.md Process Steps 1 and 3 stop running on routes they do not fit?

### Carries

- Map line (A,B): Steps 1 and 3 apply only to the modes they validate, `readConfig` refuses a missing `network_config_path` with `MISSING_INPUTS`, post-audit never writes `outputs.log_path`.

## Findings

- better-than-training · `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:443-445` and `:495`, read 2026-10-22 · `runPerSiteStrict` runs `resolvePreflight` first and `validatePostAudit` last in its own process (`subroutines/phases/per-site.md:34`). (A)
- better-than-training · `audit-core.ts:836-837` and `:893` · `runNetworkComparisonStrict` runs `preflight` first and `validatePostAudit` last. (A)
- better-than-training · `audit-core.ts:1599-1602` · `postAudit` validates nothing without a mode and then writes `{status: 'post-audit-ok'}` over `outputs.log_path`. This is the #363 overwrite, and the same write over a per-site log was #90. (A,B)
- better-than-training · `audit-io.ts:67-70` with `_shared/libraries/repo-paths/index.ts:117-122` · a missing `network_config_path` resolves to the repo root, `existsSync` passes and `readFileSync` hits EISDIR. `failureConfig` (`audit-core.ts:549-551`) repeats the same `existsSync` test, so a per-site halt on a missing config path crashes inside its failure handler. (A)
- `resolveRepoPathField` has 122 callers. Changing its falsy handling is outside this chart. (A)
- Only `SKILL.md:113`, `:125`, `subroutines/validation/preflight.md:34`, `subroutines/validation/post-audit.md:38` and one fixture (`test/run-fixtures.ts:3467-3474`) reach `preflight.ts`, `post-audit.ts` or `postAudit`. (A)
- Options:
  - 1a: delete Steps 1 and 3, `scripts/preflight.ts`, `scripts/post-audit.ts`, `postAudit`, the `validation/preflight` and `validation/post-audit` subroutines and their catalog rows. Every mode already runs both in-process.
  - 1b: keep the steps and gate them by mode (map line). Keeps two copies of each check and a script that can still overwrite a log.

## Taken

A's autopilot pick, 2026-10-22: 1a, plus `readConfig` refuses an absent `network_config_path` with `MISSING_INPUTS network_config_path`, and `failureConfig` reads config only when that field is present. The fix removes the duplicated steps instead of guarding them, so no route can reach a log-overwriting script.

- Rejected 1b: a mode gate keeps a second entry point whose only new behavior is the overwrite.
- The fixture that corrupts output between `runPerSite` and `postAudit` tests the removed entry point. Whether `validatePostAudit` keeps its own refusal test is open for the plan.
- Consultant B has not seen this reshape. It reaches B in the leaf review exchange.
- Leaf review (`slots/leaf-review-B.md`) B3 (A,B): the leaf also removes the two `LEAF_DECLARED_INPUTS` rows in `.claude/hooks/tests/validate-handoff-schema.test.ts` that load the deleted subroutines.
