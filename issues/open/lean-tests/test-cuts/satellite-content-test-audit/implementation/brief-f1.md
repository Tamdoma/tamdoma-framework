# Sub-brief: finalization unit F1 — runner verdicts, fixture sweep, rescan, trailers, report fold

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7 (node_modules symlinked to the lane worktree; read-only; never commit it).

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D12-D18 govern this unit.

## 1. Goal

Finish the leaf after X1/X2: record the runner verdicts (A6) for `test:satellite-content` and `test:drip-cadence`, execute any package.json consequence, sweep orphaned fixtures, rerun the 512 KB scan, verify trailer coverage, record helper orphans, grep docs, and fold the final yield totals into `implementation/report.md`.

## 2. Numbered acceptance criteria

1. Runner verdicts (D12): record a verdict row per line — `test:satellite-content` and `test:drip-cadence` — in `implementation/verdicts/runners.md` (absolute path, uncommitted) with the same codes as case verdicts, one-line reasons, and evidence from the audit tables. Expected per plan N3: `test:satellite-content` survives as written (it also scans three `_shared/libraries` files). For `test:drip-cadence`: judge from the audit tables whether the custom runners `run-fixture.ts`/`run-real-inputs.ts` and the directory scan survive. Survivors stay exactly as written — no rewriting.
2. Before any script line is cut: grep tracked tests for its name (a reader in another leaf's list means the line stays for verify-root-collapse) AND grep recording stamps (`meta.json`, `evidence.json`, `PROVENANCE.md` across the repo) for `run-fixture.ts`/`run-real-inputs.ts` as capture commands — a named runner stays (cut-rule correction D4). Only then edit `package.json` — a cut line's lane token goes with it. Verify `bun run framework:verify:rest-b` / `:rest-c` still parse (run `bun run` no-op or the lane's fastest member) after any edit.
3. Runner-file fate (D17): a `run-*` runner whose line is cut AND which no surviving test imports AND no stamp names is deleted with it; `direction-fixture.ts`, `live-plan-run.ts`, `page-brief-baseline-fixture.ts`, `run-in-process.ts` orphaned entirely by the deletions are recorded in the report (helpers imported by survivors stay).
4. Orphan-fixture sweep (D13): for fixture files orphaned BY THIS LEAF'S OWN DELETIONS in `write-satellite-content/test/fixtures/` and `write-satellite-publish-cadence/test/fixtures/` — EXCLUDING anything under `writer-handoff-no-layout-key/` (cross-read by a product script and another leaf's test, never deleted) — fresh whole-repo `git grep` shows no surviving reader, then delete, with a deletion run green before and after over every tracked test that reads the folder (through `akrogon run-check --name f1-fixture-<n> --`).
5. 512 KB rescan (D14): recreate the plan's appendix scan script under `$TMPDIR` and run `python3 size-scan.py real` — must print `SIZE SCAN CLEAN`; anything over is either trimmed per the brief's trim rule (reading cases' output and expect counts unchanged before/after, recorded) or reported to verify-root-collapse with its reader named.
6. Trailer verification (D15): `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <base>..HEAD` set-compared (one python invocation) against the executor-touched test-classified paths from `git diff --name-status <base>...HEAD` — exact set equality. The base is recorded by A at wave start.
7. Doc pass (D18): grep `.claude/skills/write-satellite-content/` docs (SKILL.md, kit/) and `.claude/skills/write-satellite-publish-cadence/` for any deleted path; correct false inventory statements in the same commit as any fixture deletion, else in one doc commit.
8. Final yield totals: files and cases deleted, kept, fixed across the whole leaf, folded into `implementation/report.md` with the verdict summaries per unit.
9. Every evidentiary run through `akrogon run-check --name f1-<n> --`; package.json edits commit with correct trailers if they touch test-classified paths (they don't — script lines are not test files, but fixture deletions are).

## 3. Read-first list

- The plan — D12-D18 and the A6/A8 proof sections.
- `implementation/verdicts/` — all tables incl. the audit evidence for runner verdicts.
- `package.json` verify lanes and the two script lines.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — trailer classification.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Writes: `runners.md` verdict table, possible `package.json` edit, fixture deletions, doc corrections, report fold.
- Owned: `package.json` owned script lines, the two fixture trees' orphans, report fold.
- Chunks that must land first: X1 and X2 complete.
- Creation commit: 971aa84d978a709f4a885a04d72fae211e9a5852

## 5. Do-not, reasons and exceptions

- Do NOT rewrite surviving runner lines: wiring 2a locks survivors as written. Exception: none.
- Do NOT delete `writer-handoff-no-layout-key/` fixture files or anything a surviving test reads: the cross-readers make them another leaf's surface. Exception: none.
- Do NOT cut a script line a tracked test asserts or a recording stamp names: the line stays for verify-root-collapse or the recording's lifetime. Exception: none.
- Do NOT trim fixtures beyond orphan deletion unless the brief's trim rule evidence (same output, same expect counts) is recorded. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand. To set work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit(s) once.
- Standing exclusion: run every command unattended — no human waits, no poll/sleep loops, slow commands once in foreground with timeout above expected run time; re-express harness denials inside the same grant and identity, never around secrets/`.env`/grant rules; no permitted formulation ⇒ mismatch with denial verbatim; no env file paths on command lines. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because survivors are locked, cross-leaf readers make deletion another leaf's call, trim evidence is the brief's own rule, and human-waiting commands never get answered; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the plan and all verdict tables. Write the runner verdicts (criterion 1).
2. Execute package.json consequences if any (criterion 2), with the grep evidence recorded.
3. Runner-file orphan check (criterion 3).
4. Fixture sweep with deletion runs (criterion 4).
5. 512 KB rescan (criterion 5).
6. Trailer verification (criterion 6) — a miss returns as a mismatch to A, never hand-edited trailers.
7. Doc grep and corrections (criterion 7).
8. Final yield fold into report.md (criterion 8).
9. Fill the report lines.

Advisory size: under 60 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

- `git grep`, `git log --format=%(trailers...)`, `git diff --name-status` for verification.
- `bun test --isolate ./<path>` for deletion runs over surviving readers.
- `akrogon run-check --name f1-<n> --` for evidentiary runs.

## 8. Done-when, evidence and report

Runner verdicts recorded, package.json consequences committed, orphan fixtures deleted with green deletion runs, scan clean, trailers exact, docs corrected, yield folded. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A notes at wave start (2026-12-05)

- Base for criterion 6: 4445b4bcc47df2290d6b272ee114ac7881db6fc8 (AKROGON_BASE). Lane commits since: 8502e707b8, 900f89b48a (A5 cause fixes), a98cb083c2, 6af3267111 (X1), 971aa84d97 (X2).
- X2 flagged possible orphans under `write-satellite-content/test/fixtures/bodies/review/` from the review-page-contracts deletions (paths in report.md, X2 section). Check every fixture file any deleted case read, not only those.
- A fixture deletion commit carries one script-generated `Test-Change:` trailer per deleted fixture path, citing the deleted case(s) and verdict that orphaned it.
- Append your results under `## F1 — finalization` in report.md; never rewrite other sections. Never run any `git stash` subcommand.
