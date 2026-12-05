# Brief: satellite-chain-test-audit finalization F1 — runner verdicts, fixtures, trailers, report fold

## 1. Goal

Finish the leaf: record runner verdicts and edit owned `package.json` lines, sweep fixtures orphaned by the leaf's deletions, rerun the 512 KB scan, verify trailer coverage, update fixture README statements if needed, write final yield totals, and fold everything into `implementation/report.md`. Plan decisions D12-D18; brief criteria A4, A6, A7, A8.

## 2. Numbered acceptance criteria

1. Runner verdicts recorded in `implementation/verdicts/runners.md` for these five lines: `test:satellite-fixture-network`, `test:satellite-network`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency` — each with code and reason grounded in the audit tables. Note: `test:satellite-network` also runs the spine file (another leaf's file) — its expected verdict is keep-as-written. The three ledger single-file lines are double-run candidates when their files survive: cutting them deletes no coverage since `test:satellite-network` runs the same files; verify no test asserts these script lines exist before cutting (`git grep` in `.claude/hooks/tests/`).
2. `package.json` edits: for each cut line, remove the script entry and its lane token if any (`test:satellite-fixture-network` sits in `framework:verify:cheap`). Before cutting any line, `git grep` tracked tests for its name — a reader in another leaf means the line stays and the fact is recorded. Survivor lines stay byte-identical.
3. Orphan-fixture sweep: `git grep` over the whole tracked tree for readers of files orphaned by the leaf's deletions (fixtures that only deleted tests read). Delete only zero-reader files. For each deletion: run every surviving test that reads the same folder green before and after (`akrogon run-check` citations), record output/expect counts unchanged. Never trim `fixture-network/`, `fixture-network-bookstore/`, `three-theme-network/` beyond zero-reader orphans; never delete files read by out-of-leaf survivors (`arch-discover-providers/test/build-providers.test.ts` reads fixture-network-bookstore; `hooks/tests/record-topic-ownership.test.ts` reads three-theme-network — verified at planning).
4. 512 KB rescan over the leaf test root and any folder you touched: zero tracked test-data files over 524,288 bytes. Command: `git ls-files` + stat filter. Record result.
5. If you delete fixture files named in `fixture-network/README.md` or other docs, correct those lines in the same commit. Grep for deleted paths across `.claude/workspaces/seo/satellite-network/` docs.
6. Trailer verification: `git log --format=%(trailers:key=Test-Change,valueonly,unfold)` over the leaf range set-equals the executor/F1-touched test-classified paths from `git diff --name-status` (script the comparison, record result). Any gap: add a trailer-only empty commit carrying the missing lines (the allowed exception).
7. Final report fold in `implementation/report.md`: yield totals (files/cases deleted, kept, fixed across the whole leaf), runner verdict summary, fixture sweep results, doc updates, all worker reports folded, known limitations.
8. Commit all `package.json`/fixture/doc edits as ONE commit with script-generated Test-Change trailers for deleted fixture paths under test trees. If you end up editing nothing in git, commit nothing and say so.

## 3. Read-first list

- The verdict tables incl. your input `verdicts/u3.md` criterion-5 note.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/plan.md` — D12-D18, A6/A8 proof sections.
- `package.json` lines 139, 194, 226, 229-232 area; `.claude/hooks/tests/verify-aliases.test.ts` (mechanism reference only).
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — trailer path classification.

## 4. Change list and needed interfaces

Owned: `package.json` owned script lines and lane tokens, zero-reader fixture files orphaned by this leaf's deletions, doc lines naming deleted paths. Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-chain-test-audit-f1. Creation commit: 1345f54eab (lane head, includes all audit fixes and executor deletions). Executor X must have landed first. The leaf report is the absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/implementation/report.md` — outside git, never committed.

## 5. Do-not, reasons and exceptions

- Never rewrite a surviving runner or convert anything to bun test — survivors stay as written (wiring 2a). Exception: none.
- Never delete a fixture any surviving test reads, in or out of leaf. Exception: none.
- Never touch the protected test files or helpers. Exception: none.
- Never run any `git stash` subcommand. Run commands unattended: no prompts, no poll loops, slow commands once in the foreground with timeout above expected duration. Never stop a process by pattern; use `akrogon stop-run <run-id>`.
- Keep command output only through `akrogon run-check --name f1-<label> -- <cmd>`, cite the `check` line.
- No paid or live calls.
Restated: scope discipline because wiring and fixtures rules are locked; stash forbidden because shared; unattended because no human answers.

## 6. Ordered steps

1. `cd` your worktree; `bun install --frozen-lockfile --backend=copyfile` (once).
2. Write `verdicts/runners.md` (criterion 1) with evidence citations from the audit tables.
3. `git grep` each candidate script line across tracked tests and hooks tests; decide cuts; edit `package.json`.
4. Orphan sweep (criterion 3): build the reader map, delete zero-reader orphans only, run the before/after green runs.
5. Rescan sizes (criterion 4).
6. Doc grep and fixes (criterion 5).
7. Trailer verification (criterion 6); repair gaps with trailer-only commits.
8. Fold the final report sections (criterion 7).
9. Report the commit ids.
Advisory size: under 60 turns.

## 7. Commands

- `bun test --isolate ./<path>` for affected readers — through `akrogon run-check --name f1-<label> -- ...`.
- Never `akrogon verify`, never lane commands (A runs them).

## 8. Done-when, evidence and report

Done when criteria 1-8 hold. Report: commit ids, runner verdicts, sweep counts, scan result, trailer equality result, report-fold confirmation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
