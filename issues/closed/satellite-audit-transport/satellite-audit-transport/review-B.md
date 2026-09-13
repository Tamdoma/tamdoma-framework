# Review B: satellite-audit-transport

Base: 7e08439ca36c5556af144e1f16444f9591fad6b6
Reviewed head: 2de8cd4c5 feat(satellite-audit-transport): tolerate lighthouse teardown faults with LIGHTHOUSE_RUN_FAILED

## Findings

None.

## Criteria check

1. `--disable-crash-reporter` present in the `--chrome-flags` value (audit-core.ts:1037); asserted by the `lighthouse chrome flags disable crash reporter` case via stub argv capture.
2. `LIGHTHOUSE_RUN_FAILED` is used only by the run call; `LIGHTHOUSE_VERSION_MISMATCH` remains at :295 and :416 version checks only. ENOENT on the run call maps to `LIGHTHOUSE_RUN_FAILED` through `commandResult`.
3. Non-zero exit warns via `console.error` naming exit code and file path, then parse proceeds; `SyntaxError` → `LIGHTHOUSE_RUN_FAILED` regardless of exit code; valid report JSON on non-zero exit is accepted and scored.
4. Three new cases cover flag presence, accept-on-nonzero, and halt-on-invalid; all pass. Stub replaces the external `lighthouse` binary at the process boundary, not the unit under test.
5. `LIGHTHOUSE_RUN_FAILED` listed in check-lighthouse.ts header, run-per-site.ts header, quickref.md halt table, check-lighthouse.md Halt Conditions, and a `test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts` marker matching convention.

## Notes (non-blocking)

- `env: process.env` added to `Bun.spawnSync` is behavior-identical for existing callers (Bun inherits process.env by default) and is required for the PATH-prepended stub to resolve.
- Warning fires before parse, so an unparseable non-zero run warns then halts; consistent with "exit is logged as a warning".
- `.claude/skills/AREA.md` names no paths inside this diff's surface; nothing missing.

## Verification evidence

- `bun run test:audit-satellite-network` — 69 PASS, 0 FAIL (observed directly).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
- `bunx tsc --noEmit --strict` on the three touched TS files — clean.

## Verdict

ready
