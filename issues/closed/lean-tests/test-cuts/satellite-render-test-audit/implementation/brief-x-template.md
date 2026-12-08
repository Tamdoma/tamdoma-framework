# Unit brief {X}: deletion executor for {covers}

## 1. Goal

Execute the objected delete verdicts for your batch's files: delete whole files whose every case is a delete verdict, edit surviving files removing individual delete-verdict cases, commit with script-generated `Test-Change` trailers. `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-render-test-audit`. Read `<leaf>/plan.md` D5, D8, D9, D14, D15 before starting.

Your batch: {covers} — the verdict tables are at `<leaf>/implementation/verdicts/{units}.md` (union of the audit units listed).

## 2. Numbered acceptance criteria

1. RE-VERIFY before deleting: for each file, enumerate live cases in your worktree and compare with the table's inventory. A file whose live cases drifted from the table (case added/renamed by a concurrent merge) is NOT deleted blind — return it as a mismatch item in your report and skip it.
2. Whole-file deletion ONLY when every case row in the table is a delete code AND carries `| objection:` + `| answer:` non-blank. A file with any KEEP row or any unobjected delete row is a partial-edit file or untouched. Rows whose verdict was reversed to KEEP by objection count as KEEP.
3. Partial edits: remove exactly the delete-verdict cases (with objection+answer) from surviving files — the `test(...)` blocks and any now-unused case-local helpers. Never touch KEEP cases. After each edited file: run it green (`bun test --isolate ./<path>`) and record the expect-count comparison: count drops exactly by the removed cases, all other output unchanged.
4. NEVER touch: the protected files (`.claude/skills/_shared/libraries/page-measure.test.ts`, `run-render-sites.test.ts`, `photo-carry.test.ts`, `photo-verdicts.test.ts`, `render-frozen-nav.test.ts`, `render-frozen-tight-list.test.ts`, `render-frozen-titles.test.ts`, `render-pinned-runtime.test.ts`, `frozen-contact-package.test.ts`, `record-expectations.test.ts`); `site-address-binding.test.ts`'s protected cases (the four named in plan D9 plus any row the auditor marked KEEP-by-protection); `package.json`; any fixture file; anything outside your batch's files.
5. Catcher re-verification (plan D14): before executing a DUP/CAUGHT delete, confirm the named catcher file still exists in your worktree. A broken citation is a mismatch item — skip that deletion, report it.
6. One commit on your worktree's detached HEAD containing all your deletions/edits, message `test(satellite-render-test-audit): {x} — delete audited cases (<n> files)` followed by the script-generated trailer block (section 5). Return the commit id.
{extra}

## 3. Read-first list

- `<leaf>/plan.md` — D5, D8, D9, D14, D15 and the A4/A8 proof sections.
- Your batch's verdict tables — the source of truth for what goes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- EDIT/DELETE: only your batch's test files, in your worktree `/home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-{wt}` created at commit `{commit}`; node_modules already symlinked. cd there for all commands.
- `akrogon run-check --name {x}-<label> -- <cmd>` wraps every test run you cite.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the test-path classification for trailers (read it once).

## 5. Trailer generation (binding, A8/D15)

Generate trailers by script, never by hand. Adapt this python one-liner for your batch: it reads your verdict tables, collects paths of files you deleted or edited, and emits one `Test-Change: <exact repo path> <CODE> — <short reason>` line per file (for whole-file deletes the dominant code; for partial edits `partial` is not a code — use the dominant case code with `cases` noted). Verify the emitted block covers exactly the files your diff touches: `git diff --name-only <creation-commit>..HEAD` vs the trailer path set must be equal. Paste the block mechanically as the final trailer block of your commit message.

## 6. Do-not, reasons and exceptions

- No fixture deletion, no package.json edits, no protected-file edits: those belong to F1 or are forbidden outright (plan D8/D9); exception: none — a fixture or script problem is a report item for F1.
- Never `git stash` any subcommand: worktrees share one stash. Replacement if you need to set work aside: you should not need to — commit incrementally on your detached HEAD and squash once at the end with `git reset --soft {commit}` then one final commit. No exception.
- Commands unattended: no prompts, no poll/sleep loops, slow commands once in foreground with adequate timeout; harness denials re-expressed in-grant; no env file paths on command lines. No exception.
- A red test after your edit that your edit did not cause (pre-existing or flake) is a mismatch/report item with the evidence, not something you fix by editing tests further. Exception: none.
- Return a mismatch with evidence instead of deleting something the tables don't clearly condemn. Exception is a revised brief from A.
Restating: these exclusions exist because deletion is irreversible in review cost and parallel workers share the repository; the only exception is an explicit revised brief from A.

## 7. Ordered steps

1. Read plan.md sections and your verdict tables fully. Build the deletion plan: whole-file deletes, partial edits, skipped (unobjected/keep/drift/broken-catcher) with reasons.
2. Re-verify inventories per file (criterion 1).
3. Execute whole-file deletes with `git rm`.
4. Execute partial edits file by file, running each edited file green after edit through run-check, recording expect counts.
5. Generate the trailer block by script; verify set equality with your diff.
6. Commit once; return the commit id.
7. Report per section 8 with `hc send` to terminal `t52d`.

Advisory size: {nfiles} files in batch — budget up to 90 minutes. Beyond that, mismatch with evidence.

## 8. Commands

- `cd /home/ivan/.akrogon/worktrees/framework/satellite-render-test-audit-{wt} && akrogon run-check --name {x}-edited-<short> -- bun test --isolate ./<path>` per edited file. Never `akrogon verify`.

## 8b. Done-when, evidence and report

Done when: deletions executed per criteria, edited files green, one commit with verified trailers. Report with `hc send` to `t52d`, filling:

Changed files and reasons: <paths deleted/edited and verdict codes>
Tests run: <commands and results as check citations>
Known limitations: <skipped items — drift, broken catchers, unobjected rows>
Unverified criteria: <criterion numbers and why, or none>

Plus: commit id; counts — files whole-deleted, files partially edited, cases removed, files skipped with one-line reasons.
