# Plan C: framework merge flow, 2026-10-11

Framework only. Evidence T3 = code or log line, T2 = probe run today in a scratch `git archive HEAD` copy under the session scratchpad (copyfile install, no checkout touched). Nothing edited.

## 1. Findings

F1 The base red was real, not false (A's S1 corrected, carry from A confirmed). `hooks:selftest` on main creates `<checkout>/.spec` from the template. Mechanism: `paths.ts:319-322` `resetTestSpecRoot` deletes `TAMDOMA_TEST_SPEC_ROOT` instead of restoring the preload sandbox (`harness/spec-sandbox-preload.ts:6-7`). `validation-profile.test.ts:152-176` calls it, then `balancedEnv()` (:141-145) spreads that env with `CLAUDE_PROJECT_DIR: sourceRoot` and spawns `bun .claude/hooks/index.ts`; `index.ts:238` runs `ensureSpecExists` before reading stdin, so the hook writes `.spec/config.md`, `orchestrator/state.md`, `.hook-state.json` at the checkout root. T2: `validation-profile.test.ts` alone in a fresh copy creates them every run (3 of 3); the full suite does too. Worktrees mask it: every hook a seat session fires (`settings.json` PreToolUse Write/Edit → index.ts) has already created `.spec` there (all four store worktrees have it, created 23:37 to 00:03), and the guard (`run-with-root-state-guard.ts:19-23`) only sees absent→present or present→absent. A fresh base checkout has no `.spec`, so the same suite trips the guard. 35bd4ce02 merged green at 18:34 only because it never ran in a fresh checkout.
  Writer list (complete, T2: all 234 hook test files run alone as paths in the fresh copy, root `.spec` checked after each): `validation-profile.test.ts` only. The other `resetTestSpecRoot` callers (`frontmatter-fence-closure.test.ts:138`, `deliverable-verification.test.ts:369`, `slot-render-fit.test.ts:107`, `session-lease-held.test.ts:43`, `context-paging-walk.test.ts:342`) do not write when run alone; they share the hazard and C1 closes it for all of them. Not swept: `workspaces/seo/satellite-network/test/v2-*.test.ts` (outside `hooks:selftest`).

F2 Flake class: fixed-sleep browser probes in blocking checks. `playback-probe.mjs:153-168` scrolls away, sleeps 600 ms, scrolls back, sleeps 1200 ms, and returns `ran: false` if the layout has not settled; `:449` maps that to `'unknown'`, which `playback-probe.test.ts:29` compares to `false`. Under load (the machine was running several seats' full suites at once) it misses the window. One flake in `hooks:selftest` costs a top rerun plus a 515 s base run (fast 188 s + core 327 s, review-B recording-consumers :175, :189).

F3 Tests mutate tracked files. `batch-scripts.test.ts:34-45` writes `.claude/skills/test-bsf-scripts-batch/SKILL.md` and deletes it in afterAll; that file is tracked (committed in ee556c1c2 "add issues"), so every suite run leaves a deletion and every seat restores by hand (root-influence review-B :73, recording-consumers :149). The fragile part is the commit, not the test.

F4 Nested-worktree guard cycle (copyfile-install review-B :102-114) is closed by the store move (57a819f31) and akrogon's guard; no framework change left.

F5 Loop: every red check, real or flaky, converts into a 10-25 min attempt (merge-attempts.jsonl last three: 10, 9, 14 min) and, for base red, a night-long hold. Framework owns the red rate and the check duration; akrogon owns the hold. `hooks:selftest` is 180 s sequential on a 32-core box (`package.json:8`, no `--parallel`); `framework:verify:core` already runs lanes in parallel.

## 2. Smallest changes per failure class

C1 Sandbox cannot be dropped (F1). Replace `resetTestSpecRoot` with restore: `setTestSpecRoot` returns a disposer that puts the previous value back; delete the `delete process.env[...]` branch (`paths.ts:319-322`). Then make the hook refuse instead of create when `TAMDOMA_TEST_MODE=true` and `TAMDOMA_TEST_SPEC_ROOT` is unset (`index.ts:238`, one check before `ensureSpecExists`): a test that reaches a real root fails loudly on its first spawn. Removes: silent writes to any checkout root from tests, so base runs and worktree runs see the same suite. Could break: tests that rely on `resetTestSpecRoot` meaning "production default" (`spec-sandbox-paths.test.ts` probes it on purpose) must pass an explicit production env instead. Sensor: the existing root-state guard run in a fresh checkout (that is `akrogon base-run`, or `git archive HEAD | tar -x` plus `bun run framework:verify`) stays green; T2 today it goes red.

C2 Probe waits for the condition, not the clock (F2). In `PAUSE_PERSIST_EXPR` replace the two fixed sleeps with bounded polls on the viewport test it already computes (`away`/`back`), and return `ran: false` only after the bound. Removes: load-dependent `'unknown'` on an unchanged fixture. Could break: a genuinely non-scrolling page now takes the full bound before reporting. Sensor: `playback-probe.test.ts` run 20 times under `framework:verify:core` load shows zero `'unknown'`.

C3 Untrack the fixture (F3). `git rm --cached .claude/skills/test-bsf-scripts-batch/SKILL.md`; the test keeps creating and removing it, and the tree is clean after. Removes: the hand restore before every merge transition and the `requireClean` rejection. Could break: nothing reads that file outside the test (it is a temp worker the test writes). Sensor: `git status --porcelain` empty after `hooks:selftest` in a clean worktree; the check-scratch leaf's leftover sensor covers the same class for ignored paths.

C4 Parallel selftest (F5). `hooks:selftest` gets `--parallel` (bun 1.4.2 has it; it implies `--isolate`). Removes: most of the 180 s per check and per fix round on 32 cores. Could break: tests sharing fixed `.temp` names or ports collide; the check-scratch leaf is removing the fixed names, so land C4 after it. Sensor: `hooks:selftest` wall time in the attempt pressure record drops, and `framework:verify:fast` is no longer the long pole.

Order: C1 first (it is why main is red in a fresh checkout and what every base comparison will hit), C3 same commit, C2 next, C4 after check-scratch merges.

## 3. Not doing

N1 Not deleting or weakening the root-state guard. It found a real defect; the failure was that nothing ran the suite in a fresh checkout until a base comparison did. The fix is C1 plus running the fresh-checkout form routinely (base-run), not a quieter guard.

N2 Not seeding `.spec` into base checkouts to make them match worktrees. That hides F1 again and makes the guard meaningless.

N3 Not adding retries to the playback test. A retry around a fixed sleep keeps the load dependence and hides it; C2 removes it.

N4 Not auto-restoring tracked files after the suite. It treats the symptom; C3 removes the file that made the deletion visible.

N5 Not changing hold, held.yaml, base-run or the check-issue skill (akrogon chart). One line of what framework needs from it: a red that also reproduces on a fresh base must not stop unrelated leaves for a night; it is a main defect to route, not a repo hold.

## 4. Open forks

Q1 Writer list is complete for `hooks:selftest` (one writer). Open: whether the per-file sweep is worth keeping as a check, or whether C1's refusal is enough. Recommend the refusal; it names any future writer on its first red.
Q2 Hook behaviour on a real root without `.spec` outside tests: keep auto-create (today) or make PreToolUse fail closed and leave creation to session start. Auto-create is what masks F1 in worktrees; fail-closed changes first-run behaviour for consumer projects. Recommend keep auto-create, since C1's test-mode refusal covers the test path.
Q3 Where the fresh-checkout run lives: only in akrogon base-run on red, or also as a scheduled framework check on main. Recommend base-run only once C1 lands; a main-only sensor duplicates the merge check.
Q4 C4 before or after check-scratch merges. Recommend after; before, the fixed `.temp` names make the parallel run red for the wrong reason.
