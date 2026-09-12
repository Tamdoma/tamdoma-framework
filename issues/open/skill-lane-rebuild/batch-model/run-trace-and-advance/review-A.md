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
