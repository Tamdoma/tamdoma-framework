# Unit brief X3: deletion executor — T2 second half (t2-u3, t2-u4, t2-u5 tables)

## 1. Goal

Execute the objection-reviewed verdicts: delete whole files whose every case is a delete verdict, edit surviving files removing individual delete-verdict cases, commit per unit with script-generated `Test-Change:` trailers. Plan decisions D8, D15, D19 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` (read it). Inputs: verdict tables `t2-u3.md`, `t2-u4.md` and `t2-u5.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/verdicts/`.

## 2. Acceptance criteria

1. Before ANY deletion you re-verify: the live file's case enumeration matches the table's inventory (`bun test` enumeration or source read). A mismatch means audit evidence is stale — return it as a mismatch for those rows instead of deleting blind.
2. Before executing a DUP/CAUGHT delete you re-verify the cited catcher still exists in the tree (D19). A broken citation is a mismatch, never a deletion.
3. Never touch: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (protected), `package.json`, any file not in your tables, any fixture file (fixtures are F1's sweep), anything outside the leaf's owned list. Verdict rows reversed to KEEP by objections are not executed.
4. Whole-file deletion: every case row of the file is a delete verdict → `git rm <path>`. Partial: edit the file removing exactly the delete-verdict cases (and now-unused imports/helpers they alone used), keeping everything else byte-identical.
5. After each file edit: `bun test --isolate ./<path>` green, with expect-count comparison — the count drops exactly by the removed cases' expects; output otherwise unchanged. For whole-file deletions: nothing to run, but confirm no OTHER test file references the deleted file (`git grep -l <basename> -- '*.test.ts'`).
6. ONE commit containing all your deletions/edits. Trailer generation by script (D15): write a python script that reads your verdict tables and emits one `Test-Change: <exact repo path> <CODE> — <short reason citation>` single line per deleted or edited test file (never wrapped — a wrapped trailer parses as nothing). Paste the generated block into the commit message's final trailer block exactly.
7. You edit no test except removing delete-verdict cases. You write no new test, no new case.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` — D8, D11, D12, D15, D19.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/audit-common.md` — verdict codes.
- Your verdict tables whole — including objection/answer fields.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Files and ownership

You own deletion/edit execution for the files verdicted in: `t2-u3.md`, `t2-u4.md` and `t2-u5.md`. You own nothing else. `package.json`, `verify-on-demand.txt`, fixtures: not yours. Wave: 7. Commit A created your worktree at: 376e54f30c3c7e87b66d47a2353c325aba26999a

## 5. Do-not, reasons and exceptions

- No deletion of a protected file or a reversed verdict (reason: A4 protection is absolute; exception: none).
- No deletion where inventory drifted or the catcher is gone — return mismatch instead (reason: evidence chain; exception: a revised brief from A).
- No fixture deletion even if the table says a fixture becomes orphaned — F1 owns the fixture sweep because cross-leaf readers must be re-checked globally (reason: shared-fixture rule; exception: none).
- No git stash (shared-stash corruption), no process kills by pattern, unattended commands only, no subagents, no commits beyond the one deletion commit. WIP state: commit it, then `git reset --soft <creation commit>` and recommit once before returning, so your return is exactly one commit.

## 6. Ordered steps

1. Read your tables; list whole-file deletes, partial edits, keeps. Cross-check total counts against table rows.
2. Re-verify inventory + catchers per file (criterion 1-2). Record what you verified.
3. Execute deletions/edits file by file, running each edited file's test green after its edit (criterion 5) through `akrogon run-check --name x3-exec-<file> -- bun test --isolate ./<path>`.
4. Generate trailers by script; commit once with them.
5. Report per section 8 with the commit id.

Advisory size: 32 files audited — the biggest executor unit; the e2e specs in t2-u5 need no test runs after deletion, but their reader-grep includes package.json script references (report them, do not edit package.json).

## 7. Commands

- Per edited file: `cd <worktree> && akrogon run-check --name x3-exec-<shortname> -- bun test --isolate ./<path>`
- Reader check for whole-file deletes: `git grep -l '<basename>' -- '*.test.ts' '*.ts' ':!deleted-file-itself'`
- Never akrogon verify, never the suite.

## 8. Done-when, evidence and report

Done when: all executable delete verdicts in your tables are executed or mismatched, the commit exists with correct trailers, edited files green. Report with hc send (heredoc):

Changed files and reasons: <commit id, files deleted/edited with counts>
Tests run: <check citations>
Known limitations: <mismatches, verdicts not executed and why>
Unverified criteria: <or none>

Plus: counts — files whole-deleted, files edited, cases removed, verdicts skipped (reversed/mismatch).
