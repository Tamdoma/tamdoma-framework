# Unit brief X2: deletion executor for T2-U1, T2-U2, T2-U3, T2-U4

## 1. Goal

Carry out the objection-reviewed verdicts in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u1.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u2.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u3.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u4.md`: delete whole files whose every case has a delete verdict, remove single delete-verdict cases from surviving files, one commit with script-written `Test-Change:` trailers. Plan decisions D8, D11, D13 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 2. Acceptance criteria

1. Before any deletion, each file's live case list equals the verdict file's `- case:` lines. A difference is returned as a mismatch for that file, not deleted blind.
2. Before a `DUP`/`CAUGHT` delete, the cited catcher file and case still exist. A missing catcher is a mismatch.
3. Only rows whose final code is not `KEEP` are executed. Reversed rows stay.
4. Never touched: `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, `.claude/hooks/tests/unit-verdict-blocks.test.ts`, `.claude/workflow/scripts/lib/session-trace.ts`, `package.json`, `verify-on-demand.txt`, any fixture, any runner, any file not in your verdict files.
5. Whole-file delete: `git rm <path>`, and first `git grep -n <basename>` over the repo; any non-doc, non-history reader is a mismatch to return (A or F1 handles it). Partial: remove exactly the delete-verdict `test(` blocks plus imports and helpers only they used, and any comment (file header included) that describes only the removed cases is cut or narrowed to the cases that remain. Everything else stays byte-identical.
6. Each edited surviving file: `bun test --isolate ./<path> --reporter=junit --reporter-outfile=<tmp>` before and after, through run-check. After = before minus exactly the removed cases, no new failure.
7. One commit, message `test(lean-tests): hook-guard-test-audit X2 — delete audit-verdicted cases`. Stage everything, then run `python3 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/hgta-trailers.py X2 "audit verdict" /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u1.md /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u2.md /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u3.md /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u4.md` from the worktree and paste its output unchanged as the final trailer block. One unwrapped line per path.
8. You write no test and no case.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`: D8, D11, D13.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`: codes and catcher rule.
- Your verdict files whole, including objection and answer fields.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Files and ownership

You own deletion and edits of the test files listed in your verdict files, nothing else. Wave 5. Worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u14`, created at commit CREATED_AT.

## 5. Do-not, reasons and exceptions

- No delete of a protected file, a reversed row, a drifted file or a case with a missing catcher. Reason: A4 protection and the evidence chain. Exception: a revised brief from A.
- No fixture or runner deletion. Reason: F1 owns them, since other leaves' readers must be checked first. No exception.
- Never `git stash` (one stash shared by all worktrees). Set work aside with a WIP commit; before returning, `git reset --soft <creation commit>` and make the one returned commit.
- Unattended commands only (no human answers), no kills by pattern (other leaves' runs), no agents. A `run-check` printing `waiting for … land` is another leaf's lock: wait it out.
- Restated: reasons are protection, evidence chain, shared stash, unattended runs, other leaves; the only exception is a revised brief from A.

## 6. Ordered steps

1. List per file: whole delete, partial, or untouched. Check counts against the rows.
2. Check inventory and catchers (criteria 1-2). Record what you checked.
3. Baseline each file you will edit (junit).
4. Delete and edit file by file, running each edited file after its edit.
5. Stage, generate trailers, commit once.
6. Report.


Advisory size: under 4 turns per edited file plus 10.

## 7. Commands

From your worktree:
- `akrogon run-check --name x2-before-<short> -- bun test --isolate ./<path> --reporter=junit --reporter-outfile=$TMPDIR/x2-<short>-before.xml`
- `akrogon run-check --name x2-after-<short> -- bun test --isolate ./<path> --reporter=junit --reporter-outfile=$TMPDIR/x2-<short>-after.xml`
- Never `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

Changed files and reasons: <commit id; files deleted and edited with case counts>
Tests run: <check citations, before and after counts per edited file>
Known limitations: <mismatches, rows not executed and why>
Unverified criteria: <criterion and why, or none>

Plus counts: files whole-deleted, files edited, cases removed, rows skipped (reversed or mismatch).
