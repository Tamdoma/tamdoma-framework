# Merged: signposts-research

Skipped batch (one consultant return, no relabelling): seat B, address t66w, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T07-41-57-777Z_cfa9ea20-143a-49ab-9c34-501b9fb48488.jsonl, collected 2026-12-13T07:45Z. Points tagged B; A's own research tagged A.

## Points

- #1062 cause (A, B): no lint rule the error-level `lint` script shows catches a parenthesized comma-expression statement. Biome 2.5.13 `suspicious/noUnusedExpressions` (opt-in, default warn) flags the orphan and not an intact `test.each` (A probe in scratch, B probe). Repo scan with only that rule: zero hits (A over `.claude integrations shared`, 1968 files; B over 751 test files).
- #1062 alternative (B): recommended `complexity/noCommaOperator` already warns but is hidden by `--diagnostic-level=error`; raising it flags one deliberate sequence at `.claude/hooks/tests/validate-video-intake.test.ts:178`. Not carried by A: it needs an edit or suppression in an unrelated test, a cost the unused-expression rule does not carry.
- #1062 scope (B): the damaged files were skill and integration tests outside the type-check roots; hooks type-check already catches the hook-test case. Biome's `files.includes` covers `.claude/hooks`, `.claude/skills`, `integrations`, `shared` (A, `biome.json`).
- #1062 limit (B): neither rule proves how many rows a trim meant to remove. Carried as a stated limit.
- #1063 cause (A, B): `run-upgrade.ts:732-738` returns deployment `id`; the fleet path `deployed-commit.ts:28-35` `newestDeployment` + `servingVersionId` reads the one 100% `version_id`.
- #1063 behaviour (B): reuse changes missing-data behaviour: empty deployments or a split deployment would refuse, and the refusal would land after the freeze and export upload (`run-upgrade.ts:1150-1173`, `1366-1402`). No upgrade rollback reader of the field was found; rollback reads Git and the D1 bookmark. `upgrade.test.ts:193,775-779` fixtures omit `versions`.
- #1042 boundary (B): operator-corrected decision (commit 2ac6252547, `D-merge-03p-pr-skill-contracts/planning/plan.md:16-28`): the framework writes no PR copy; ChatGPT does; the framework coordinates approvals, extracts and renders. Draft scripts exist under `.claude/workspaces/seo/data-led-pr-campaign/scripts/`.
- #1042 pitfall (B): renaming the phase skill alone bypasses an existing approval-input check: `validate-handoff-schema.ts:1002-1033` checks four research inputs only for the literal `blepsis`. Unknown permitted tools bypass framework enforcement (`browser-policy.ts:61-65`, `pretool-skill.ts:566-583`). A registered skill that drives the CLI already exists (`write-network-link-plan/SKILL.md:98-104`).
- #1042 history (B): commits bd94fbcb30 and e446025952 removed copy-quality suites and the partial walk, not the production scripts.

## A's current leaning

Order reachable-lessons first; fix at the cause with machinery that already exists; add no permanent test where an existing check already exercises the defect; refuse before side effects, never after them.

## Not carried

- `noCommaOperator` as the #1062 rule (B): extra edit in an unrelated test; the unused-expression rule catches the same failure with zero existing hits.
- B's Q5 handoff threshold: already fixed by the skill (a chart whose forks are all taken hands off without waiting for others).
