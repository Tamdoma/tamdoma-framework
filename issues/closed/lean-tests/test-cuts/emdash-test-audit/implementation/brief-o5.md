# Unit brief O5: objection pass over T2-U6 + T2-U7 + T2-U8 + T2-U9

## 1. Goal

You are the SECOND AGENT the leaf's done-criterion A3 requires: adversarial review of the audit verdicts in `t2-u6.md`, `t2-u7.md`, `t2-u8.md`, `t2-u9.md`. You were not the auditor. Plan decision D7 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit`. Read `plan.md` sections D4-D8 first.

Your job: for EVERY delete verdict (codes DUP, CAUGHT, TEXT, GONE, NOFAIL) in your covered tables, record either a substantive objection with evidence or a concurrence line stating exactly what you verified. For EVERY all-keep file (a file whose verdicts are all KEEP), challenge the weakest keep. Rubber-stamping is a reviewable defect: each objection or concurrence names what you read or ran.

## 2. Numbered acceptance criteria

1. Every delete-verdict row in your covered tables gains `| objection: <text> | answer: <text>` appended to its verdict line (edit the table files in place at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit/implementation/verdicts/`).
2. Every all-keep file section gains one file-level line `- batch-objection: <text> | answer: <text>` after its verdict rows.
3. An objection is substantive when it attacks the verdict's weakest point: Does the plant actually prove the catcher? Is the "text check" claim true of EVERY assert? Does the GONE part really not exist? Is the NOFAIL claim actually impossible, or just unobserved? Is the catcher itself a delete candidate in another table (then the chain collapses — check the other tables)?
4. The answer cites evidence — the history row, the plant log content (read it with `akrogon log <path>`), or a fresh re-run you execute — or REVERSES the verdict: edit the row's code to KEEP and append `| reversed-by: objection` with the reason in the answer. Reversed verdicts need no plant.
5. A concurrence is one short line naming the verification, e.g. `concurred — read plant log, catcher red on same defect` or `concurred — all 4 asserts are wording pins on SKILL.md`. `concurred` alone with nothing verified is a defect.
6. You make zero git commits and edit nothing except the table files. You never weaken a verdict without evidence and never strengthen one either — your only edits are objection/answer fields, reversal annotations, and the batch-objection lines.
7. `| plant: deferred-cost` rows get special scrutiny: the deferral means the redundancy claim is UNPROVEN. Either run the plant yourself (the exact command is recorded in the row) or object to the delete: the answer then reverses the verdict to KEEP with reason `plant unproven`. Running a few deferred plants yourself is the preferred outcome where the cost is seconds-minutes; for heavy orchestration plants you may keep the deferral only when the defect logic is airtight, and you say why in the answer.

## 3. Read-first list

- `<leaf>/plan.md` — D4-D8.
- Your covered tables (below) — whole.
- The test files the tables verdict (in the worktree, repo-relative) — at minimum every file with a delete verdict; skim for all-keep files.
- `.claude/skills/dev-build-emdash/test/spine.test.ts` — the catcher most CAUGHT verdicts cite; verify it really covers what is claimed.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Interfaces

- `akrogon log <path>` reads cited plant/baseline logs. `akrogon run-check --name o5-<what> -- <cmd>` wraps any fresh run you make.
- Your worktree is a full checkout at the same commit the auditors used; test file paths in the tables are repo-relative.
- `bun test --isolate ./<path> -t '<pattern>'` for re-runs; `./` prefix mandatory.

## 5. Do-not

- Do NOT delete or edit any test file or product file. Do NOT edit plan.md, brief.md, design.md. Do NOT start other agents. Never `git stash`. No commits at all.
- Do NOT object pro-forma to everything (that is as worthless as concurring to everything): object where the evidence is weak, concur where it is strong.
- Do NOT reverse a verdict on taste. A reversal needs the evidence hole named.
- Unattended commands only: no prompts, no poll loops; slow commands run once in the foreground with the timeout above the expected run time. A harness denial is re-expressed inside the same grant, never routed around; if impossible, report it verbatim.
- Restating: your only write surface is the verdict tables' objection/answer fields; everything else is read or run.

## 6. Ordered steps

1. Read plan.md D4-D8 and all your covered tables whole.
2. Triage: list delete verdicts by evidence strength (plant-backed vs deferred-cost vs TEXT/GONE/NOFAIL without plant) and all-keep files.
3. Work the weak ones first: read the test case source, the cited catcher, the plant log. Object or concur with specifics.
4. Answer every objection — from the auditor's recorded evidence, or your own re-runs, or reverse the verdict.
5. Batch-objection lines for all-keep files.
6. Self-check: every delete row and every all-keep file has both fields non-empty.
7. Report per section 8.

Advisory size: about 39 files' tables, mostly small — budget up to 90 minutes. Beyond it, report what is done and what remains rather than rushing verdicts.

## 7. Commands

- Re-runs: `cd <your worktree> && akrogon run-check --name o5-rerun-<what> -- bun test --isolate ./<path> -t '<pattern>'`
- Nothing else; never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Report with `hc send`:

Changed files and reasons: <table files edited, counts of objections/concurrences/reversals>
Tests run: <re-runs with check citations, or none>
Known limitations: <rows you could not settle and why>
Unverified criteria: <or none>

Plus: the list of reversed verdicts (file, case, old code) — A needs it for the executor units.
