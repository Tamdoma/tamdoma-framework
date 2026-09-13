# Report: fix-1 — workspace log paths + full notification patterns

## Changed files and reasons

- `.claude/hooks/validation/validate-log-route.ts` — dropped the `isLogPath` import from `validate-log-size.ts`; added local `isSkillLogPath` gate plus `ROOT_LOG_PATTERN` (`.spec/<category>/logs/<skill>/`, skill = segment 1 after `logs/`) and `WORKSPACE_LOG_PATTERN` (`.spec/workspaces/<ws>/logs/<category>/<skill>/`, skill = segment 2). `extractSkillName` tries workspace first, then root; the shapes are mutually exclusive because the root pattern requires `logs/` immediately after the first `.spec/` segment.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `TASK_NOTIFICATION_LOG_PATTERNS` now covers all five `posttool-agent.ts` `LOG_PATH_PATTERNS` shapes (`Log:`, `Log written to:`, `Execution log:`, `Change log:`, generic dated `logs/<dir>/<file>.md`), copied with a comment naming the source. The existing `.spec`-anchored generic pattern stays ahead of the verbatim generic so full-path capture is preserved; the verbatim generic is wrapped in a capture group so `match[1]` works.
- `.claude/hooks/tests/test-log-route.ts` — added `workspaceLogPath` helper and cases 10-12: workspace log without Route → `log-route-missing`; workspace log with `Route: default` → allowed; workspace log with `Route: bogus` → `log-route-unknown` resolving against `dev-test-skill`.
- `.claude/hooks/tests/test-task-notification.ts` — added one case for `Log written to:` phrasing.

## Tests run

- `bun .claude/hooks/tests/test-log-route.ts && bun .claude/hooks/tests/test-task-notification.ts` → 12/12 and 6/6 passed, exit 0.
- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify` → parity 34/34 passed; `contracts: ok` (pre-existing malformed `outputs_written` warnings in `test-audit-backlink-portfolio` subroutines, unrelated).
- `bun run hooks:typecheck` → fails on `issues/.scripts/lifecycle/run-status-boundaries.ts(204,42)` (`maxAliases` not in `LoadOptions`); pre-existing, outside scope. No errors in the four changed files.

## Known limitations

- `hooks:typecheck` failure above is pre-existing and untouched per do-not rules.
- The verbatim generic `logs/<dir>/<dated>.md` pattern is last in the array and only fires when no `.spec`-anchored pattern matched; it captures the `logs/...` substring, not a leading path prefix (same as posttool-agent behavior).

## Unverified criteria

- None.

## B addendum (post-worker)

- `.claude/hooks/tests/test-resume-state-contract.ts` — fixture log gained `Route: whole-skill` (admin-create-resume-state has no subroutines/); the widened validator correctly caught the fixture.
- `checksums.json` regenerated after all edits.
- Full suite: `hooks:selftest` exit 0, `hooks:parity` 34/34, `contracts:verify` ok.
- Repair commit: `aae0ab16` (before: `5e0e9e6ad`).
