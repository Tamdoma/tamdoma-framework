# Brief: X1 — deletion executor for the T0+T1 batch

## 1. Goal

Apply the finalized verdict tables (`t0-u1a.md` through `t0-u1d.md`, `t0-u2.md`, `t0-u3.md`, `t1-u1.md` through `t1-u6.md`) as actual deletions in your worktree, per plan D8. The objection pass is complete on these tables: delete rows survived challenge. You are the only unit editing these files — commit your work with scripted trailers.

## 2. Numbered acceptance criteria

1. Before deleting anything: re-verify that each verdict table's case enumeration matches the live file (plan D8) — extract the `test(` titles from the live source and compare to the table's `- case:` lines per file. A file whose enumeration no longer matches returns a mismatch for its stale rows instead of deleting blind (note it in your report and skip that file).
2. Delete whole files whose every case row carries a delete verdict (DUP/CAUGHT/TEXT/GONE/NOFAIL); edit surviving files removing exactly the delete-verdict cases (the `test(` block plus any helper only it used, when honestly dead). Never touch: the protected files (the three C-flagged deploy tests, factory-update `run-fixtures.ts`), any file with even one KEEP row beyond case-level edits, `package.json` (F1 owns it), any fixture file (F1 owns fixture bytes).
3. After editing each surviving file: run it green with `bun test --isolate ./<path>` recorded through `akrogon run-check`; the pass count drops exactly by the removed cases and the output is otherwise unchanged. Paste the before/after counts in your report.
4. Commits: one logical commit per file or small file group, each carrying a one-line `Test-Change:` trailer generated EXACTLY by the plan appendix "trailer generation script shape" (python heredoc, v1 for deletes-of-cases / v2 for file removals per the script's own logic — follow it literally). Never hand-write trailers; never make them multi-line.
5. Never-run files (smoke/real-cloudflare and anything live-reaching): deletion is applied when the verdict says so, without running them.

5b. After your commits land, write `{leaf}/implementation/yield.md` per plan D16: the yield totals with the exact plan-prescribed content (lines/cases removed per file, totals). This blocks X2/X3 — write it before finishing.
## 3. Read-first list

- Leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` — D8 (executor rules), D9 (protected), D13 trailer shape appendix, D15.
- The finalized verdict tables: `t0-u1a.md` through `t0-u1d.md`, `t0-u2.md`, `t0-u3.md`, `t1-u1.md` through `t1-u6.md` — including their objection/answer lines; a row whose objection reversed it to KEEP is a KEEP.
- The live files before editing each.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit and delete in your worktree only the files your batch owns. Files: exactly the files named in your batch tables — the protected ones (workers/pages deploy-core, redeploy-reconcile, network-deploy) are audit-only and never edited; realistically your edit surface is media-range plus the T1 files
- You own: the batch files. Shared test resource: shared helpers imported by files outside your batch — do not edit; a helper dead only because of your deletions stays (F1's orphan sweep handles fixture orphans, not code helpers). Consumed output: the verdict tables. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.

## 5. Do-not, reasons and exceptions

- Never edit protected files (plan D9 list verbatim). Exception: none.
- Never edit `package.json` or any fixture. Exception: none — F1 owns both.
- Never delete a case or file whose verdict row is KEEP or whose row is missing — absence of a verdict means KEEP. Exception: none.
- Do not delete to fix a red test — a file red before your edit is a mismatch back to A, not a deletion target. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Standing exclusion: never `git stash`; unattended commands forbidden; no process killing by pattern (`akrogon stop-run <run-id>`).
- Standing exclusion detail: slow verification runs go in the foreground with the tool timeout above expected run time; `bun test` paths carry the `./` prefix; child-process pass lines can hide under the agent env — when output looks thin, read the run-check log before concluding.

Restated: the reasons are deletion legitimacy and protection integrity; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Extract tables; build the deletion plan per file. (criterion 1)
2. Re-verify enumeration freshness per file. (criterion 1)
3. Delete/edit file by file; green run per edited file; record. (criteria 2, 3)
4. Commit with scripted trailers. (criterion 4)
5. Report with before/after counts per file and the commit list. 

Advisory size: 18 files in scope, protected ones untouched, under 50 turns.

## 7. Commands

- `bun test --isolate ./<path>` per edited file, each through `akrogon run-check --name x1-<n> -- <cmd>`. Timeouts generous (pages-deploy files can take minutes — 1200-2400s).

## 8. Done-when, evidence and report

Done when all deletions are applied and committed with correct trailers, every edited file is green with count-drops verified, and your report pastes: per-file before/after counts, the commit list, run-check citations, mismatches skipped. Kept output through `akrogon run-check`; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A revision (2026-12-05, resumed pass) — overrides earlier lines where they conflict

- Worktree and creation commit: the path and lane head A gives at launch (not 28b9329ceb).
- Tables: a verdict row is a delete only when its code is DUP/CAUGHT/TEXT/GONE/NOFAIL after the objection pass (objection fields sit at the end of the row as `| objection: … | answer: …`; a reversed row reads `code: KEEP`). X1's tables also include `t0-u2r.md`. Runner rows under `## runner:` sections are F1's, never yours.
- Loop variants: a case titled `<loop title> :: <variant>` is one entry of a `test.each`/loop array — remove that entry, not the whole loop.
- Trailers (plan D15, akrogon `src/test-files.ts` rule): each commit's final trailer block holds exactly one line per test-classified path it changes or deletes, `Test-Change: <exact repo path> <CODE> — <short reason citing verdicts/<unit>.md>`, where CODE lists the delete codes applied in that file (e.g. `DUP×2,TEXT×1`). Generate the block with one `python3` invocation reading the verdict tables and `git diff --cached --name-status`; paste it mechanically; never wrap a line. There is no "v1/v2" form.
- Before/after proof per edited surviving file: `bun test --isolate ./<path>` through `akrogon run-check` on the lane head before your edit and after it, pass count dropping exactly by the removed cases. A whole-file deletion needs no after-run; name the scriptline that listed it so F1 can drop the token.
- Never-run files (`smoke/real-cloudflare.test.ts`, `live/media-range-live.test.ts`) are deleted without running when the verdict says so; record that the file was on `.claude/hooks/tests/verify-on-demand.txt` (F1 edits that list).
- Ponytail is at `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- X1 yield (plan D16): after your commits, write `<leaf>/implementation/yield.md` with files and cases deleted, kept and fixed for the first batch (T0 rescued + T1 often-changed), computed from the tables and your diff. "Fixed" are the T0 cause-fix commits already on the lane: 8483835d04 (media-range), 370c0280e8 (pages lane timeout floor), c690412e7d (capture teardown).
