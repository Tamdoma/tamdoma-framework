# Sub-brief: executor unit X2 — T2 deletions

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7 (node_modules symlinked to the lane worktree; read-only; never commit it).

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D3, D11, D15 govern this unit.

## 1. Goal

Execute the delete verdicts of every T2 file in the verdict tables — the 21 files NOT in X1's tier list (all files of the design's 38 minus the T0/T1 seventeen): `batch-admission.test.ts`, `batch-sentinel-instruction.test.ts` (PROTECTED — never touched, its rows are all KEEP anyway), `category-total-credit.test.ts`, `contact-no-reply.test.ts`, `content-batch-contract.test.ts`, `content-batch-negative.test.ts`, `content-batch-schemas.test.ts`, `dedupe-chrome.test.ts`, `dilutor-opener-select.test.ts`, `direction-gate.test.ts`, `direction-instructions.test.ts` (PROTECTED — never touched), `expected-work.test.ts`, `no-test-respawn.test.ts`, `page-kind-brief-fields.test.ts`, `prepare-briefs-live-plan.test.ts`, `ranking-label-contract.test.ts`, `review-page-contracts.test.ts`, `update-units.test.ts`, `writer-handoff-no-layout-key.test.ts`, plus the cadence pair `write-satellite-publish-cadence/test/proposal-boundary.test.ts` and `recorded-cadence-chain.test.ts`. You commit the deletions with script-generated `Test-Change:` trailers. X1's T0/T1 batch and yield report already landed — never touch T0/T1 files or report.md.

## 2. Numbered acceptance criteria

1. RE-VERIFY before every deletion: the verdict table's case enumeration must match the live file. A stale row (case renamed, missing, or added since the audit) is a MISMATCH returned to A, never a blind deletion.
2. Re-verify every cited catcher still exists in the live tree AT YOUR HEAD (after X1 landed — X1 may itself have deleted cases other verdicts cited; those rows were invalidly chained and you MUST return them as mismatches rather than delete). A broken citation is a mismatch, never a deletion.
3. Whole files whose every case is a delete verdict are removed with `git rm`. Surviving files have individual delete-verdict cases edited out; after each edited file run it green with `bun test --isolate ./<path>` and record that expect counts drop exactly by the removed cases (compare before/after output).
4. Never touch: the two protected files, `package.json`, fixture folders, T2 files, any file with no delete verdicts.
5. Order: any order within your set; one commit per cohesive batch is acceptable.
6. Trailers (D15): generate `Test-Change: <exact repo path> <code> — <short reason citation>` lines by ONE python script invocation reading the verdict tables, and append them to the final trailer block of each commit for exactly the test-classified paths that commit touches. Fixture paths are out of scope here (F1 owns them).
7. After your deletion commits: append your batch's yield numbers (files and cases deleted, kept) as a short addendum in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/report.md` (absolute path, never committed) under the yield report's T2 line if present, else as a clearly marked T2 section.
8. Every evidentiary run through `akrogon run-check --name x2-<n> --`.

## 3. Read-first list

- The plan — D3 (tier membership), D11 (executor), D15 (trailers).
- ALL verdict tables under `implementation/verdicts/` — you execute across units for your tier set.
- The T0/T1 files themselves.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — trailer classification semantics.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Writes: deletions/edits in the T0/T1 files, commit(s) with trailers, the yield report section.
- Owned: the T2 files listed in section 1 (deletion surface only; protected files never edited). Everything else is forbidden.
- Shared test resource: none.
- Chunks that must land first: all audit units and all objection units (O1-O6).
- Creation commit: 6af3267111ef098090c91be0f9ef756afa14a3ec

## 5. Do-not, reasons and exceptions

- Do NOT delete T0/T1 files or cases: X1 already owns them; double execution corrupts the record. Exception: none.
- Do NOT delete protected files or `package.json` lines: protected files are locked by A4 and runner verdicts belong to F1. Exception: none.
- Do NOT delete when the table is stale or the catcher is broken: a blind deletion destroys evidence the objection pass was meant to protect. Exception: none — return the mismatch.
- Do NOT hand-write trailers: A8 requires script generation. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit(s) once, so A's cherry-pick carries all the work.
- Standing exclusion: run every command unattended — no human waits, no poll/sleep loops, slow commands once in foreground with timeout above expected run time; re-express harness denials inside the same grant and identity, never around secrets/`.env`/grant rules; no permitted formulation ⇒ mismatch with denial verbatim; no env file paths on command lines. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because execution order and trailer integrity are the leaf's audit trail, blind deletion destroys evidence, and human-waiting commands never get answered; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the plan and every verdict table. Build the execution list: per file, the delete-verdict cases (or whole-file) in your tier set. Note every reversed-to-KEEP row — those cases stay.
2. Re-verify inventories and catchers per criteria 1-2. Mismatches go back to A.
3. Execute deletions/edits, running each edited file green after, committing with script-generated trailers.
4. Append your T2 yield addendum to report.md per criterion 7.
5. Fill the report lines.

Advisory size: up to 21 files' deletions, under 90 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

- `bun test --isolate ./<path>` per edited surviving file.
- One python invocation for trailer generation (D15).
- `akrogon run-check --name x2-<n> --` for evidentiary runs.

## 8. Done-when, evidence and report

T2 delete verdicts executed, edited files green with expect-count evidence, commits carry correct trailers, T2 yield addendum written. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A notes at wave start (2026-12-05)

- X1 landed on the lane as a98cb083c2 (T0) and 6af3267111 (T1); the A7 yield section is in report.md. X1's trailer script is at implementation/x1-trailers.py; reuse it (one invocation) for your trailers.
- Reversed rows read `code: KEEP | reason: (was <CODE>) ...`; they are KEEP and stay. Only rows whose code field is not KEEP are deletes. No T2 file is a whole-file delete.
- Where a deleted case was the last user of a test-local helper, import or constant in the same file, remove that dead local code in the same edit and record it. Remove shared parameter-table rows only, never a kept row.
- Append your yield numbers under `## X2 — T2 deletions` in report.md; never rewrite other sections. Never run any `git stash` subcommand, including `git stash list`.
