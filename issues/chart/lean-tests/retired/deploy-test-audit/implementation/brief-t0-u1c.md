# Brief: T0-U1c — deploy-core cases 221-330 verdict table + rescue diagnosis notes

## 1. Goal

Produce the verdict-table section for the third case range of `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (plan D5, D5a, D9) AND the A5 rescue-diagnosis notes for the two rescued cases in this range (plan D10). The file is protected: every case is a mechanical KEEP row. You commit nothing; A applies the fixes you diagnose.

## 2. Numbered acceptance criteria

1. `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t0-u1c.md` exists with exactly one `## file: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts inventory: <n>` section, `<n>` being the count of cases inside source lines 7709-12553 (the 221st through 330th flat/nested `test(` tokens; loops count each generated variant, titled `<loop title> :: <variant>`).
2. The section carries `| resources: build server` (correct if wrong) and `| scriptline: test:cf-workers-deploy` header annotations, one `- case:` line per case, one `- verdict: <title> | code: KEEP | reason: protected (C): guards <outcome>` row per case. Read enough of each case to name its outcome honestly.
3. `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/rescue-notes-t0-u1c.md` exists with a per-case diagnosis of both rescued cases in your range:
   - `capture rejects naming a registered service worker and settles every handler` (line 10552) — rescued 3x, timeout-marked on the first-run leg twice.
   - `capture refuses a module worker that registers only with its options` (line 11058) — rescued 1x, timeout-marked once.
   Per case the note carries: (a) the failing mechanism hypothesis in one paragraph, traced through the actual harness code — what the settle bound is, what can make the first run slower or hungrier than the rerun (cold workerd cache, shim compile, port contention, parallel lane load), citing file and line; (b) a forced reproduction OR the written reasoning why the flake cannot be forced, with the recorded evidence — the rescue-pack rows are copied in below; (c) the smallest concrete fix, naming the exact file and lines A should edit (test, helper or product source), sized as a minimal diff.
4. Forced reproduction shape where you attempt it: copy the worktree into a scratch root with `rsync -a --exclude=node_modules --exclude=.git <worktree>/ /home/ivan/.akrogon/scratch-deploy-audit-t0-u1c/` plus a `node_modules` symlink, `git init` + one base commit there, then stress the named resource (parallel instances of the case, or an artificially tightened/loosened bound) and record the red output through `akrogon run-check`. All plant/stress runs strip or override `NODE_ENV` in the spawn env (lesson 2026-12-01). Every recorded run goes through `akrogon run-check --name rescue-u1c-<n> -- <cmd>`. If forced reproduction fails after honest attempts, the note records the attempts, their outputs, and the reasoning — this is an accepted outcome per plan D10.
5. You commit nothing anywhere. No edits in the worktree.

## 3. Read-first list

- The leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` decisions D4, D5, D5a, D9, D10, and implementation note 2026-12-05.
- `implementation/rescue-pack.md` in the leaf folder — the per-case rescue evidence. Copied rows for your cases:
  - `capture rejects naming a registered service worker and settles every handler`: rescued 3x — 2026-11-28 (timeout=yes), 2026-11-29 (timeout=yes), plus one earlier instance; first-run logs are gone (leaf migration), timeout metadata survives.
  - `capture refuses a module worker that registers only with its options`: rescued 1x — 2026-12-01 (timeout=yes); first-run log gone.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` lines 1-1101 (harness) and lines 7709-12553 (your range) — read fully; the capture settle-bound cases cluster around lines 10383-11642, read the whole cluster.
- The capture implementation the cases exercise — locate it via the harness's imports (search for `capture` in `.claude/skills/dev-cf-workers-deploy/scripts/` and the shared libraries).
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Write exactly two files, both by absolute path into the registered checkout: the verdict table and the rescue notes. Nothing else anywhere.
- Table format: identical to the machine-parsed shape — `## file: <repo path> inventory: <n>` header with annotations after the digits; `- case:` lines; `- verdict: <title> | code: KEEP | reason: <reason>` rows; verbatim titles (`|` in titles written verbatim in case lines, replaced by `/` in verdict rows). No batch-objection/answer lines.
- You own: those two files only. Shared test resource: none. Consumed output: none. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.
- Rescue-notes format: free markdown, but per case the three parts (a)(b)(c) of criterion 3 must be present and labeled.

## 5. Do-not, reasons and exceptions

- Do not edit, delete or commit anything in the worktree — no unit owns deploy-core exclusively; A applies fixes. Exception: none.
- Do not write verdict rows other than KEEP. Exception: none.
- Do not invent a fix you have not traced through the harness — a speculative fix is worse than a documented non-reproducible flake. Exception: none.
- Do not run the whole deploy-core file; targeted `-t '<exact title>'` invocations only, each recorded through run-check. Never wrap capture/browser-heavy promises in `expect().rejects` when probing (lesson 2026-11-21: inflation skews timing evidence). Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Standing exclusion: never `git stash` — shared across worktrees; use a second worktree of the base instead. WIP replacement: commit, then `git reset --soft <creation commit>` before returning (you have no commits in this unit).
- Standing exclusion: unattended commands — no human waits, no poll/sleep loops, slow commands run once in foreground with timeout above expected run time, denials re-expressed inside the same grant and identity, no env file paths on command lines, undeclared values are mismatches. No exception.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>`, report unkillable runs as stuck.

Restated: the reasons are protection integrity, evidence quality and shared-host safety; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read the harness and your range fully; read the capture cluster and the product capture implementation. (criteria 1-3)
2. Enumerate cases, write the verdict table. (criteria 1-2)
3. Trace the settle-bound mechanism for both rescued cases; write hypothesis (a) per case. (criterion 3a)
4. Attempt forced reproduction in the scratch root per criterion 4; record runs through run-check. (criterion 3b)
5. Write the fix recommendation (c) per case — exact file, lines, minimal diff shape. (criterion 3c)
6. Verify count agreement (rows == cases) and write your report. (criterion 5)

Advisory size: 2 files written, ~6,000 lines read, scratch reproductions, under 45 turns.

## 7. Commands

- Targeted case probes: `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '<exact title>'` (`./` mandatory), each through `akrogon run-check --name rescue-u1c-<n> -- <cmd>`.
- Scratch stress runs: same form inside the scratch root.

## 8. Done-when, evidence and report

Done when both files exist complete, the count check agrees, and your report pastes: inventory count, count-check output, per-case one-line diagnosis summaries with run-check citations for any reproduction runs, and the fix-need notes. Kept output goes through `akrogon run-check`; cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
