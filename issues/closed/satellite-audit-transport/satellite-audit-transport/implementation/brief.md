# Implementation brief: satellite-audit-transport

## 1. Goal

Make the satellite audit's Lighthouse step tolerate Chrome teardown faults and report honestly: add `--disable-crash-reporter`, introduce `LIGHTHOUSE_RUN_FAILED` for the run call, and accept a valid report on a teardown-only non-zero exit. Plan decisions D1–D8 in `plan.md`.

## 2. Acceptance criteria

1. The Lighthouse launch argv includes `--disable-crash-reporter` inside the `--chrome-flags` value; a fixture case asserts the captured argv string.
2. The run call halts with `LIGHTHOUSE_RUN_FAILED`, a code distinct from `LIGHTHOUSE_VERSION_MISMATCH`, which remains only on version checks (audit-core.ts:295, :416).
3. For the run call only: non-zero exit with parseable report JSON on stdout is accepted and logged as a warning; non-zero exit without parseable report halts `LIGHTHOUSE_RUN_FAILED`.
4. Tests cover flag presence, valid-JSON-on-nonzero acceptance, and halt on invalid output; all pass under `bun run test:audit-satellite-network`.
5. `LIGHTHOUSE_RUN_FAILED` is listed on every surface that lists sibling codes for this skill: `scripts/check-lighthouse.ts` header, `scripts/run-per-site.ts` header, `kit/quickref.md` halt table, `subroutines/validation/check-lighthouse.md` Halt Conditions, plus `test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts` marker.

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runLighthouse` (:1033), `checkLighthouse` (:746), `AuditHalt` (:242), `runNamedCheck` (:321)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `commandOutput` (:84)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `withEnv` (:732), `expectHalt` (:721), `perSiteHandoff` (:641), `writeBaseConfig` (:243), LIGHTHOUSE_* cases (:1136–1166)
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — halt table
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md` — Halt Conditions
- Pattern to copy: `commandOutput` itself for spawn/decode; `withEnv` + `expectHalt` for the test cases
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `scripts/audit-io.ts`: add `export function commandResult(cmd: string[], haltCode: string): { exitCode: number; stdout: string; stderr: string }` — same `Bun.spawnSync` call as `commandOutput`, throws `AuditHalt(haltCode, cmd[0])` only on ENOENT, otherwise returns decoded strings. Reimplement `commandOutput` as: `const r = commandResult(cmd, haltCode); if (r.exitCode !== 0) throw new AuditHalt(haltCode, r.stderr); return r.stdout;` — identical behavior for all existing callers.
- `scripts/audit-core.ts` `runLighthouse`: chrome-flags string becomes `'--headless --disable-crash-reporter'`; call `commandResult(argv, 'LIGHTHOUSE_RUN_FAILED')`; on `exitCode !== 0` `console.error` a warning naming exit code and `filePath`; wrap `JSON.parse` so `SyntaxError` → `throw new AuditHalt('LIGHTHOUSE_RUN_FAILED', filePath)` regardless of exit code, other errors rethrow. Import `commandResult` in the existing audit-io import block.
- `test/run-fixtures.ts`: add `chmodSync` to the `node:fs` import; add a stub installer that writes a `lighthouse` sh script into a temp bin dir:

  ```sh
  #!/bin/sh
  printf '%s\n' "$@" >> "$LIGHTHOUSE_STUB_ARGV"
  cat "$LIGHTHOUSE_STUB_STDOUT"
  exit "${LIGHTHOUSE_STUB_EXIT:-0}"
  ```

  chmod 0o755, PATH-prepend via `withEnv`. Three cases beside the LIGHTHOUSE_* block (~line 1136): flag presence (stub exit 0 + valid report, assert captured argv contains `--disable-crash-reporter`), accept (exit 1 + valid report, `runNamedCheck('check-lighthouse', handoff)` returns), halt (exit 1 + non-JSON stdout, `expectHalt('LIGHTHOUSE_RUN_FAILED', ...)`). Each case: `const handoff = perSiteHandoff('site-1', site)` then `handoff.inputs.lighthouse_recorded_output = ''` to force the live path (falsy at audit-core.ts:747); `withEnv` also deletes `LIGHTHOUSE_TEST_RECORDED_OUTPUT`. Stub report JSON: `{"categories":{"performance":{"score":1},"seo":{"score":1},"accessibility":{"score":1},"best-practices":{"score":1}}}` — `slugForHtml` runs on our side so one report serves every sampled page.
- Docs/markers per criterion 5.

## 5. Do-not, reasons and exceptions

- Do not change any other `commandOutput` call site or its behavior — the non-zero tolerance applies to the Lighthouse run call only (design M7). Exception: none.
- Do not add retries, fallbacks, or a logger abstraction — not requested; `console.error` matches house diagnostic style. Exception: none.
- Do not touch the `file://` transport — explicit design exclusion. Exception: none.
- Do not weaken or delete existing fixture cases — regression surface. Exception: none.
- If a requirement here conflicts with actual code or an interface, return a mismatch naming the conflict, evidence, and smallest brief correction instead of changing scope — the exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. Write the three test cases + stub installer in `run-fixtures.ts` first (criteria 1, 3, 4). Run `bun run test:audit-satellite-network` — new cases red (flag missing, `LIGHTHOUSE_VERSION_MISMATCH` thrown instead of `LIGHTHOUSE_RUN_FAILED`, non-zero exit still halts).
2. `audit-io.ts`: add `commandResult`, reimplement `commandOutput` (criterion 2 interface).
3. `audit-core.ts` `runLighthouse`: flag, `commandResult`, warning, SyntaxError wrap (criteria 1–3). Rerun — new cases green, suite stays green.
4. Docs and fixture marker (criterion 5).

Advisory size: ~6 files, under 30 turns.

## 7. Commands

```bash
AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && bun run hooks:parity && bun run contracts:verify
```

Also run `bun run test:audit-satellite-network` — it is the suite that exercises these cases.

## 8. Done-when, evidence and report

All five criteria hold, both commands above pass with pasted output, and the three new cases are named in the report. This leaf has no user-visible flow; the fixture suite is the verification surface.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
