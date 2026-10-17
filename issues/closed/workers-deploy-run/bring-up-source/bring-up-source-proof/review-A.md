# Review A — bring-up-source-proof

Base: 6badb4648. Reviewed head: f8e6131ef (commits: 116775da8 tests, b04b25d68 code+schema, f8e6131ef docs). Design `debate: no` — no debate artifacts expected.

## Verification

- Read `plan.md`, `brief.md`, `design.md`, `implementation/report.md`, full diff `6badb4648..HEAD` (all 11 files), and the live surfaces around `runBringUp`, `repo-provision.ts` helpers, and the schema branch.
- `check merged-bring-up` (log `check-merged-bring-up-1792133002157-1218293.log`): 52/52 `bring_up` tests green on head, including all nine `bring-up source proof` cases.
- `akrogon verify`: `verify leaf f8e6131ef: green`.
- Deliberate-break evidence for criterion 3: worker log `check-u1-deliberate-break-missing-tree-1792132786009-1035488.log` shows `missing_tree` red when `cat-file` was commented out, restored after.
- No `AREA.md` in the diff. Doc pages describing the changed behavior (SKILL.md, builds-wiring.md, blueprint) were the changed files themselves — reviewed line by line; no stale claims remain.

## Criterion walk

- C1: block sits inside `if (!dryRun)` between the upload-kit asserts and `createWranglerRunner`/client; tests prove push+verify precede every non-`--version` spawn and every CF request, bare-remote tip equals captured HEAD, with and without uploads.
- C2: real `pushProductionBranch` halts `GITHUB_PUSH_FAILED` on the diverged bare remote; tip unchanged; zero CF requests. Mismatch message now "expected commit" (neutral), asserted by the racing-push test.
- C3: `SOURCE_COMMIT_FAILED` with `reason`/`project_root`/`repo_subdirectory`/`dirty_paths`; outside-`repo_subdirectory` dirt ignored via cwd-scoped `status`; `missing_tree` covered; deliberate break shown.
- C4: rerun pushes nothing (ls-remote equality path), dry run on non-git root runs zero git commands and evidence lacks proof fields.
- C5: no operator-push instruction remains; gate phrase verbatim; "Do not create the repository" retained.

## Test-rule check

Test commit `116775da8` carries `Test-Change:` citing the Q1 binding for the migrated expectations; new cases added in the same commit name what was added. Planned tests run green after the latest change on the merged head. No test mocks the unit under test: real `pushProductionBranch`/`verifyRemoteProductionCommit` against a real bare remote; only transport resolution is faked (its github-URL identity check proven by readiness probe P1).

## Nits (non-blocking)

- N1: a non-zero `git status` exit is folded into `missing_tree` (plan D3), so a transient git error reports "missing tree". Reason vocabulary stays two-valued per plan; promoting it to a third reason would need a criteria change.
- N2: a nonexistent `project_root` throws from `Bun.spawn` before the halt (untyped error, not `SOURCE_COMMIT_FAILED`). Reachable only with a project root absent at bring-up time; earlier file reads in the same function fail first.

## Findings

None. Verdict: **ready**.
