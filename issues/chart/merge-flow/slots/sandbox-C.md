# Sandbox notes, slot C, 2026-10-11

Blind. Read: INTAKE, sandbox.md Question and Carries, plan-merged.md, check-scratch/plan.md, live source, d78282a71. Probes (T2) ran in a scratch `git archive` copy under the session scratchpad; no checkout touched.

## Q1 How tests are kept from writing the checkout

Pick: neither sweep nor refusal. Delete the defect: remove `resetTestSpecRoot` (`paths.ts:319-322`, the only way a test drops the preload sandbox) and make `setTestSpecRoot` return a restore function that puts the previous root back. Every caller then fails `hooks:typecheck` until it uses the restore, so the "sweep" is the compiler, not a reading pass. Cost: one helper, about 12 call sites (list below), and `spec-sandbox-paths.test.ts:95-102`, which asserts the delete semantics on purpose and must assert restore instead.

Rejected:
- Sweep and patch each caller (d78282a71 shape). It is the fourth hand copy of the same save-then-restore (`v2-resume.test.ts:88-92`, `session-lease-held.test.ts:43-45`, `deliverable-verification.test.ts:367-369`, now `validation-profile.test.ts:154-175`). The helper keeps offering the wrong verb, so the fifth copy will be missed.
- Hook refuses in test mode without a test spec root. `TAMDOMA_TEST_MODE` is set by `harness/run-hook.ts:109-113` and 43 hand-built envs, and read by no non-test code (grep today). The refusal would be the first production branch keyed on a test flag, it covers only the spawned-hook path (an in-process `rootSpecDir()` write with the env dropped passes it), and it duplicates the sensor Q2 already places at the check boundary.
- Both. Two mechanisms for one class, one of them a mode flag.

Evidence:
- T3 `paths.ts:319-322` deletes `TAMDOMA_TEST_SPEC_ROOT`; `harness/spec-sandbox-preload.ts:6-7` sets it once per test process; `repo-paths/index.ts:108-111` falls back to `<repo>/.spec` when unset; `index.ts:238` `ensureSpecExists` runs before stdin.
- T2 2026-10-11, pre-fix copy: `validation-profile.test.ts` alone writes `.spec/{config.md,orchestrator/state.md,orchestrator/.hook-state.json,patches/.gitkeep}` 3 of 3 runs. All 234 `hooks:selftest` files run alone as paths: it is the only writer.
- T2 2026-10-11, same copy with d78282a71's test file: 3 of 3 runs clean, 6 pass. The commit closes the one known writer.
- T3 callers of `resetTestSpecRoot` today: frontmatter-fence-closure:138, slot-render-fit:107, spec-sandbox-paths:98, session-lease-held:43, context-paging-walk:342, deliverable-verification:369, validation-profile:174, and `workspaces/seo/satellite-network/test/v2-{resume:92,bindings:177,parallel:107,close-order:422}` (outside `hooks:selftest`).

Pitfalls:
- A test builds a child env from scratch (no `...process.env`), so no spec root reaches the hook and it writes the real `.spec`. The restore fix cannot stop this; the Q2 sensor catches it at the check boundary. Spawning through `runCliHook` only (one env builder) shrinks the surface.
- Worktrees hide the class: `ensureSpecExists` writes only when `config.md` is missing (`ensure-spec-exists.ts:216`), and every seat worktree already has `.spec`. Any sensor is blind there. What removes it: the check also runs where `.spec` is absent (fresh checkout, akrogon base-run or check-env). One line for akrogon: a leaf check must run at least once in a checkout with no `.spec`.
- `spec-sandbox-paths.test.ts` goes red on the helper change; rewrite it in the same commit.

## Q2 Where the sensor lives

Pick: keep it in check-scratch's guard extension as already designed (plan D1-D2, `--check-scratch` after `--`, ignored-entry diff gated to `hooks:selftest`). `.spec/` is gitignored, so a materialized `.spec` shows as new `!!` entries and children; that sensor already covers Q1's class with no extra leaf. The tracked-file half (any `git status --porcelain` change, F3 class) is not in D2. Put it in its own small leaf after check-scratch merges, same guard, same flag. Cost: one leaf, one snapshot function gains the non-ignored lines, two test cases.

Rejected:
- Add the tracked half to check-scratch now. It is in merge phase at `fix_rounds: 3`; new scope means round 4 and another night without the ignored sensor.
- Own leaf for the whole sensor, ignored half included. Duplicates what check-scratch has built and is merging.
- Sensor in `framework:verify` rest lanes. Live drivers write `.temp` legitimately (plan D1); it would be red for the wrong reason.

Evidence:
- T3 `run-with-root-state-guard.ts:54-61` snapshots one file at `detectRepoRoot()`; present-to-present identical passes, which is the worktree blind spot.
- T3 check-scratch/plan.md D1-D2: `git status --porcelain --ignored`, `!!` entries plus real children, `node_modules/` and `.pi-command-logs/` excluded, exit 1 even when the child passes.
- T3 `.gitignore:4` ignores `.spec/`; root-influence review-B:73 and recording-consumers review-B:149 show `requireClean` already catching tracked changes, late and without naming the test.
- T1 check-scratch state.yaml: phase merge, fix_rounds 3.

Pitfalls:
- Sensor names a path, not the test. A red costs a 10-25 min attempt. What removes it: the inner loop is the per-file solo run (`bun test ./<file>` then `git status --porcelain --ignored`), which found the one writer today in minutes.
- Pre-existing `.spec` in worktrees means the sensor passes there and fails only in a fresh checkout; seats read that as a false base red. Same removal as Q1: run the check once without `.spec`, and record in testing.md that a hooks test never reaches the checkout `.spec` (INTAKE gap).
- `.pi-command-logs/` and `node_modules/` exclusions can hide a writer there (plan N1). Accepted.

## Questions the fork does not ask

- Should `TAMDOMA_TEST_MODE` be removed? Nothing outside tests reads it; it is 43 lines of env building that suggest a mode the hook does not have.
- Where does the fresh-checkout run live after this chart: akrogon base-run only on red, or every leaf check? Framework cannot answer, but the sensor's value depends on it.
- Who records the sandbox rule in `.claude/guides/testing.md`: this chart or the leaf that changes the helper?
