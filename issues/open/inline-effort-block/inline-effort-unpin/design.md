# Design: inline-effort-unpin

## Binding decisions, verbatim
### inline-effort-block / fix-mechanism
2026-09-29 operator, Q1: "Oh now I understand what you want. No, so in that case it if it's not isolated it should run whatever the orchestrator effort is. Does that make sense?"
Q1: skills without `context: fork` carry no `effort` pin and run at the orchestrator's session effort. The 8 script-lane skills (admin-factory-update, admin-project-status, admin-apply-framework-update, admin-schema-sync, admin-project-init, admin-select-blueprint, admin-select-extensions, dev-build-redirects) drop `effort`, and the N1-A oracle counts follow. Forked skills keep their pins. Reason: the host applies `effort` only to forked skills, so an inline pin is a promise nobody keeps. Foreclosed: converting script-lane skills to forks, splitting admin-select-blueprint, advisory inline mismatch.
2026-09-29 operator, Q2: "2a"
Q2: contracts-verify rejects an `effort` pin on any skill without `context: fork`, in the existing pin check. Reason: the class cannot return. Foreclosed: relying on review.

### inline-effort-block / inline-effort-cause
2026-09-29 operator: "1a"
Inline pinned skills run at session effort on real hosts, so the fix goes into how pinned skills run, not how evidence is read. Reason: 12 measured runs across hosts 2.1.263 to 2.1.278 plus #104 on 2.1.282. Foreclosed: a fresh 2.1.284 probe before choosing, and an evidence-reading fix.

Excluded: stuck-failures (owned by effort-failure-heal).

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

Interpretation: auth, backend mutation and secret rules do not apply, since this leaf changes skill frontmatter and a repo verifier. No vanity tests: the new test asserts the rejected and accepted frontmatter cases. Negative and edge cases are mandatory: effort without fork (rejected), fork without effort (still `missing-effort`), fork with effort (accepted), model without effort on an inline skill (accepted). The non-browser end-to-end check is a real `bun run contracts:verify` invocation on the repo. No operator step.

## Leaf architecture
Owned surfaces:
- The 8 SKILL.md frontmatters listed in the brief: delete the `effort` line only. `model` and `lane` stay.
- `.claude/workflow/scripts/contracts-verify.ts`: the frontmatter scan (:300-325) gains the finding `<rel>: effort pinned without context: fork`. The existing `model pinned without effort` check (:323) applies only to skills with `context: fork`, since the 8 inline skills keep `model`. `collectEffortOracleFindings` (:376) reports `missing-effort` only for forked skills. Remove the oracle entries for admin-project-status, admin-factory-update, admin-apply-framework-update and admin-schema-sync from `EFFORT_ORACLE` and `OPERATOR_2026_09_23`.
- The contracts-verify test file that covers these functions, and any doc or table in the repo that states an effort for the 8 skills (find with grep on the skill names plus `effort`).

Exclusions: the effort guard, effort evidence and the effort-failure block rule (owned by effort-failure-heal). No skill changes to `context` or `lane`.
