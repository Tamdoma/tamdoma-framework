# Implementation report: satellite-audit-transport

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — added `commandResult` (spawn + decode, `AuditHalt` only on ENOENT); reimplemented `commandOutput` on top of it with identical non-zero-exit behavior. Passed `env: process.env` to `Bun.spawnSync` because Bun resolves the executable PATH from the `env` option, not live `process.env`; without it the PATH-prepended stub is never found.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runLighthouse` now uses `commandResult` with `LIGHTHOUSE_RUN_FAILED`, chrome-flags is `--headless --disable-crash-reporter`, non-zero exit logs a `console.error` warning naming exit code and file path, and `JSON.parse` `SyntaxError` maps to `AuditHalt('LIGHTHOUSE_RUN_FAILED', filePath)` regardless of exit code. `LIGHTHOUSE_VERSION_MISMATCH` remains only on the version checks (:295, :416).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `chmodSync` import, `installLighthouseStub` (sh stub on PATH logging argv and emitting canned stdout/exit), `liveLighthouseHandoff` (forces the live path), and three new cases.
- `.claude/skills/test-audit-satellite-network/scripts/check-lighthouse.ts` — header halt-code list gains `LIGHTHOUSE_RUN_FAILED`.
- `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` — header halt-code list gains `LIGHTHOUSE_RUN_FAILED`.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — halt table row for `LIGHTHOUSE_RUN_FAILED`.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md` — Halt Conditions gains `LIGHTHOUSE_RUN_FAILED`.
- `.claude/skills/test-audit-satellite-network/test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts` — new marker fixture.

## Tests run

- `bun run test:audit-satellite-network` — red first (all three new cases failed pre-change), then green: 69 PASS, 0 FAIL. New cases: `lighthouse chrome flags disable crash reporter`, `lighthouse accepts report json on non-zero exit`, `LIGHTHOUSE_RUN_FAILED`.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && bun run hooks:parity && bun run contracts:verify` — parity 13 pass / 0 fail; contracts `ok` (pre-existing warnings in test-audit-backlink-portfolio subroutine frontmatter, unrelated).
- `tsc --noEmit --strict` on the three touched TS files via bunx typescript@5.9.3 — clean. (`bun run hooks:typecheck` cannot run in this worktree: no `node_modules`, `tsc` not on PATH.)

## Known limitations

- The `env: process.env` addition to `commandResult` is required for the stub to resolve on PATH under Bun; it is behavior-identical for all existing callers.
- The non-zero-exit warning fires before the parse attempt, so an unparseable non-zero run logs a warning and then halts `LIGHTHOUSE_RUN_FAILED`.

## Unverified criteria

None.

## B verification (full suite, post-worker)

- `bun run test:audit-satellite-network` — 69 PASS, 0 FAIL (rerun by B).
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity` — 13 pass, 0 fail.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bunx tsc --noEmit --strict` on audit-io.ts, audit-core.ts, run-fixtures.ts — clean.
- Committed on leaf branch: `2de8cd4c5 feat(satellite-audit-transport): tolerate lighthouse teardown faults with LIGHTHOUSE_RUN_FAILED`.
