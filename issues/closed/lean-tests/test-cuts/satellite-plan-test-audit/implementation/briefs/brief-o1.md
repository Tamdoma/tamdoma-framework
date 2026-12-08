# Unit brief O1: objection pass — T1-U1 + T1-U2 (network-plan protected inventory, pool/provider builds)

## 1. Goal

A3 of the leaf brief: a second agent's objection to each delete verdict, and to each all-keep batch, recorded with its answer. You are that second agent — a different one than the auditors. Plan decision D7 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` (read it). Your input: the verdict tables `t1-u1.md` and `t1-u2.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/verdicts/`.

## 2. Acceptance criteria

1. Every verdict row with a delete code (DUP, CAUGHT, TEXT, GONE, NOFAIL) in your tables carries `| objection: <text>` and `| answer: <text>` appended on the same line, both non-blank.
2. Every file section whose rows are ALL keep verdicts (all-keep batch) carries one file-level objection+answer pair challenging the weakest keep, written as a `- objection: <text> | answer: <text>` line directly under that file's verdict rows.
3. Each objection names what you read: the file and lines, the git log evidence, the plant log, or a re-run command you executed. Rubber-stamping is a reviewable defect: "verified, agree" with no evidence named is not a concurrence.
4. Each answer either cites evidence (history row, plant output, fresh re-run) or reverses the verdict: the row's code is edited to KEEP and the objection is recorded as the reason. Reversed verdicts need no plant.
5. You write and edit nothing except those table fields. No test edits, no commits, no deletions.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/audit-common.md` — verdict codes, plant meaning, risk areas.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` — D7, D19.
- The verdict tables themselves, then the test files and product source behind the verdicts you challenge.

## 4. Files and ownership

You own ONLY the objection/answer fields of: `t1-u1.md` and `t1-u2.md`. You share no file with any running unit. Nothing of yours is committed. Wave: 5 (launched in wave 4). Commit A created your worktree at: e6e6ec18ec0797941731736245c6675730b4d8dc

## 5. Do-not, reasons and exceptions

- No edits anywhere except the table fields (reason: evidence integrity; exception: none).
- No git stash, no commits, no process kills by pattern, unattended commands only, no subagents — same standing rules as audit-common.md's do-not list, same reasons.
- A disagreement you cannot resolve by evidence is still recorded: objection states the doubt, answer states the evidence limit — never silently concur.

## 6. Ordered steps

1. Read the tables whole. Count delete rows and all-keep files per table.
2. For each delete verdict: read the test file region, the product source it exercises, the cited plant log (`akrogon log <path>`), the catcher. Challenge where the evidence is thin: plant proves nothing about this case, catcher doesn't exercise the same boundary, reason is circular ("duplicates X" where X tests something else), TEXT verdict on a file whose asserts include behavior checks, NOFAIL on a case that obviously can fail.
3. For each all-keep file: pick the weakest-looking keep (most scaffolding-like case) and challenge it the same way.
4. Where a challenge needs a cheap empirical check, run it: `akrogon run-check --name o1-obj-<n> -- bun test --isolate ./<path> [-t '<case>']` from your worktree.
5. Write objection/answer fields into the tables (absolute path edit).
6. Report per section 8.

Advisory size: ~220 rows across 4 files; network-plan rows are forced KEEP — your all-keep-file challenges apply per file there.

## 7. Commands

- Evidence re-runs: `cd <worktree> && akrogon run-check --name o1-obj-<n> -- bun test --isolate ./<path>`
- Never akrogon verify, never the suite.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold for every row/file of your tables. Report with hc send (heredoc form):

Changed files and reasons: <table paths edited, counts of objections/challenges/reversals>
Tests run: <any re-run citations, or none needed>
Known limitations: <rows you could not assess and why>
Unverified criteria: <criterion numbers and why, or none>

Plus: the count of verdicts reversed by your pass, per table.
