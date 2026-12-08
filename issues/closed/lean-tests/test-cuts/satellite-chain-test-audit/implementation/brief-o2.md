# Brief: satellite-chain-test-audit objection unit O2 — objections on U2 verdicts

## 1. Goal

Provide the second-agent objection (brief criterion A3) for every delete verdict and every all-keep batch in the U2 verdict table, written by a different agent than U2's auditor. Plan decision D8.

## 2. Numbered acceptance criteria

1. Every non-KEEP verdict row in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/implementation/verdicts/u2.md` gains `| objection: <text> | answer: <text>` appended to the row. Objection = your substantive challenge with evidence, or a concurrence line stating exactly what you verified (file, lines, git log, or a re-run command you ran). Answer = the resolution: evidence citation (history row, plant output, fresh re-run) upholding the verdict, or reversal.
2. Every all-keep file section in that table gains `- batch-objection: <text>` and `- batch-answer: <text>` lines challenging the weakest keep in the file.
3. A reversal edits the verdict row's code to KEEP with the objection as the recorded reason — reversed verdicts need no plant.
4. You edit ONLY the verdict table file (absolute path outside git). No worktree edits, no commits, no test runs beyond evidence-gathering re-runs you cite.
5. Rubber-stamping is a reviewable defect: every objection names what you read or ran. An objection that just says "looks fine" with no named evidence is invalid.

## 3. Read-first list

- The verdict table itself.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit/plan.md` — D4-D10.
- The test files named in the table (live, at `/home/ivan/.akrogon/worktrees/framework/satellite-chain-test-audit`) and the plant logs the rows cite (`akrogon log <path>`).

## 4. Change list and needed interfaces

Owned: objection/answer fields of `verdicts/u2.md` only. Worktree: your cwd is the leaf worktree (read-only for you). Nothing else.

## 5. Do-not, reasons and exceptions

- Never edit test files, package.json or fixtures — you are the objecting reader, not the executor. Exception: none.
- Never weaken a verdict just because it is inconvenient; challenge with evidence. Exception: none.
- Never run any `git stash` subcommand; you have no edits. Run commands unattended: no prompts, no poll loops, slow commands once in the foreground with timeout above expected duration. Never stop a process by pattern; use `akrogon stop-run <run-id>`. Keep command output through `akrogon run-check --name o2-<label> -- <cmd>`.
- If the table is malformed (missing rows, rows without required fields), that is a mismatch — return it, do not repair the table yourself. Exception: appending objection/answer/batch lines is your job, not a repair.
Restated: you only append objection fields because the auditor owns the verdicts; any structural problem returns as a mismatch.

## 6. Ordered steps

1. Read the whole table. List every non-KEEP row and every all-keep file.
2. Per delete verdict: read the test case in the live file, the cited catcher, the cited plant log; challenge: does the catcher really exercise the same defect? does the plant prove it? is the reason code right? For CAUGHT rows naming the spine, read the spine case.
3. Per all-keep file: pick the weakest keep (the case most likely redundant or unprovable), challenge it with what you read.
4. Fill answer fields: evidence citation upholding, or reversal to KEEP.
5. Verify completeness: every non-KEEP row has your fields; every all-keep section has batch lines.
Advisory size: one table, under 60 turns.

## 7. Commands

- `akrogon log <path>` for plant logs; `bun test --isolate ./<path> -t '<exact title>$'` only if you need a fresh evidence re-run (through `akrogon run-check`).
- Never `akrogon verify`.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Report: counts of objections raised/upheld/reversed, any mismatch.

Changed files and reasons: <paths and why — expected only verdicts/u2.md>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
