# Unit brief F1: finalization — package.json lines, fixture sweep, runner dispositions, trailer verification

## 1. Goal

Finish the leaf after all deletion executors (X1, X2, X3) have landed. You own: `package.json` script-line edits, `.claude/hooks/tests/verify-on-demand.txt`, leaf-owned fixture orphan deletion with deletion runs, runner verdict consolidation, doc grep, size scan rerun, trailer coverage verification. `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit`. Read `<leaf>/plan.md` fully — D11, D12, D13, D15, D18 are your decisions.

Your worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-f1` created at the leaf head `1d574bcd69` (which includes the three executor deletion commits); node_modules already symlinked. cd there for all commands.

## 2. Numbered acceptance criteria

1. package.json edits per plan D12: (a) `test:render-satellite` is a directory scan — it is cut ONLY if every test file in `dev-render-satellite/test/` is deleted, which cannot happen (protected files survive) — so the line stays; record that reasoning. (b) `test:homepage-design` is an explicit file list — remove exactly the file tokens of deleted files; if all its files were deleted (impossible in practice — verify), the line and lane token go. (c) `test:audit-satellite-network:unit` is mixed-ownership — remove only the file tokens of deleted leaf files, never the line itself. (d) Before ANY token or line removal, grep tracked tests for the script name; a reader in another leaf's list means it stays (record the grep either way). (e) If files survive whose owning line is cut, add them to `.claude/hooks/tests/verify-on-demand.txt` — expected never; record either way.
2. Fixture orphan sweep per plan D11: for each leaf-owned fixture dir (`.claude/skills/dev-render-satellite/test/fixtures/` EXCEPT `renderer-expectations/` which is sweep-protected, `.claude/skills/design-satellite-homepage/test/fixtures/`, `.claude/skills/test-audit-satellite-network/test/fixtures/`, `.claude/skills/_shared/scripts/fixtures/`): fresh whole-repo `git grep` for each fixture file's referencing pattern plus the verdict tables determine orphans. For each deletion candidate: run every surviving tracked reader test file green BEFORE deletion (run-check), delete, run the same readers green AFTER (run-check), recorded. A fixture any surviving test reads stays. No trims beyond orphan deletion unless a trim is trivially safe (unused rows) — the before/after output+expect-count rule applies and is recorded as paste pairs.
3. Size scan rerun green over the four leaf-owned scopes (plan appendix one-liner), cited.
4. Runner verdict consolidation: collect every `## runner:` section from the verdict tables into your report (run-fixtures.ts, check-photo-relevance-rule.ts, record-expectations.ts) with their verdicts; survivors stay byte-identical — verify `git diff` over them is empty. Record the not-owned disposition recommendations (validators:verify-render-coverage-fixtures, test:satellite-fixture-network, test:renderer-sweep-gate) as notes only — no edits.
5. Doc grep per D18: grep `docs/`, the three skill folders' docs/kit files and `.claude/AREA.md` files for `test:render-satellite`, `test:homepage-design`, `test:audit-satellite-network`, and any runner name whose verdict was cut. Update only lines your edits actually made false; record the grep output either way.
6. Trailer verification per A8: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <base>..HEAD` set-compared against test-classified touched paths from `git diff --name-status <base>...HEAD` per akrogon `test-files.ts` semantics — must be exact set equality including YOUR OWN fixture deletions (fixture paths under `test/` segments need trailers in your commit too). Generate your own commit's trailers with the same script shape the executors used.
7. One commit with your package.json/fixture/doc edits and script-generated trailers. Return the commit id.
8. Final yield totals: compute from the verdict tables and final diff — files and cases deleted, kept, fixed, per batch (T1, T2) and total — into `<leaf>/implementation/yield-final.md`.

## 3. Read-first list

- `<leaf>/plan.md` — D11, D12, D13, D15, D18 and the A6/A8 proof sections.
- All verdict tables under `<leaf>/implementation/verdicts/` — for orphan judgment and runner rows.
- `<leaf>/implementation/yield.md` — X1's first-batch report.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — trailer classification.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- EDIT: `package.json` (tokens only per above), `.claude/hooks/tests/verify-on-demand.txt` (only if needed), doc lines proven false, fixture deletions, `<leaf>/implementation/yield-final.md` (absolute write outside git).
- NEVER touch: test case bodies, protected files, `renderers/`, runner script bytes, `fixture-network/` (shared), `unit-outcome/` (walk-control).
- `akrogon run-check --name f1-<label> -- <cmd>` wraps every cited run.

## 5. Do-not, reasons and exceptions

- No edits outside criteria 1-8: the audit units and executors are done — F1 is the only remaining writer; exception: none — anything bigger is a mismatch to A.
- Never `git stash` any subcommand: worktrees share one stash; commit incrementally and squash once at the end (`git reset --soft e6e6ec18ec` then one final commit) instead. No exception.
- Commands unattended: no prompts, no poll/sleep loops, slow commands once in foreground with adequate timeout; harness denials re-expressed in-grant; no env file paths. No exception.
- Return a mismatch with evidence instead of guessing; exception is a revised brief from A.
Restating: these exclusions exist because F1 touches shared wiring other leaves depend on; the only exception is an explicit revised brief from A.

## 6. Ordered steps

1. Read plan.md, all verdict tables, X1's yield.md. Inventory what executors actually deleted (`git diff --name-status <base>...HEAD`).
2. package.json edits per criterion 1 with the grep proofs.
3. Fixture orphan sweep per criterion 2 — this is your longest task; reader runs first.
4. Size scan, runner consolidation, doc grep.
5. Generate your trailers, verify set equality including executors' commits (criterion 6).
6. Commit once; return commit id.
7. Write yield-final.md; report per section 8 with `hc send` to terminal `t52d`.

Advisory size: 4 fixture dirs + wiring — budget up to 90 minutes. Beyond that, mismatch with evidence.

## 7. Commands

- Reader runs: `akrogon run-check --name f1-reader-<short>-<before|after> -- bun test --isolate ./<path>`
- Size scan: the plan appendix one-liner through run-check as `f1-size-scan`.
- Never `akrogon verify`.

## 8. Done-when, evidence and report

Done when: criteria 1-8 satisfied, one commit, yield-final.md written. Report with `hc send` to `t52d`, filling:

Changed files and reasons: <paths and why>
Tests run: <commands and results as check citations>
Known limitations: <fixtures kept despite orphan suspicion, anything unresolved>
Unverified criteria: <criterion numbers and why, or none>

Plus: commit id; orphan fixtures deleted per dir; package.json token edits made; runner verdict summary table; trailer verification result (set equality proof).
