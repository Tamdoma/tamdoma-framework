# Sub-brief: executor unit X1 — T0+T1 deletions + yield report

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7 (node_modules symlinked to the lane worktree; read-only; remove the symlink is NOT your job, never commit it).

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D3, D11, D15 govern this unit.

## 1. Goal

Execute the delete verdicts of every T0 and T1 file in the verdict tables, then write the A7 yield report. Files in scope (delete-verdict cases or whole files only): T0 `chrome-gate.test.ts`, `phase-close.test.ts`; T1 `verify-network.test.ts`, `prepare-briefs.test.ts`, `predeploy-dilutor-swap.test.ts`, `content-weaver-contract.test.ts`, `assemble-page.test.ts`, `finalize-network.test.ts`, `finding-records.test.ts`, `chrome-label-context.test.ts`, `writer-contract-context.test.ts`, `readable-outbound-links-e2e.test.ts`, `cross-site-copy-rule.test.ts`, `rebalance-dilutors.test.ts`, `recorded-fit-pages.test.ts`, `home-display.test.ts`, `display-copy-rule-context.test.ts`. You commit the deletions with script-generated `Test-Change:` trailers, then write and commit the yield report. T2 files are X2's — never touch them here.

## 2. Numbered acceptance criteria

1. RE-VERIFY before every deletion: the verdict table's case enumeration must match the live file. A stale row (case renamed, missing, or added since the audit) is a MISMATCH returned to A, never a blind deletion.
2. Re-verify every cited catcher still exists in the live tree. A broken citation is a mismatch, never a deletion.
3. Whole files whose every case is a delete verdict are removed with `git rm`. Surviving files have individual delete-verdict cases edited out; after each edited file run it green with `bun test --isolate ./<path>` and record that expect counts drop exactly by the removed cases (compare before/after output).
4. Never touch: the two protected files, `package.json`, fixture folders, T2 files, any file with no delete verdicts.
5. Order: T0 files first, then T1 files. One commit per cohesive batch is acceptable but T0 deletions must land in the first commit(s).
6. Trailers (D15): generate `Test-Change: <exact repo path> <code> — <short reason citation>` lines by ONE python script invocation reading the verdict tables, and append them to the final trailer block of each commit for exactly the test-classified paths that commit touches. Fixture paths are out of scope here (F1 owns them).
7. After the T0+T1 deletion commits: write the A7 yield report section into `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/report.md` (absolute path, never committed) — files and cases deleted, kept, fixed for the T0+T1 batch — and commit any committed-artifact part of it per A's instructions (report.md itself stays uncommitted; if it is already tracked by A's workflow, follow what exists).
8. Every evidentiary run through `akrogon run-check --name x1-<n> --`.

## 3. Read-first list

- The plan — D3 (tier membership), D11 (executor), D15 (trailers).
- ALL verdict tables under `implementation/verdicts/` — you execute across units for your tier set.
- The T0/T1 files themselves.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — trailer classification semantics.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Writes: deletions/edits in the T0/T1 files, commit(s) with trailers, the yield report section.
- Owned: the 17 files listed in section 1 (deletion surface only). Everything else is forbidden.
- Shared test resource: none.
- Chunks that must land first: all audit units and all objection units (O1-O6).
- Creation commit: 900f89b48a3950f2c28d9615a5d6a5a4f547be9d

## 5. Do-not, reasons and exceptions

- Do NOT delete T2 files or cases: X2 owns them; early deletion scrambles the yield report's batch boundary. Exception: none.
- Do NOT delete protected files or `package.json` lines: protected files are locked by A4 and runner verdicts belong to F1. Exception: none.
- Do NOT delete when the table is stale or the catcher is broken: a blind deletion destroys evidence the objection pass was meant to protect. Exception: none — return the mismatch.
- Do NOT hand-write trailers: A8 requires script generation. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit(s) once, so A's cherry-pick carries all the work.
- Standing exclusion: run every command unattended — no human waits, no poll/sleep loops, slow commands once in foreground with timeout above expected run time; re-express harness denials inside the same grant and identity, never around secrets/`.env`/grant rules; no permitted formulation ⇒ mismatch with denial verbatim; no env file paths on command lines. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because execution order and trailer integrity are the leaf's audit trail, blind deletion destroys evidence, and human-waiting commands never get answered; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the plan and every verdict table. Build the execution list: per file, the delete-verdict cases (or whole-file) restricted to your tier set. Note every reversed-to-KEEP row (objection pass) — those cases stay.
2. Re-verify inventories and catchers per criteria 1-2. Mismatches go back to A.
3. T0 files first: execute their deletions/edits, run each edited file green, commit with script-generated trailers.
4. T1 files: same. verify-network.test.ts gets both ranges' rows in one edit pass.
5. Write the A7 yield section into report.md per criterion 7.
6. Fill the report lines.

Advisory size: up to 17 files' deletions, under 90 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

- `bun test --isolate ./<path>` per edited surviving file.
- One python invocation for trailer generation (D15).
- `akrogon run-check --name x1-<n> --` for evidentiary runs.

## 8. Done-when, evidence and report

T0+T1 delete verdicts executed, edited files green with expect-count evidence, commits carry correct trailers, yield section written. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A notes at wave start (2026-12-05)

- Reversed rows read `code: KEEP | reason: (was <CODE>) ...`; they are KEEP and stay. Only rows whose code field is not KEEP are deletes.
- No file is a whole-file delete: every T0/T1 file keeps at least one case, so every deletion is a case edit-out.
- The yield report goes into report.md under a heading `## A7 — yield after first batch (T0+T1)`; append, never rewrite the existing sections. report.md is not committed; your commits carry only test-file edits.
- Where a deleted case was the last user of a test-local helper, import or fixture constant inside the same file, remove that now-dead local code in the same edit so the file stays lint/type clean; record each such removal.
