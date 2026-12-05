# Unit brief R1: rescued files, cause fixes and verdicts

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md` (verdict rules, record format, plant procedure, lessons, do-not list, environment, report). It is part of this brief, except where this brief grants R1 edits. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`, decisions D9 and D10.

## 1. Goal

Brief criterion A5: each rescued file is handled first. Its rescued case is either deleted under A2 or its cause is named and fixed in the owning test, helper or product source, with the failure shown under the forced cause and gone after. Also write verdicts for every case of both files (A1) in `<leaf>/implementation/verdicts/r1.md`.

## 2. Acceptance criteria

1. `unit-verdict-blocks.test.ts`, case `T-H: an excused gate arm passes without a unit defect; the same completion with a unit defect blocks UNIT_OUTCOMES` (9 rescues in `akrogon flaky`, last 2026-11-25): the cause is named. A temporary edit that makes that cause certain turns `T-H` red (run-check log). After the fix, the same forced condition leaves `T-H` green (run-check log). The fix is in the owning test, `.claude/hooks/tests/harness/*`, or product source. No delete verdict for any case of this file: all 9 rows `KEEP` (protected, walk-control subject), and the `T-H` row carries `| fix: <cause one-liner>`.
2. `git-ops.test.ts`, case `gitStageFiles: timeoutMs is honored and failures never throw` (1 rescue, 2026-11-29): either a cause fix proven the same way as criterion 1, or a delete under A2 with `risk: data loss` and a plant where the candidate and a named catcher go red. The other 10 cases get normal verdicts per audit-common (you may verdict deletes for them; executors delete later, not you).
3. The fix does not just widen a timeout, retry or sleep without a named cause (flaky 1a: retries hide failures; lesson 2026-12-05: a widened timeout through a property the callee never reads passes every check).
4. `r1.md` passes the audit-common self-check apart from objection fields.
5. One returned commit in your worktree with exactly the cause-fix edits, message `fix(hook-guard-test-audit): R1 A5 cause fix — <short cause>`. Its final trailer block holds one `Test-Change: <exact path> A5 cause fix — <one line cause>` line per changed path under `.claude/hooks/tests/` (or any path with a `test`, `tests` or `fixtures` segment or a `.test.` basename), each on one unwrapped line.

## 3. Read-first list

- `.claude/hooks/tests/unit-verdict-blocks.test.ts` whole (`T-H` at lines 383-430), `.claude/hooks/tests/git-ops.test.ts` whole.
- `.claude/hooks/tests/harness/temp-project-root.ts`, `harness/index.ts`.
- Product code `T-H` drives: `.claude/hooks/infrastructure/verification-gates.ts`, `residue-triage.ts`, `hook-state.ts`, `git-config.ts`, `skill-registry.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/pretool/declared-output-window.ts`.
- `git-ops` product source (find it from the test's imports).
- `issues` rescue rows: `grep 'T-H: an excused' /home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl` gives the 9 rescue runs (dates, leaves, and which slow tests ran beside it). The failure logs those rows name no longer exist.
- `package.json` `hooks:selftest`: it runs the hooks dir with `--isolate --parallel=8 --timeout=30000`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list, ownership, ordering

You own: `.claude/hooks/tests/unit-verdict-blocks.test.ts` (cause-fix lines only), `.claude/hooks/tests/git-ops.test.ts` (cause-fix lines only), and the helper or product lines the fix needs. Never `session-trace.ts`, never `validate-yaml-frontmatter.test.ts`, never `package.json`. If the fix needs a product file other leaves' tests depend on, grep every caller and run their test files (lesson 2026-11-12: grep a changed function across all `*.test.ts` and run every hit). Wave 1, beside audit units T1-U1 and T2-U1 (they never edit). Worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u1`, created at commit 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4.

## 5. Do-not, reasons and exceptions

- The audit-common do-not list applies, except that you may edit and commit the cause-fix lines above. Reason: A5 needs a real fix; everything else waits for objection review.
- Do not write a new test or a new case, and do not change an assertion's expectation unless the expectation itself is the cause and real source contradicts it (then cite it in the trailer). Reason: tests are locked after planning.
- No retry, sleep or timeout widening as the fix. Reason: flaky 1a.
- Never any `git stash`. To set work aside commit a WIP commit; before returning, `git reset --soft <creation commit>` and make the one returned commit. Reason: one stash is shared by every worktree.
- Unattended commands only, no kills by pattern, no agents (audit-common reasons).
- If you cannot find or force the cause within your budget, do not guess a fix. Return what you tried, with logs. A records it as an open limitation. Exception for all of the above: a revised brief from A.

## 6. Ordered steps

1. Read the files and product code. List the shared state `T-H` touches: triage store, gate config, hook-state caches, cwd, env, git repo in the temp root, timing.
2. Reproduce. Try `akrogon run-check --name r1-th-solo -- bun test --isolate ./.claude/hooks/tests/unit-verdict-blocks.test.ts -t 'T-H'`, then under parallel load like `hooks:selftest` (for example the full selftest command from `package.json`, run once, foreground, timeout 20 minutes). Use `--reporter=junit` for per-case results.
3. Form a cause hypothesis from the code. Write a temporary edit that forces it (for example a delay at the racy point, a stale cache entry, a leftover triage record). Show `T-H` red under it (run-check log).
4. Fix the cause. Rerun with the forced condition still applied: green (log). Remove the forcing edit. Run the whole file green (log).
5. Same for `git-ops` timeout case, or plant and verdict it for deletion.
6. Run every test file that imports a product file you changed (log each).
7. Write `r1.md`, self-check, commit once, delete scratch, report.

Advisory size: 2 files plus a few product files, under 40 turns. Clearly beyond it, return a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name r1-base-uvb -- bun test --isolate ./.claude/hooks/tests/unit-verdict-blocks.test.ts`
- `akrogon run-check --name r1-base-gitops -- bun test --isolate ./.claude/hooks/tests/git-ops.test.ts`
- `akrogon run-check --name r1-th-forced-red -- bun test --isolate ./.claude/hooks/tests/unit-verdict-blocks.test.ts -t 'T-H'` (with forcing edit, before fix)
- `akrogon run-check --name r1-th-forced-green -- …` (same, after fix)
- equivalents `r1-gitops-forced-red` / `r1-gitops-forced-green`
- callers: `akrogon run-check --name r1-caller-<short> -- bun test --isolate ./<path>`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold or an honest limitation is returned. Report:

Changed files and reasons: <commit id, paths and why>
Tests run: <check citations: base, forced red, forced green, callers>
Known limitations: <cause not found, or none>
Unverified criteria: <criterion and why, or none>

Plus the named cause for each rescued case in one sentence each, and verdict counts per code per file.
