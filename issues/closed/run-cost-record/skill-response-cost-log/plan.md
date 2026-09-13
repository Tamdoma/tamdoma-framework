# Plan: skill-response-cost-log

Debate off (`debate: 'no'`); synthesized directly from brief and design. Live check: `main` sits at `posttool-skill.ts:464`, the no-log terminal branch at `:493`, verification gates at `:501`, and `hookData.raw` already carries the unparsed envelope (`hook-logger.ts:153`), so both insert points exist as the brief describes. `collect-analytics.sh` has zero mentions under `.claude/` or `package.json` today; only `issues/` docs name it.

## Decisions

- **D1 — Capture path.** New module `.claude/hooks/posttool/dispatch-costs.ts` exports `captureSkillResponse(raw: Record<string, unknown>): void`. In `main`, immediately after the `toolName !== 'Skill'` early-exit (`:471`), call it when `process.env.TAMDOMA_CAPTURE_SKILL_RESPONSE === '1'` and `raw.tool_response` is defined. It writes `JSON.stringify(raw.tool_response, null, 2)` to `resolveInRepo('.temp/skill-response-capture/<tool_use_id>.json')`, falling back to `no-id-<ISO timestamp>` when `raw.tool_use_id` is not a non-empty string. `emit` is not used for the payload: `LogLevel` has no DEBUG and lines truncate at 260 chars (`hook-logger.ts:45`). A narrow try/catch around the write emits `WARN capture-failed`; capture failure never blocks the hook. The capture ships regardless of the usability verdict — the flag stays available either way.

- **D2 — Usability gate.** Usable means at least one numeric token count (input, output, cache read, or cache create) at any nesting depth in the captured `tool_response` JSON. If usable, implement D3–D6. If not, the report states it with the captured key paths and value types, no append code ships, and the checklist rows marked [usable] are skipped.

- **D3 — Usage extraction.** `collectUsageMetrics(response: unknown): UsageMetric[]` in `dispatch-costs.ts` recursively walks the response; recognized keys: `input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`, `cache_read`, `cache_creation`, `total_tokens`, `duration_ms`. Each numeric hit records `{ path: <dotted JSON path>, value, unit: 'tokens' | 'ms', coverage }`. `coverage` is one constant label — `whole-dispatch`, `single-request`, or `unknown` — fixed at measurement time by comparing the three captures against the session's visible counters, identical on every line. A field absent from a response is omitted from the record, never written as zero. Counts are never summed into a cost figure.

- **D4 — Destination and workspace derivation.** Derive from the declared `handoff.outputs.log_path`, never `activeWorkspace()`: normalize via `normalizeRepoRelative`, match `^\.spec/workspaces/([^/]+)/` → workspace = captured name, file = `resolveRepoPathField('.spec/workspaces/<ws>/logs/dispatch-costs.jsonl')`. Any other shape (root-scoped `.spec/...`, `.temp/...`, or no declared log path) → workspace `null`, file = `resolveRepoPathField('.spec/orchestrator/dispatch-costs.jsonl')`. `resolveRepoPathField` honors `TAMDOMA_TEST_SPEC_ROOT`, so tests and the scratch consumer resolve under their own `.spec`.

- **D5 — Line shape and append points.** `appendDispatchCost(input)` in `dispatch-costs.ts` appends one JSON line: `{ tool_use_id, handoff_id, timestamp, skill, route, workspace, outcome, usage: UsageMetric[] }`. `tool_use_id` from `raw.tool_use_id` (null when absent), `handoff_id` from `handoff.id` (null when unparseable), `route` from `resolveHandoffRouteEntries(handoff, skillName).route` (null handoff → `'default'`). Outcome precedence: `no-log` in the killed-run branch (`:493`, covers async receipts too); otherwise `halt` when the output matches `HALT:`, `failed` when it matches `status: failed` or `verificationGatesFailed` is true, else the log frontmatter `status` via `extractFrontmatter` (`success` | `partial` | `failed`), fallback `unknown`. Two call sites: inside `clearKilledSkillRun`'s branch before `drainAndExitAllow`, and at the end of the `try` after `recordSkillHalt` (`:508`) where every outcome signal is final. Append failure emits `WARN dispatch-cost-append-failed` and never blocks.

- **D6 — Hook test.** New `.claude/hooks/tests/posttool-skill-costs.test.ts` on the existing `temp-project-root` harness (same `runHook` spawn pattern as `posttool-skill.test.ts`, fixture `tool_response` carrying usage fields and `tool_use_id`). Cases: success line shape; HALT → `outcome: 'halt'`; killed run → `outcome: 'no-log'`; same handoff id twice → two lines, distinct `tool_use_id`; root-scoped `log_path` → orchestrator file with `workspace: null`; `log_path` under `.spec/workspaces/<other>/` while the sentinel names a different workspace → line lands in `<other>`'s log (D4 derivation, not the sentinel); capture flag on → `.temp/skill-response-capture/<id>.json` written. `bun test` needs the `./` prefix or it runs zero tests green (lesson 2026-09-13).

- **D7 — Collector deletion.** Delete `.claude/workflow/scripts/collect-analytics.sh`. No other edits needed: `grep -rn collect-analytics .claude package.json` is already empty; the history copy under `issues/history/` stays untouched.

- **D8 — Checksums.** Regenerate `.claude/hooks/checksums.json` with `bun .claude/hooks/scripts/generate-checksums.ts` after all hook edits and after any rebase (lesson 2026-09-12); `posttool-skill.ts`, `dispatch-costs.ts`, and the new test are all pinned there.

- **D9 — Measurement harness.** Scratch consumer at `.temp/cost-measure/` inside the worktree (`.temp/` is gitignored): copy the framework `.claude/` tree and the `settings.json` hook block, run `admin-project-init`, then drive an authenticated `claude` session with `TAMDOMA_CAPTURE_SKILL_RESPONSE=1` through three real forked Skill dispatches — one success, one HALT, one repeat of the same handoff. Copy the captured files into the leaf report (`implementation/report.md` in the registered checkout, never the worktree — lesson 2026-09-13) with every key path and value type, the coverage label per observed count, and the harness project path and session id.

## Read-first

- `.claude/hooks/posttool/posttool-skill.ts` — `main` (`:464`), no-log branch (`:493`), gates (`:501`), `recordSkillHalt` (`:508`)
- `.claude/hooks/infrastructure/hook-logger.ts` — `raw` envelope (`:153`), `emit`/`LogLevel` limits (`:45`)
- `.claude/hooks/infrastructure/paths.ts` — `resolveRepoPathField`, `normalizeRepoRelative`, `activeWorkspace` (what *not* to use)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveInRepo`, `specBaseDir`/`TAMDOMA_TEST_SPEC_ROOT` (`:88-93`)
- `.claude/hooks/infrastructure/handoff-route.ts` + `subroutine-registry.ts:131` — `resolveHandoffRouteEntries` → `route`
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`, `isFrontmatterError`
- `.claude/hooks/types/index.ts` — `HookStdinData.raw` (`:20`), `ParsedHandoff` (`:215`)
- `.claude/hooks/tests/posttool-skill.test.ts` — fixture/spawn pattern to mirror
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot`
- `.claude/workflow/templates/skill-log-template.md` — log frontmatter `status` values
- `.claude/skills/admin-project-init/SKILL.md` — scratch-project init for the harness
- `.claude/workflow/scripts/collect-analytics.sh` — file being deleted
- `learnings/LESSONS.md` — leaf-artifacts-checkout, bun-test-dot-slash, checksums-after-rebase lessons

## Interfaces

- `readHookStdinJson()` → `HookStdinData { toolName, toolInput, toolOutput, sessionId, raw }` from `hook-logger.ts`
- `resolveInRepo`, `resolveRepoPathField`, `normalizeRepoRelative` from `paths.ts`
- `extractFrontmatter`, `isFrontmatterError` from `frontmatter-utils.ts`
- `resolveHandoffRouteEntries` from `handoff-route.ts`
- `emit`, `exitAllow` from `hook-logger.ts`
- New: `captureSkillResponse(raw)`, `collectUsageMetrics(response)`, `appendDispatchCost(input)` in `dispatch-costs.ts`

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/hooks/posttool/dispatch-costs.ts` | New module: `captureSkillResponse` per D1 | 1, 3 |
| 2 | `.claude/hooks/posttool/posttool-skill.ts` | Wire capture call after the Skill gate per D1 | 1, 3 |
| 3 | `.temp/cost-measure/` + `implementation/report.md` | Build harness, run three real dispatches, record captures/key paths/coverage per D9; decide usable per D2 | 1, 3 |
| 4 | `.claude/hooks/posttool/dispatch-costs.ts` | [usable] `collectUsageMetrics` + `appendDispatchCost` per D3–D5 | 2 |
| 5 | `.claude/hooks/posttool/posttool-skill.ts` | [usable] Two append points per D5 | 2 |
| 6 | `.claude/hooks/tests/posttool-skill-costs.test.ts` | [usable] Seven cases per D6 | 2 |
| 7 | `.claude/workflow/scripts/collect-analytics.sh` | Delete per D7 | 4 |
| 8 | `.claude/hooks/checksums.json` | Regenerate per D8 | 5 |

## Verification

- `bun test --isolate ./.claude/hooks/tests` exits 0 (selftest picks up the new test file automatically).
- `bun run hooks:typecheck`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
- `grep -rn collect-analytics .claude package.json` prints nothing.
- Measurement evidence: three captured JSON files in the report, each with a key-path/type table; coverage labels justified against the session's visible counters; harness project path and session id named.
- If usable, concrete scenario: fixture dispatch with `log_path: .spec/workspaces/alpha/logs/x.md` while the sentinel workspace is `beta` → line appended to `.spec/workspaces/alpha/logs/dispatch-costs.jsonl` with `workspace: 'alpha'`; fixture with `log_path: .spec/orchestrator/logs/x.md` → line in `.spec/orchestrator/dispatch-costs.jsonl` with `workspace: null`.

## Open limitation

Only dispatches that deliver a PostToolUse event are recorded (the brief's guarantee bound): a harness process killed before the hook fires leaves no cost line and no capture. The coverage label is also a constant fixed by one measurement session; a future Claude Code change to the response shape would silently stale it until re-measured.

## Notes

- The append path is deliberately not env-gated — only the capture path carries the flag. Once usage fields prove usable, every dispatch records a line unconditionally.
- `tool_use_id` presence in real hook stdin is verified by the measurement itself: real dispatches producing `no-id-*.json` captures would prove it absent, and the report must say so.
- No brief/design conflicts found; brief line numbers match the live file within a few lines.
