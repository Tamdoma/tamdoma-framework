# Brief: O1 — objection pass over the T0 tables (deploy-core ranges, redeploy-reconcile, media-range, network-deploy)

## 1. Goal

Perform the A3 objection pass (plan D7) over the verdict tables of the T0 tables (deploy-core ranges, redeploy-reconcile, media-range, network-deploy). You are a different agent than the auditors of these tables. Per delete verdict in your covered tables you record either a substantive challenge with evidence or a concurrence line stating what you verified; per all-keep batch (a file with zero delete verdicts) you challenge the weakest keep. Rubber-stamping is a reviewable defect.

## 2. Numbered acceptance criteria

1. For every verdict row with a delete-leaning code (DUP, CAUGHT, TEXT, GONE, NOFAIL) in your covered tables: read the case in the live source, read the auditor's cited evidence (catcher identity, plant run-check citations), then write in the same table file directly under the row an objection line `- objection: <challenge or concurrence>` and, after your own verification, the row carries or you add `- answer: <evidence or reversal>`. The protocol per plan D7: a substantive challenge names what you read or re-ran (file, lines, git log, or a fresh re-run command recorded through run-check); a concurrence states what you verified, never a bare agreement.
2. Per all-keep batch (each file with zero delete rows): challenge the weakest keep — the case whose keep reason is thinnest — by reading it and writing the objection/answer pair. Most of this batch is formal: the protected files carry only KEEP rows, so the delete-row work is whatever media-range verdicts exist; the all-keep batch challenges are the substance — deploy-core is protected but its weakest keeps still get challenged per the protocol (the answer will usually be the protection itself plus the case content, which is a legitimate answer).
3. Reversals: if your challenge defeats a delete verdict, edit the row to `code: KEEP` with the objection as the recorded reason in the reason field (append `| objection-reversal`). Reversed verdicts need no plant.
4. You write ONLY into the existing verdict table files at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/` — the objection/answer lines go into the same files; no copies anywhere. Nothing in any worktree is edited; you commit nothing.
5. Coverage is complete: every delete row in your covered tables carries your objection line, every all-keep file carries one batch challenge. Run the count: `grep -c "code: DUP\|code: CAUGHT\|code: TEXT\|code: GONE\|code: NOFAIL" <table>` vs `grep -c "^- objection:" <table>` per file and paste the numbers in your report.

## 3. Read-first list

- Leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` — D7 (the objection protocol), D6 (codes), D14 (catcher rules), D15/D8 (plant obligations).
- The verdict tables of your batch: `t0-u1a.md`, `t0-u1b.md`, `t0-u1c.md`, `t0-u1d.md`, `t0-u2.md`, `t0-u2r.md` (media-checker, media-range-live-harness), `t0-u3.md`
- The live test sources for every case you examine.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Write objection/answer lines into the existing table files only. Nothing else anywhere.
- Line format: `- objection: <text>` and `- answer: <text>` each on ONE line, no `|` characters needed but allowed in prose (they are not machine-parsed beyond existence).
- You own: the objection content of your batch's tables. Consumed output: the auditors' tables. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.

## 5. Do-not, reasons and exceptions

- Do not concur without verifying — a concurrence that names nothing read is rubber-stamping, a reviewable defect. Exception: none.
- Do not rewrite auditor rows other than reversal edits per criterion 3. Exception: none.
- No worktree edits, no commits, no test deletion — you are the challenge pass, not an executor. Exception: none.
- No live or paid runs (plan N6). Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Standing exclusion: never `git stash`; unattended commands forbidden (no waits on humans, no poll loops, foreground runs with adequate timeouts, no env file paths, undeclared values are mismatches); no process killing by pattern — `akrogon stop-run <run-id>`.

Restated: the reasons are verdict integrity and audit independence; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read the tables of your batch and the plan sections. (criterion 1)
2. For each delete row: read the case, verify the evidence, write the objection line; perform your own verification (often a re-read or a fresh targeted re-run through run-check); write the answer. (criteria 1, 2)
3. For each all-keep file: challenge the weakest keep. (criterion 2)
4. Coverage counts; report. (criterion 5)

Advisory size: 6 tables, mostly KEEP rows, under 40 turns.

## 7. Commands

Targeted re-runs only: `bun test --isolate ./<path> -t '<exact title>'` (`./` mandatory), each through `akrogon run-check --name o1-<n> -- <cmd>`.

## 8. Done-when, evidence and report

Done when coverage counts agree, every objection/answer pair is written, and your report pastes the per-table counts, the reversal list (if any), and your strongest challenges. Kept output through `akrogon run-check`; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A revision (2026-12-05, resumed pass) — overrides earlier lines where they conflict

- Record format is plan D5, which the A1 parser checks: the objection and answer are fields on the verdict row itself, appended to the end of that row's line as ` | objection: <text> | answer: <text>` (one line, no separate `- objection:` lines). Every non-KEEP row needs both. Per all-keep file section (zero non-KEEP rows), add two lines inside that file's section: `- batch-objection: <challenge of the weakest keep>` and `- batch-answer: <answer>`. Write `|` inside prose as `/`.
- Reversal: change the row's code to `KEEP`, keep the original reason text after `objection-reversal:` in the reason field, and still append the objection/answer fields.
- Runner rows live under `## runner: <path>` sections and use only KEEP/DUP/CAUGHT/TEXT/GONE/NOFAIL. If a covered table holds a runner row in a `## file:` section or with a code outside that set (t1-u2.md has `code: REMOVE` for `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`), move it to a `## runner:` section and settle its code as part of your objection: its package.json line `test:cf-domain-purchase:fixtures` is owned by hook-lane-test-audit (plan D12/D13), so a delete verdict stands only if the runner file can go without that line being edited here; otherwise reverse to KEEP naming the ownership.
- Coverage check to paste: run `python3 <parser>` is A's job; you paste per table `grep -c 'code: \(DUP\|CAUGHT\|TEXT\|GONE\|NOFAIL\)'` vs `grep -c '| objection: .* | answer: '`.
- Ponytail is at `/home/ivan/.claude/skills/implement-issue/ponytail.md`. You work from the worktree A names at launch (read-only use).
