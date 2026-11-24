# Slot B review — replay-install-link

- Date: 2026-11-23
- Base: `c49b7f2f4aaf6e158715346afd339a222c6ab755` (tracked `origin/main`)
- Reviewed head: `49d70762bdf885adb6c81775324852dbc4fb0830`
- Verdict: **ready**

## Review

The four-file diff matches the plan. T1 and T3 prefix the driver's PATH with their scratch shim directory. T2 uses the existing per-run bin for both caller and default holders. The driver invokes `createReplayConsumer` with that PATH, and its install runs with the new consumer as cwd. The shim links checkout dependencies there, fails if the link fails, and delegates other Bun calls with the original arguments. T3's other driver spawn fails on the missing fixture before reaching consumer creation. T1's preload, the existing assertions, test limits, product scripts, and the frozen-install contract test are intact.

No documented behavior changed. Checked the reference index, the hooks and workflow area guides, the testing guide, and the selftest documentation. No AREA.md changed.

## Verification

| Proof | Kept evidence | Observed result |
| --- | --- | --- |
| C1–C2, T1 | `implementation/check-c123-t1-capture-review-1795466157349-2837278.log` | 1 pass, no decoy install, no newer non-link files, js-yaml present, status unchanged |
| C1–C3, T2 | `implementation/check-c123-t2-capture-failure-1795466169233-2843859.log` | 3 pass, clean before launch, both failure-evidence paths exercised, no decoy install, no newer non-link files, js-yaml present, status unchanged |
| C1–C2, T3 | `implementation/check-c123-t3-live-replay-1795466176466-2858310.log` | 8 pass, including the print-plan cleanup case, no decoy install, no newer non-link files, js-yaml present, status unchanged |

Read back all three logs with `akrogon log` and inspected the reported proof script and decoy. The script runs each complete test file by absolute Bun path with a per-run marker and the decoy on outer PATH, matching the plan. All three logs postdate the final commits. The planned P-decoy baseline covers T3's driver on `cd021adb3d`, where it logged `install --frozen-lockfile`. The base refresh brought in only the backlink capture seed test and its lesson files, leaving the probed path unchanged. The observed clean T2 run covers two consumer launches, so together the three cases account for all four removed installs (C4).

The leaf verify receipt `3fa1477d-c559-4b61-bf59-3edcd27d2ed0` has exit 0 for the reviewed SHA and configured cheap check. Read back `implementation/check-cheap-1795466211784-2903749.log`, which includes the final green `hooks:typecheck` run. No planned tests were skipped, filtered, or disabled by the diff. No proof-command correction was needed. The proof commands had no paid launches, and no matching leaf reservation appears in `budget.jsonl`. `git diff --check` passed.

## Test-Change trailers

All four paths qualify under the installed `src/test-files.ts` rule.

| Commit | Trailer | Judgment |
| --- | --- | --- |
| `922adc5b82` | `Test-Change: .claude/hooks/tests/_linked-install-helper.ts added linked-install shim helper; no existing expectation changed` | Matches the brief's requested new setup helper. |
| `ea1b2d18b2` | `Test-Change: .claude/hooks/tests/capture-review.test.ts brief replay-install-link: link-install shim replaces real install; no existing expectation changed` | Matches brief T1 and its cache removal. |
| `c3ce4834f1` | `Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts brief replay-install-link: link-install shim replaces real install; no existing expectation changed` | Matches brief T2's existing bin and its cache removal. |
| `49d70762bd` | `Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts brief replay-install-link: link-install shim replaces real install; no existing expectation changed` | Matches brief T3's print-plan spawn and stale comment removal. |
