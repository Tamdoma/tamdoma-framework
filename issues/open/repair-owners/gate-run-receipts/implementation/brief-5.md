# Sub-brief 5 (repair): bound-dir repair receipts in batch test fixtures

## 1. Goal

`bun run hooks:selftest` is red on 16 tests in `batch-scripts.test.ts`, `batch-lane-fixtures.test.ts`, `batch-size-fit.test.ts`: every failure is `batch-lane: GATE_RECEIPT_UNBOUND:<receipt dir>:<bound dir>` because commit 3224c38dc added a bound-directory check to `batch-lane.ts repair` — `dirname(<repairs arg>)` must be in `gateReceiptDirs(<gate-handoff>)`. The fixtures still pass receipts from arbitrary dirs. Move each fixture receipt into its gate handoff's bound directory and keep every assertion's meaning.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` fully green, and the whole `bun test --isolate ./.claude/hooks/tests` (hooks:selftest) green.
2. Rule applied: for a gate handoff declaring only `outputs.log_path`, the bound dir is `dirname(resolve(log_path))/<handoff.id>`. Fixtures' gate handoffs are log-only, so receipts must live at `<dir containing the log>/<gate_id>/` — e.g. `batch-scripts`' `gate-handoff.json` has `log_path: /.temp/batch-scripts-test/gate-log.md`, id `gate-test-1` → bound dir `.temp/batch-scripts-test/gate-test-1`. Same shape for `gate-fixture-1` and `gate-fit-1` under their roots.
3. When a receipt moves, its envelope's `output_dir` (and any envelope-relative path semantics) must keep resolving to the same absolute out dir — set `output_dir` to the repo-absolute form (`/.temp/<root>/<case>/out` or the copy-aware equivalent) instead of relative `out`. Emitted `work.items[].path`/`output_path`/`spec_path` assertions must keep their current expected values — if an assertion encodes the OLD envelope location (e.g. `repairs.yaml.batches.yaml` sibling, `manifest_path`, `batch_assignments_path` in batch-scripts test at ~334-339), update the expected path to the new bound location and cite: bound-directory enforcement (leaf criterion 2) moved the receipt.
4. Repair-negative tests (unknown worker, invalid log dir, missing context_paths, missing page path, oversize unit) must still reach their named refusal — receipts must sit in the bound dir so the run fails on ITS check, not on UNBOUND.
5. batch-size-fit copy case: the script under test is a COPY of `batch-lane.ts` run with `cwd` a consumer copy root; resolve the bound dir under that copy root (the copy's `log_path` arg is already `copyRel` — the bound dir is `dirname(log)/<id>` inside the copy). Receipts `repairs-size.yaml` / `repairs-oversize.yaml` move under `<copyDir>/gate-fit-1/`; envelope `output_dir` needs the copy-absolute treatment as in criterion 3 (check `copyRel`/`copyTemp` helpers).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 344-380 (`repair` arg parsing, `resolveOutdir` at :79, the new bound-dir check)
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs`/`gateRunDir` (bound-dir rule source)
- `.claude/hooks/tests/batch-scripts.test.ts` (fixture block ~108-140; failing repair calls at ~220, 307, 366, 398)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` (`runRepair` at ~64, gate handoff at ~85, cases at ~128, ~216, ~294, ~315, ~355, ~390)
- `.claude/hooks/tests/batch-size-fit.test.ts` (`writeCopyGate` ~353, repair cases ~403, ~437; `copyRel`/`copyTemp`/`writeCopyRef` helpers above)
- `/tmp/gate-run-receipts/selftest.log` — the failing run (grep `fail)` and `GATE_RECEIPT_UNBOUND`)

## 4. Change list and needed interfaces

Three test files only; no production code changes — the UNBOUND check is the shipped behavior and these fixtures were missed by U2. Prefer the smallest relocation: `writeFixture('gate-test-1/repairs.yaml', ...)` style inside the bound dir (helpers already create parent dirs), and switch `output_dir` in moved envelopes to the repo-absolute `/.temp/...` form when the old relative value would resolve differently under the new dir.

Owns: the three test files. Shared resource: none. Land after current HEAD (all waves merged).

## 5. Do-not

- Do not weaken or bypass the `gateReceiptDirs` check, gate handoff ids, or refusal codes; do not add `report_dir` to gate handoffs as a shortcut unless moving the receipt is strictly harder — the log-only `<log_dir>/<id>` shape is what production emits now.
- Do not change assertions that don't depend on the receipt's location.
- Do not touch other test files or `batch-lane.ts`.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from A.

## 6. Ordered steps

1. Read `/tmp/gate-run-receipts/selftest.log` failure list; confirm all 16 are the UNBOUND shape in the three files.
2. Per file: relocate each repair receipt under its bound dir, fix `output_dir` and location-dependent assertions per criteria 3-5.
3. Run each file individually until green, then the Commands.

Advisory size: 3 files, under ~40 turns.

## 7. Commands

```bash
cd <your worktree> && bun install --silent
cd <your worktree> && bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts
cd <your worktree> && bun run hooks:selftest
cd <your worktree> && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=3e9545c2c2aece124e3846e211c80678564a7557`

## 8. Done-when, evidence and report

selftest fully green (2231 tests), parity/contracts green, pasted results. Commit message ends with `Test-Change: .claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/batch-lane-fixtures.test.ts .claude/hooks/tests/batch-size-fit.test.ts moved repair receipts into gate-handoff-bound dirs per bound-directory enforcement (leaf criterion 2); refusal targets unchanged` in the final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
