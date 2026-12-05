# Unit brief U1: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit/implementation/verdicts/u1.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

## 2. Acceptance criteria

1. The file exists and passes the audit-common self-check, apart from the objection fields the objection pass adds.
2. Every row has a valid code and one non-blank line of reason. Every delete row has `| regression:`. `DUP`/`CAUGHT` rows carry `catcher` and `plant`. Risk-area deletes carry `risk` and `plant`.
3. Each file was run once as a baseline through `akrogon run-check`. A file that fails at baseline has the failure recorded and diagnosed in its rows.
4. No test edited, nothing committed. Only your verdict file and your scratch are written.

## 3. Read-first list

- audit-common.md and plan.md above.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- The product source each file imports (follow its imports), and `.claude/hooks/tests/harness/`.
- `.claude/hooks/AREA.md`, `.claude/guides/testing.md`.

## 4. Files, ownership, ordering

Owned files, all under `.claude/hooks/tests/` with suffix `.test.ts`:

1. `fixture-weave-recorder-repair` (906 lines, protected R and C: `KEEP` rows only, each naming the outcome it guards)
2. `site-media-publisher` (1735)
3. `batch-lane-fixtures` (1122)
4. `finished-site-review` (1016)
5. `image-slot-assignment` (859)
6. `republish` (629)
7. `check-writing-pages` (579)
8. `heading-only-extraction` (412)
9. `recording-driver-inputs` (354)
10. `local-area-facts` (150)

You own no other path. Do not cite other units' unprotected files as catchers. Wave 1. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-lane-test-audit-u2`, created at commit 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4. Scratch root: `/home/ivan/.akrogon/scratch-hlta-u1`.

## 5. Do-not, reasons and exceptions

Exactly the audit-common do-not list: audit only, no edits, no commits, no stash, unattended commands, no kills by pattern, no agents, no `akrogon verify`. Exception: a revised brief from A only. Reasons: evidence integrity before objection review, shared stash, no human answers, other leaves' processes.

## 6. Ordered steps

1. Read audit-common.md, plan.md, each file whole and the product source it exercises.
2. Check `node_modules` in your worktree.
3. Baseline run per file: `akrogon run-check --name u1-base-<file short name> -- env -u NODE_ENV bun test --isolate ./.claude/hooks/tests/<file>.test.ts`.
4. Print inventories, write the skeleton.
5. History per file and per delete candidate (regression check).
6. Verdicts, then plants per the procedure.
7. Self-check, delete the scratch, report.

Advisory size: see the unit notes. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Baselines and plants as in step 3 and the audit-common plant procedure, all from your worktree through `akrogon run-check`. Never `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- This is the first batch (A7): the rescued file plus the nine files changed 5+ times in 30 days and never red. For each of the nine, read `git log`: is the churn product fixes (regression guards, keep) or test upkeep (weak tests)?
- Unit R1 fixes the rescued file's timeout cause in its own worktree beside you. You audit that file's cases as `KEEP` only. Your scratch is from committed HEAD, so it does not see R1's work.
- `site-media-publisher` and `republish` touch outside services and data: judge `risk:` per case.
- `finished-site-review` reads the assigned fixture folder `.claude/hooks/tests/fixtures/finished-site-review/` (transcripts over 512 KB). Unit F1 trims it later from your verdicts: for each case, note in the reason which recording files it reads when that is not obvious.
- `recording-driver-inputs` reads `fixtures/client-voice-spine/scripts/capture-website.ts`, a protected step-bench file. The test is not protected.
- Advisory size: 10 files, 7,762 lines (906 of them KEEP-only), under 60 turns.
