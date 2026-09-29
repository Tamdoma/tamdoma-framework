# Brief: inline-effort-unpin

## What
Skills without `context: fork` carry no `effort` pin. Remove `effort` from the 8 `lane: script` skills (admin-factory-update, admin-project-status, admin-apply-framework-update, admin-schema-sync, admin-project-init, admin-select-blueprint, admin-select-extensions, dev-build-redirects), update the N1-A effort oracle in `.claude/workflow/scripts/contracts-verify.ts` to match, and make contracts-verify reject any SKILL.md that has `effort` without `context: fork`.

## Why
Claude Code applies a skill's `effort` only when the skill runs as a forked subagent. Inline skills run at the session effort, so the effort guard records a mismatch for every inline pinned run, and that failure blocks all later Skill spawns (#104). A pin the host never honors should not exist.

## Credentials
None.

## Done-criteria
1. None of the 8 SKILL.md files has an `effort` key. Every skill with `context: fork` keeps its current `effort` value.
2. `bun run contracts:verify` exits 0 on the repo.
3. A contracts-verify test proves a SKILL.md with `effort` and no `context: fork` produces a finding, a forked skill with `effort` produces none, and a forked skill without `effort` still produces `missing-effort`.
4. The oracle tables (`EFFORT_ORACLE`, `OPERATOR_2026_09_23`) no longer list the 4 unpinned skills they name today, and the oracle raises no `missing-effort` for a skill without `context: fork`.
5. `bun run hooks:verify` exits 0.
