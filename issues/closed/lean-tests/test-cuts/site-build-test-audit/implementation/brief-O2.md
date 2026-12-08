# Worker brief O2 — objection pass on U3, U4, U5

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit` (read-only use; leaf HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8). No prerequisite chunks; consumes the finished audit tables of U3, U4, U5.

## 1. Goal

Done-criterion A3 of leaf `site-build-test-audit` (plan D7): a second agent's objection to each delete verdict and to each all-keep file in the verdict tables of U3, U4, U5, each recorded with its answer.

## 2. Acceptance criteria

1. In each covered table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/<U>.md`, every delete row (code DUP, CAUGHT, TEXT, GONE, NOFAIL) has a non-blank `| objection: <text> | answer: <text>` pair filled in place on the same line (the auditor left the fields empty).
2. Every `## file:` section with zero delete rows carries non-blank `- batch-objection: <text>` and `- batch-answer: <text>` lines (fill them if empty; challenge the weakest KEEP in that file).
3. Each objection names what you read (file:lines, git log range, plant log, or a re-run command with its `check <label>: <exit> <path>` line). Rubber-stamping is a defect.
4. Each answer cites evidence (history row, plant output, fresh re-run) or reverses the verdict: a reversed row is edited to `code: KEEP` with the objection as its reason, and its catcher/plant fields may stay as history. A reversal needs no plant.
5. A delete row whose catcher is outside the same file, same unit, a kept spine, or a C-protected file (`dev-build-astro/test/lighthouse-floor.test.ts`, `section-reader.test.ts`, `test-verify/test/site-capture-reuse.test.ts`) or a file the same unit verdicts KEEP violates plan D14; object and reverse it unless re-anchorable to an allowed catcher with plant evidence.
6. Runner sections: one objection line on each runner verdict that is a delete, and one on the weakest runner KEEP per table, added as `- runner-objection:` / `- runner-answer:` lines in that runner section.
7. The A1 parser at `/var/tmp/akr-1000/6855/36c26bca/a1parser.py` reports no "missing objection/answer" error for your tables: `python3 /var/tmp/akr-1000/6855/36c26bca/a1parser.py /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts` (errors for other units' tables are not yours).

## 3. Read-first list

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/../plan.md` D4-D7, D14 (binding codes, format, plant rule, catcher rule).
- Leaf design `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/../design.md` cut-rule section: whole cases judged, a test whose asserts are all text checks goes, a text assert inside a behavior test stays; standing-design: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a test guarding a real past regression stays.
- The covered tables and the test files and plant logs they cite (plant log paths are relative to `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/..`; read them with `akrogon log <path>` or cat).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Only the covered tables change: objection/answer fields and batch/runner objection lines. Nothing in any git worktree changes. Format per plan D5: rows stay single lines; `|` inside your text is replaced by `/`.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit anything in any worktree: this unit records judgments only. No exception.
- Never edit tables you do not cover: sibling objection workers own them. No exception.
- Never `git stash`: all worktrees share one stash. No exception.
- Never `pkill`/`killall`/pattern-kill; stop runs with `akrogon stop-run <run-id>`.
- Re-runs that need a planted defect go in a scratch copy `/home/ivan/.akrogon/scratch-sbta-O2/` (rsync the leaf worktree excluding node_modules and .git, symlink node_modules, git init + base commit), never the leaf worktree. `bun test --isolate ./<path>` needs the `./` prefix; strip NODE_ENV for build spawns.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with adequate timeout; a harness denial is re-expressed in-grant or returned as a mismatch with the denial text verbatim; no env file paths on command lines.
- A format or scope conflict is a mismatch returned with evidence; exception: a revised brief from A.
Reasons restated: records only, sibling ownership, shared stash, host-wide kills, unattended runs.

## 6. Ordered steps

1. Read plan D4-D7, D14 and the cut-rule lines above.
2. Per covered table: per delete row, read the case, its catcher and the plant log; object with the strongest real argument (regression history via `git log -S`/`git log --follow`, unique assertion the catcher lacks, plant that does not really exercise the deleted case); answer or reverse.
3. Per all-keep file: challenge the weakest KEEP; answer.
4. Runner objections.
5. Run the parser (criterion 7).

Advisory size: under ~40 turns.

## 7. Commands

`python3 /var/tmp/akr-1000/6855/36c26bca/a1parser.py /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts`; `bun test --isolate ./<path>` in scratch only; `akrogon run-check --name obj-O2-<x> -- <cmd>` for any kept run.

## 8. Done-when, evidence and report

Report: per table, counts of objections, reversals, batch objections; any reversal listed with its row.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
