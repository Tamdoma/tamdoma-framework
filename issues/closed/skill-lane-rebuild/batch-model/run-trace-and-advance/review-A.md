# Review A: run-trace-and-advance

Base: `89113b053b92e7cd62b27e17f4d340370c56c9bc`
Reviewed head: `5e0e9e6ad` (single commit on `run-trace-and-advance`)
Debate: off (`debate: no`) — no positions/rebuttal artifacts, expected.

## Verification evidence

- `bun .claude/hooks/tests/test-log-route.ts` — 9/9 pass
- `bun .claude/hooks/tests/test-phase-sequence-done-log.ts` — 7/7 pass (both directions proven: DONE log allows +1 slot; missing/failed/foreign-phase log blocks; +2 skip stays blocked)
- `bun .claude/hooks/tests/test-task-notification.ts` — 5/5 pass
- `AKROGON_BASE=89113b053 bun run hooks:parity` — 34/34 pass, exit 0
- `bun run contracts:verify` — `contracts: ok`, exit 0 (pre-existing test-audit-backlink-portfolio warnings)
- `AKROGON_BASE=89113b053 bun run hooks:selftest` — exit 0
- `bun run hooks:typecheck` — one error at `issues/.scripts/lifecycle/run-status-boundaries.ts:204`, identical line present at base commit; file untouched by this leaf; not a configured check
- `checksums.json` — regenerated; re-running `generate-checksums.ts` produces identical hashes (ordering/timestamp only)
- `parallel.md` — rule absent on base and origin/main; no duplication (D6 satisfied)
- No `AREA.md` files in the diff — area path-existence check vacuous
- Tests exercise real functions (no mocks of the unit under test)

## Findings

### F1 — FIX: Route validator never fires on workspace log paths

`isLogPath` (`validate-log-size.ts:21`) is `/(^|\/)\.spec\/[^/]+\/logs\//i` — exactly one segment between `.spec/` and `logs/`. The canonical workspace log shape is `.spec/workspaces/<ws>/logs/<category>/<skill>/<file>.md` (`validate-spec-path.ts:171` displayPattern, `validate-orchestrator-work.ts:18` comment + `:174` regex, and every `log_path` example in `handoff-schema.md`). Verified empirically: `isLogPath('/.spec/workspaces/website/logs/architecture/arch-create-ia/2026-01-22-project.md')` → `false`.

Consequence: a workspace-scoped skill run writes its execution log with zero Route-line enforcement. Brief criterion 1 scopes the block to `.spec/**/logs/` paths, and the new contract section (`skill-shape-contract.md#execution-log-route-line`) claims "every skill execution log ... enforced at write time" — false for the workspace shape. The leaf's own DONE-log fixture (`test-phase-sequence-done-log.ts`) uses `/.spec/workspaces/website/logs/...` as `log_path`, so the leaf itself relies on paths its validator cannot see.

Widening the gate is not a one-regex fix: `LOG_SKILL_PATTERN` (`\.spec\/[^/]+\/logs\/([^/]+)\/`) would capture the *category* (`development`), not the skill, on workspace paths — skill-name extraction needs the two-segment `logs/<category>/<skill>/` shape.

Done criterion: implementation brief criterion 1 (`.spec/**/logs/` Write/Edit blocked without Route line) — fails for the workspace log class.

### N1 — Nit: notification log-path patterns are a narrow subset

`TASK_NOTIFICATION_LOG_PATTERNS` covers 2 of the 5 `posttool-agent.ts` `LOG_PATH_PATTERNS` shapes. Notifications phrased `Log written to:`, `Execution log:`, `Change log:`, or carrying a non-dated log filename fall through to the task-id fallback, emitting `Batch <id> complete` without the log path. Plan D4 asked for "the `posttool-agent.ts` LOG_PATH_PATTERNS shape" — either reuse that constant or record the narrower coverage as deliberate.

## Verdict

`fix` — F1 is a failed done criterion (brief criterion 1) plus a contract overclaim. Everything else verified clean.

## Re-check after check.fix (repair head `aae0ab16b`)

Repair diff reviewed: `5e0e9e6ad..aae0ab16b` (6 files, +67/-16).

- **F1 confirmed fixed.** `isLogPath` replaced by `isSkillLogPath` with two mutually-exclusive patterns: `ROOT_LOG_PATTERN` (`.spec/<category>/logs/<skill>/`) and `WORKSPACE_LOG_PATTERN` (`.spec/workspaces/<ws>/logs/<category>/<skill>/`). `extractSkillName` tries workspace first, capturing segment 2 — the skill, not the category. New tests 10–12 cover workspace block/allow/unknown-route. Strongest evidence: pre-existing `test-resume-state-contract.ts` needed `Route: whole-skill` added to its workspace-log fixture to keep passing — the validator now genuinely fires on workspace paths end to end.
- **N1 confirmed fixed.** `TASK_NOTIFICATION_LOG_PATTERNS` now mirrors all five `posttool-agent.ts` `LOG_PATH_PATTERNS`, with a comment explaining the copy (import would run `main()`). New test covers `Log written to:`.
- No new defects introduced. The `test-resume-state-contract.ts` fixture update is required by the widened gate, not a workaround.
- Re-verified: `test-log-route.ts` 12/12, `test-task-notification.ts` 6/6, `test-resume-state-contract.ts` 53/53, `hooks:selftest` exit 0, `hooks:parity` 34/34, `contracts:verify` ok. `checksums.json` regeneration produces zero diff.

Verdict: `ready`.

## Merge evidence (slot A)

Rebase onto `origin/main` (`a8b7920ea`): conflicts in `package.json` (selftest chain), `test-hooks-selftest-sandbox-wiring.ts` (SANCTIONED_ADDITIONS), `checksums.json` — same-line index conflicts with batch-scripts; resolved keeping both entries, checksums regenerated post-rebase (commit `9b2ce3ec4`).

Post-rebase checks (`AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`):
- `bun run hooks:parity` — 35/35 pass, exit 0
- `bun run contracts:verify` — `contracts: ok`, exit 0 (pre-existing warnings)
- `bun run hooks:selftest` — exit 0
