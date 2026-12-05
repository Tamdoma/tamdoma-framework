# Brief: T0-U2 — pages-deploy redeploy-reconcile + workers-deploy media-range (audit, deletes, fixes, commits)

## 1. Goal

Audit `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (R6 rescued, protected C-flag) and `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (R1 rescued, unprotected), produce their verdict-table sections, and land the A5 cause fixes for the rescued cases in both files. This unit OWNS both files exclusively (they share no other unit) — you commit in your worktree.

## 2. Numbered acceptance criteria

1. `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t0-u2.md` exists with one `## file:` section per file, correct inventory counts (redeploy-reconcile 33 cases at line count 1,337; media-range enumerated from live source — the design says 16 cases/459 lines), header annotations `| resources: build server` corrected per your read and `| scriptline: test:cf-pages-deploy` / `| scriptline: test:cf-workers-deploy` respectively, one `- case:` line and one `- verdict:` row per case.
2. redeploy-reconcile is protected: every row is `code: KEEP` with reason `protected (C): guards <outcome>` — but you still read every case, because the A5 rescue work needs it.
3. media-range is unprotected and audited for real: rows may be KEEP, DUP (with `| catcher:` naming the exact test that fails on a planted revert), CAUGHT, TEXT, GONE or NOFAIL per plan D6. A DUP row is only allowed after you demonstrated the catcher by planting the defect in a scratch copy and recording the red output through run-check — plan D15 scratch shape: `rsync -a --exclude=node_modules --exclude=.git` of the worktree into `/home/ivan/.akrogon/scratch-deploy-audit-t0-u2/` plus a node_modules symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` on every recorded run there.
4. A5 cause fixes for rescued cases in BOTH files, per plan D10:
   - redeploy-reconcile rescued cases (rescue-pack): `post-step crashes rerun the remaining finishing steps with no second deploy` 2x (timeout=yes once), `cleanup after a changed dist validates the missing snapshot on the next run` 1x, `first-publication holder cleanup with no cycle history does not enter deploy prep` 1x, `kill after versions deploy reconciles the receipt with no second upload or deploy` 1x (timeout=yes), `kill between upload and deploy returns to prior state and deploys once` 1x (timeout=yes).
   - media-range: `serveMediaRange streams a late window and cancels the source before it ends` 1x.
   Per case: read the failing harness mechanism end to end, write the cause hypothesis, attempt a forced reproduction in the scratch copy (stress the resource; strip/override NODE_ENV in spawn env), record runs through `akrogon run-check --name rescue-u2-<n> -- <cmd>`. If the flake cannot be forced after honest attempts, record the attempts and reasoning — accepted outcome per plan D10. Then apply the minimal fix (test, helper or product source as the cause dictates), re-verify green, and commit. Every commit carrying a test edit or test deletion gets a one-line `Test-Change: v1|v2 N tests <file>` trailer generated exactly by the appendix "trailer generation script shape" of the plan; no hand-writing. If the commit is product-only, no trailer. Multiple logical fixes may land as separate commits.
5. You do NOT apply deletions: verdicts and plant evidence only. Deletion application happens in the executor wave (X1) after the objection pass finalizes the tables — the brief lifecycle depends on verdicts being reversible until then. Your worktree commits are cause fixes only.
6. Green verification run: after your cause-fix commits, run `bun test --isolate` on media-range green and record through run-check. Protected-file rule for your pair: redeploy-reconcile gets NO edits whatever your diagnosis finds — its cause fixes are confined to shared helpers or product sources outside the protected test file (its A4 protection is byte-unchanged; the protection list in plan D9/D10 covers test files and `run-fixtures.ts`, not product sources). If a rescue cause genuinely lives inside the protected test file's own body, do not edit it: write the evidence in your report as a note for A instead.
7. You may NOT touch: deploy-core.test.ts in either skill, network-deploy.test.ts, any other unit's files, package.json, fixtures, `_helpers` shared modules used by files outside your two (if a shared-helper edit is the real fix, make it and name every consumer you checked in the commit message or report).

## 3. Read-first list

- Leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` — all of D4-D21 relevant to deletion work: D4 (verdicts), D5 (this unit), D6 (codes), D8/D9 (obligations/protected), D10 (rescue), D13 (trailer), D15 (plants).
- `implementation/rescue-pack.md` in the leaf folder.
- Both test files fully, plus the harnesses they build on: media-range boots real miniflare workers at module top — read its boot region and `_shared/libraries/fixture-install/index.mjs` usage before judging anything.
- The product sources the tests exercise: `serveMediaRange` (in the upload kit or renderer worker sources — follow the imports) and the pages-deploy finishing-step machinery.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t0-u2.md` by absolute path (outside any git tree — correct and intended).
- Edit and commit in your worktree: cause fixes ONLY (media-range product sources, shared helpers, product sources for the redeploy-reconcile rescues). Never media-range.test.ts deletions — the executor wave applies those from the finalized table.
- You own: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`, the verdict table file, and the fix surface the diagnosis lands on. Shared test resource: none beyond what criterion 7 names. Consumed output: none. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.
- Trailer script: appendix 4 of the plan — use exactly that shape; one line only; never hand-write.

## 5. Do-not, reasons and exceptions

- Never edit redeploy-reconcile.test.ts — it is protected byte-for-byte. Exception: none; a cause that truly lives in it goes to your report.
- No live or paid runs: never run scripts or tests that hit Cloudflare, DataForSEO or any outside service (plan N6, design A6) — the `live` directories and any lane requiring secrets are off limits. Exception: none.
- Do not mark a risk-area negative (destructive deploy protection, account mismatch) for deletion without the planted-proof protocol — and note: if the audit somehow wants to delete from media-range, only deletion shapes listed in plan D8 apply. Exception: none.
- No broad refactors, no unrequested improvements, no fixture edits (F1 owns fixture byte sizes). Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing it.
- Standing exclusion: never `git stash` — shared across worktrees; to check base behavior use a second worktree of the base. WIP replacement: commit, then `git reset --soft <creation commit>` and make the unit's returned commit(s) before returning.
- Standing exclusion: unattended commands — no human waits, no poll/sleep loops, slow runs once in foreground with timeout above expected run time, denials re-expressed inside the same grant and identity, no env file paths on command lines, undeclared values are mismatches. No exception.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>`, report unkillable runs as stuck.
- media-range boots workers at module scope — any run of the file must complete or time out as a whole; do not leave miniflare processes behind (check `ps` for stray workerd after your runs and stop your own by pid if any survive).

Restated: the reasons are protection integrity, deletion legitimacy and shared-host safety; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read both files and their harnesses fully. Enumerate inventories. (criteria 1, 2)
2. Write the verdict tables — redeploy-reconcile mechanical KEEP rows with honest outcome reasons; media-range real verdicts. (criteria 2, 3)
3. Diagnose the six rescued cases; forced reproduction attempts in scratch; fix causes minimally; re-verify; commit with trailers. (criterion 4)
4. Green verification run of media-range recorded. (criterion 6)
5. Final check: `git log` in your worktree shows your commits with correct trailers; `git status` clean except intended changes; write the report. (criterion 7)

Advisory size: two files audited (~1,800 lines), six diagnoses, several commits, under 60 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (long — minutes; run once in foreground with timeout 2400)
- `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (timeout 900)
- Targeted `-t '<exact title>'` forms of both for single-case work. `./` prefix mandatory everywhere. Every recorded run through `akrogon run-check --name <label> -- <cmd>`.
- Scratch copies run the same commands from `/home/ivan/.akrogon/scratch-deploy-audit-t0-u2/` with `AKROGON_BASE=HEAD`.

## 8. Done-when, evidence and report

Done when the verdict tables exist complete, the fixes are committed with trailers, the green verification run is recorded, and your report pastes: inventory counts, per-case one-line diagnosis summaries with run-check citations, the commit list, the green-run citation, and any notes for A. Kept output goes through `akrogon run-check`; cite `check <label>: <exit> <path>` lines; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
