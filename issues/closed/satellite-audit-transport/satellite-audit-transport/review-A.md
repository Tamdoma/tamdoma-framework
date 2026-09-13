# Review A: satellite-audit-transport

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6`
Reviewed head: `2de8cd4c5 feat(satellite-audit-transport): tolerate lighthouse teardown faults with LIGHTHOUSE_RUN_FAILED`
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected.

## Verification evidence

- `bun run test:audit-satellite-network` — 69 PASS, 0 FAIL, including the three new cases: `lighthouse chrome flags disable crash reporter`, `lighthouse accepts report json on non-zero exit`, `LIGHTHOUSE_RUN_FAILED`.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity` — 13 pass, 0 fail.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio only).
- `grep -n LIGHTHOUSE_VERSION_MISMATCH scripts/audit-core.ts` — only :296/:298/:417 version paths; run call uses `LIGHTHOUSE_RUN_FAILED`.
- `grep -rn LIGHTHOUSE_RUN_FAILED` — present in audit-core.ts, check-lighthouse.ts header, run-per-site.ts header, quickref.md halt table, check-lighthouse.md Halt Conditions, and `test/fixtures/LIGHTHOUSE_RUN_FAILED/setup.ts` marker matching sibling convention.
- No AREA.md files in the diff; no index pointers affected.
- Independently verified the report's claim that `env: process.env` is required: `Bun.spawnSync` resolves the executable PATH from the `env` option, not live `process.env` (reproduced: stub ENOENT without `env`, exit 0 with `env: process.env`). Not redundant; behavior-identical for existing callers.

## Criteria check

1. `--disable-crash-reporter` inside `--chrome-flags` value at audit-core.ts:1037; argv asserted by fixture case. Pass.
2. Run call halts `LIGHTHOUSE_RUN_FAILED`; `LIGHTHOUSE_VERSION_MISMATCH` confined to version checks. Pass.
3. Non-zero exit + parseable JSON accepted with `console.error` warning; non-zero + unparseable halts `LIGHTHOUSE_RUN_FAILED`; `SyntaxError` maps regardless of exit code, other errors rethrow. Pass.
4. Three cases cover flag presence, accept-on-nonzero, halt-on-invalid; all green. Pass.
5. `LIGHTHOUSE_RUN_FAILED` on every sibling-code surface plus fixture marker. Pass.

## Findings

None. The warning-before-halt ordering (warning logged before the parse attempt fails) is plan-specified (D4) and disclosed in the report's known limitations; the halt carries the file path, so no information is lost.

## Verdict

ready

## Merge evidence

- Rebase onto `origin/main` (`7e08439ca`): already up to date, no conflicts.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6` (unchanged after rebase).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` — 1322 pass, 0 fail.
