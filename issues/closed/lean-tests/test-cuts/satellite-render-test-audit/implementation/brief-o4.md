# Unit brief O4: objection pass over the T2-U5, T2-U6 and T2-U7 audit units (render-write/wording files, homepage-directions/design files, satellite-review-records/chrome-repeat unit)

## 1. Goal

You are the second agent (plan A3/D7). Object to every delete verdict and to every all-keep batch in the verdict tables of the T2-U5, T2-U6 and T2-U7 audit units (render-write/wording files, homepage-directions/design files, satellite-review-records/chrome-repeat unit), and record the answer, inside the SAME table files. Your independence is the point: you did not write these verdicts. `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit`. Read `<leaf>/plan.md` D5/D7 before starting.

Tables (absolute paths, write in place):

- `<leaf>/implementation/verdicts/t2-u5.md`
- `<leaf>/implementation/verdicts/t2-u6.md`
- `<leaf>/implementation/verdicts/t2-u7.md`

## 2. Numbered acceptance criteria

1. Every verdict row with a delete code (DUP, CAUGHT, TEXT, GONE, NOFAIL) in your covered tables carries `| objection: <text> | answer: <text>` appended on the same line, both non-blank.
2. Every file section whose rows are ALL KEEP carries `- batch-objection: <text>` and `- batch-answer: <text>` lines after its verdict rows.
3. Each objection names what you verified: the file lines you read, the git history row you checked, the plant log you opened with `akrogon log`, or a re-run command you executed. `objection: agree` with no evidence is rubber-stamping and fails this brief. A concurrence objection is fine when it says what you independently checked ("read the case body lines 40-88, the asserts are all framework-file wording pins; plant log shows candidate+catcher red").
4. The answer either cites the evidence that resolves the objection (history row, plant output, a fresh re-run you execute yourself) or REVERSES the verdict: edit the row's code to KEEP with the objection as the recorded reason, keeping the original code visible as `was-<CODE>` in the reason. Reversed verdicts need no plant.
5. You write and edit NOTHING except the objection/answer/batch fields inside the covered table files. Zero commits. No test or product edits anywhere.
6. Challenges must be substantive where substance exists: for CAUGHT/DUP deletes verify the named catcher really exercises the same defect (read both test bodies); for TEXT verify every assert is really a wording pin on framework files; for NOFAIL look for a reachable failure path the auditor missed; for risk rows verify the plant evidence covers the risk behavior, not just any behavior.

## 3. Read-first list

- `<leaf>/plan.md` — D4-D7, D9 (protected list), D14 (catcher stability).
- The covered verdict tables.
- `<leaf>/design.md` cut-rule section — the verdict semantics.
- For plant verification: `akrogon log <path>` reads cited logs; the logs live under `<leaf>/implementation/`.

## 4. Change list and needed interfaces

- WRITE: only the `| objection:` / `| answer:` fields and `- batch-objection:` / `- batch-answer:` lines in your covered tables.
- Your worktree is `/home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-u19` created at commit `e6e6ec18ec`; node_modules already symlinked. Use it only for reading test files and running re-runs — tables are absolute-path writes outside git.
- Re-runs go through `akrogon run-check --name o4-recheck-<n> -- <cmd>`.

## 5. Do-not, reasons and exceptions

- No edits outside the objection/answer fields: the tables are shared evidence and the audit rows are the first agent's voice; exception: a verdict reversal edits the row's code field per criterion 4, which is the objection process working as designed.
- Never `git stash` any subcommand: worktrees share one stash; no exception.
- Commands unattended: no prompts, no poll/sleep loops, slow commands once in foreground with adequate timeout; harness denials re-expressed inside the same grant, never around secrets; no env file paths on command lines. No exception.
- Return a mismatch with evidence instead of inventing scope; exception is a revised brief from A.
Restating: these exclusions exist because the tables are the leaf's evidence chain and parallel workers share the repository; the only exception is an explicit revised brief from A.

## 6. Ordered steps

1. Read plan.md D5/D7/D9/D14 and skim every covered table completely.
2. Per delete row: read the case body in the live test file, read the catcher relationship, open the cited plant log(s). Write the objection and answer on the row.
3. Per all-keep file: pick the weakest keep (the case most likely redundant), read it, challenge it; write batch lines.
4. Where evidence is missing or contradicts the verdict, reverse per criterion 4 — do not let a bad delete through politeness.
5. Self-check: every delete row has both fields, every all-keep file has both lines. Report per section 8 with `hc send` to terminal `t52d`.

Advisory size: 25 files across 3 tables (~40 delete rows expected) files of verdict rows — budget up to 75 minutes. Beyond that, mismatch with evidence.

## 7. Commands

- Re-runs only where your objection needs fresh evidence: `akrogon run-check --name o4-recheck-<n> -- bun test --isolate ./<path> [-t '<case substring>']` in your worktree. Never `akrogon verify`.

## 8. Done-when, evidence and report

Done when: criteria 1-6 satisfied across all covered tables. Report with `hc send` to `t52d`, filling:

Changed files and reasons: tables edited (list) and why — objections/answers only
Tests run: <re-run commands and results as check citations, or none needed>
Known limitations: <any row you could not fully verify>
Unverified criteria: <criterion numbers and why, or none>

Plus: counts — deletes concurred, deletes challenged-then-sustained, verdicts reversed, all-keep batches challenged; and a one-line note on any pattern (e.g. an auditor whose plants don't prove what they claim).

## 9. Unit-specific notes

- t2-u5 rests heavily on same-file catchers because the auditor found the spines assert zero rendered-output content — verify that claim directly in the spine/runner sources before sustaining DUP rows.
- t2-u6 has one NOFAIL verdict by substring-masking (the grid-split case stays green because its assertions match the corrupted output) — that is exactly the noise-assert class, verify.
- t2-u7 reports a pre-existing defect in run-fixture-network.ts --to-gate failing on pristine base — it does not affect verdicts but if any CAUGHT row's runner evidence depends on gate-phase steps, scrutinize it.
