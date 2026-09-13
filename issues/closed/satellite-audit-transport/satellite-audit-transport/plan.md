# Plan: satellite-audit-transport

Debate off (`debate: "no"`); synthesized directly from brief and locked design (M7).

## Decisions

- D1 — Chrome flags: the single `--chrome-flags` argument in `runLighthouse` becomes `'--headless --disable-crash-reporter'` (audit-core.ts:1036). One argv element, space-separated flags.
- D2 — New halt code `LIGHTHOUSE_RUN_FAILED` covers the Lighthouse run invocation only. `LIGHTHOUSE_VERSION_MISMATCH` stays exclusively on version checks (audit-core.ts:295, :416). ENOENT on the run call maps to `LIGHTHOUSE_RUN_FAILED`.
- D3 — `audit-io.ts` gains `commandResult(cmd, haltCode)` returning `{ exitCode, stdout, stderr }` as decoded strings, throwing `AuditHalt(haltCode, cmd[0])` only on ENOENT. `commandOutput` is reimplemented on top of it (non-zero → `AuditHalt(haltCode, stderr)`), so every existing caller keeps identical behavior. This is the minimal seam that exposes stdout on non-zero exit for the one call that needs it.
- D4 — `runLighthouse` calls `commandResult` with `LIGHTHOUSE_RUN_FAILED`. On `exitCode !== 0` it logs a warning via `console.error` naming the exit code and the page file path, then continues. `JSON.parse` of stdout is wrapped: `SyntaxError` → `AuditHalt('LIGHTHOUSE_RUN_FAILED', filePath)` regardless of exit code (a run that produced no parseable report failed); other parse errors rethrow. Valid report JSON on non-zero exit is accepted and scored normally.
- D5 — Warning channel is `console.error`, matching house diagnostic style (verify-token-contrast.ts et al.); no logger exists in this skill and halts surface through thrown `AuditHalt`.
- D6 — Tests live in `test/run-fixtures.ts` as new cases beside the existing LIGHTHOUSE_* block. A stub `lighthouse` executable (POSIX sh script in a temp bin dir, PATH-prepended through the existing `withEnv` helper) appends `"$@"` to `$LIGHTHOUSE_STUB_ARGV`, cats `$LIGHTHOUSE_STUB_STDOUT`, exits `$LIGHTHOUSE_STUB_EXIT`. One stub serves all cases via env vars. Cases:
  - flag presence: stub exit 0, valid report; assert captured argv contains `--disable-crash-reporter`;
  - accept: stub exit 1, valid report JSON; `runNamedCheck('check-lighthouse', handoff)` returns without halt;
  - halt: stub exit 1, non-JSON stdout; `expectHalt('LIGHTHOUSE_RUN_FAILED', ...)`.
  Each case builds `perSiteHandoff('site-1', site)` then sets `handoff.inputs.lighthouse_recorded_output = ''` to force the live-run path (falsy at audit-core.ts:747) and deletes `LIGHTHOUSE_TEST_RECORDED_OUTPUT` inside `withEnv`. The stub report emits `categories` with score 1.0 for `performance`, `seo`, `accessibility`, `best-practices` so floors pass; slugs come from `slugForHtml` on our side, so one static report serves every sampled page.
- D7 — Halt-code surfaces updated: `scripts/check-lighthouse.ts` header comment, `scripts/run-per-site.ts` header comment, `kit/quickref.md` halt table, `subroutines/validation/check-lighthouse.md` Halt Conditions, plus `test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts` marker matching the existing per-code fixture convention.
- D8 — Scope: no other `commandOutput` call sites change, no retry, no changes to the file:// transport (design exclusion).

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runLighthouse` (:1033), `checkLighthouse` (:746), `AuditHalt` (:242), `runNamedCheck` (:321)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `commandOutput` (:84)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `withEnv` (:732), `expectHalt` (:721), `perSiteHandoff` (:641), `writeBaseConfig` (:243), LIGHTHOUSE_* cases (:1136–1166)
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — halt table (:62–88)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md` — Halt Conditions

## Interfaces

- `commandResult(cmd: string[], haltCode: string): { exitCode: number; stdout: string; stderr: string }` — new export in audit-io.ts; throws `AuditHalt` only on ENOENT.
- `commandOutput(cmd, haltCode): string` — unchanged signature, reimplemented via `commandResult`.
- Stub contract (test-only): env `LIGHTHOUSE_STUB_ARGV` (capture file), `LIGHTHOUSE_STUB_STDOUT` (file to emit), `LIGHTHOUSE_STUB_EXIT` (exit code).

## Ordered checklist

1. audit-io.ts: add `commandResult`, reimplement `commandOutput` on it. Criterion: existing callers untouched; ENOENT still halts with `cmd[0]` as message.
2. audit-core.ts `runLighthouse`: add `--disable-crash-reporter` to the chrome-flags string; switch to `commandResult` + `LIGHTHOUSE_RUN_FAILED`; warning on non-zero exit; `SyntaxError` → `LIGHTHOUSE_RUN_FAILED`. Criterion: `LIGHTHOUSE_VERSION_MISMATCH` appears only at :295/:416 version paths.
3. run-fixtures.ts: stub installer helper + three cases (D6); import `chmodSync`. Criterion: all three cases pass; no case depends on a real `lighthouse` binary.
4. Docs/comments per D7 + `test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts`. Criterion: `LIGHTHOUSE_RUN_FAILED` listed wherever sibling codes are listed for this surface.

## Verification

- `bun run test:audit-satellite-network` — all fixture cases pass including the three new ones.
- `bun run hooks:parity && bun run contracts:verify` — configured blocking checks.
- Manual grep: `grep -n "LIGHTHOUSE_VERSION_MISMATCH" scripts/audit-core.ts` shows only version-check sites; `grep -rn "LIGHTHOUSE_RUN_FAILED" .claude/skills/test-audit-satellite-network/` shows code, tests, and docs.

## Open limitation

The acceptance warning reaches stderr only; the readiness/log artifacts do not record that a teardown-faulted run was accepted. Stub tests exercise PATH resolution and exit/stdout handling, not a real Chrome teardown; `--integration` remains the real-binary path.
