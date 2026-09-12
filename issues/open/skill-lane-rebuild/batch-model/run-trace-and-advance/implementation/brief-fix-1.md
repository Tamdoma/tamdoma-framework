# Repair brief 1: workspace log paths + full notification patterns

## 1. Goal

Fix review findings F1 (both reviewers) and N1 on commit `5e0e9e6ad`.

## 2. Acceptance criteria

1. `validateLogRoute` fires on both log shapes: root `.spec/<category>/logs/<skill>/<file>.md` and workspace `.spec/workspaces/<ws>/logs/<category>/<skill>/<file>.md`. Do NOT change `isLogPath` in `validate-log-size.ts` — keep the route validator's own gate so log-size behavior is untouched.
2. Skill-name extraction is shape-aware: workspace → second segment after `logs/` (`logs/<category>/<skill>/`); root → first segment after `logs/` (`logs/<skill>/`). The two patterns are mutually exclusive by construction.
3. `test-log-route.ts` gains cases: workspace log path without Route → `log-route-missing`; workspace log path with valid Route → allowed; workspace path with unknown route → `log-route-unknown` resolving against the named skill.
4. `TASK_NOTIFICATION_LOG_PATTERNS` in `userprompt-controls.ts` covers all five `posttool-agent.ts` LOG_PATH_PATTERNS shapes (`Log:`, `Log written to:`, `Execution log:`, `Change log:`, generic dated `logs/<dir>/<file>.md`). Do not import from `posttool-agent.ts` — its top-level `main()` would execute. Copy the patterns with a comment naming the source. `test-task-notification.ts` gains one case for a `Log written to:` phrasing.

## 3. Read-first list

- `.claude/hooks/validation/validate-log-route.ts` — current gate + `LOG_SKILL_PATTERN`
- `.claude/hooks/validation/validate-log-size.ts` — `isLogPath` (do not edit)
- `.claude/hooks/validation/validate-orchestrator-work.ts:174` — canonical workspace log regex
- `.claude/hooks/posttool/posttool-agent.ts` — the five LOG_PATH_PATTERNS to copy
- `.claude/hooks/tests/test-log-route.ts`, `test-task-notification.ts` — extend in place
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Edit: `.claude/hooks/validation/validate-log-route.ts` — replace `isLogPath` gate with a local `isSkillLogPath` covering both shapes; replace `extractSkillName` with shape-aware extraction.
- Edit: `.claude/hooks/userprompt/userprompt-controls.ts` — widen `TASK_NOTIFICATION_LOG_PATTERNS` to the five shapes.
- Edit: `.claude/hooks/tests/test-log-route.ts`, `.claude/hooks/tests/test-task-notification.ts` — new cases.

## 5. Do-not

- Do not edit `validate-log-size.ts` — log-size scope is a separate contract decision.
- Do not import `posttool-agent.ts` — top-level `main()` runs on import.
- Do not change the Route-line forms or error names.
- Do not edit `package.json` or `checksums.json` — B owns those.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B. Restated: scope is fixed unless B revises this brief.

## 6. Ordered steps

1. Add the new test cases (red).
2. Fix the validator gate + extraction; widen notification patterns (green).
3. Run both test files and the changed-test command.

Advisory: 4 files, under 15 turns.

## 7. Commands

`bun .claude/hooks/tests/test-log-route.ts && bun .claude/hooks/tests/test-task-notification.ts`
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`

## 8. Done-when, evidence and report

All criteria verified with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
