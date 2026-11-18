# Review B: fidelity-role-source

Date: 2026-11-18. Phase: check.review. Verdict: **ready**.

Base: `7f223c53515b5c6fa9a3f1530c0864e7220264e1`.
Reviewed head: `7f5369f9d90e5a0b9575d2bfc0b8bce57f10fc82`.

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The three-file diff implements the locked brief and design. The verifier removes its private role list, resolves the import from `__dirname`, and checks own keys with `Object.hasOwn`. The contract has no imports or package dependencies. The scanner removes only the fixed-count branch, its unused import and the corresponding header wording. Its missing-contract check remains.

The new test exercises the real Bun CLI against the committed recording project copied outside the repository, changing only the hero component's `consumes_shape`. The valid case requires exit 0. Both rejection cases require nonzero exit and the diagnostic code naming the rejected role. These are command-generated contract markers, not checks on model wording. No existing test, assertion, fixture, runner configuration or planned command changed.

## Verification evidence

Read the retained logs through `akrogon log`, and matched the runs and exits to this leaf's `issues/timings.jsonl` entries. Paths below are relative to this leaf.

| Proof | Evidence | Result |
|---|---|---|
| P1: bug reproduction before product fix | `check criterion-1-red: 1 implementation/check-criterion-1-red-1795002723000-4087694.log` | Hero rejected with `COMPONENT_SHAPE_UNDECLARED`; 2 pass, 1 fail. |
| P2: deliberate break of own-key membership | `check criterion-1-red-in-flip: 1 implementation/check-criterion-1-red-in-flip-1795002728450-4090281.log` | `in` admits `toString`; that case fails while hero and undeclared-role cases pass. |
| P3: criterion 1 on reviewed head | `check impl-criterion-1: 0 implementation/check-impl-criterion-1-1795002814611-4127819.log` | All 3 cases pass. |
| P4: scanner | `check impl-sections-scan: 0 implementation/check-impl-sections-scan-1795002818328-4129402.log` | COMPLIANT; 6 fixtures, 0 violations, 1 legacy finding, 0 scanner errors. |
| P5: scanner lint | `check impl-biome: 0 implementation/check-impl-biome-1795002818533-4129528.log` | 1 warning, 2 infos, 0 errors. Same diagnostic rules and locations as `check-plan-base-biome3-1795002636719-4049292.log`. |
| P6: unchanged recording replay | `check impl-internal-gate: 0 implementation/check-impl-internal-gate-1795002819123-4129689.log` | 21 pass, 0 fail, including fidelity replay and gate-text hash. |
| P7: required checks | `verify cheap: 0 implementation/check-cheap-1795002853470-4133453.log`; receipt `b9634558-cb64-486b-ba67-53fbdd336011` | Green on the reviewed head, matching tree `4586144c1c6e229e747ec11f86001bd837fc408b`. |

P3–P6 run the exact commands named by the plan after the final product commit. The test was introduced in `881d689083a38f8a1f6d20561d93f37e79573a73` and was not subsequently edited; its fixture and helpers are unchanged. No proof-command correction needs an equivalence judgment.

Receipt record, completed status 0 and terminal green result were checked under `/home/ivan/.akrogon/verify-passes/b9634558-cb64-486b-ba67-53fbdd336011/`. Scope clarification: contrary to the report's parenthetical, `framework:verify:cheap` excludes `hooks:selftest`; the two direct test runs above supply the planned test evidence. The reported roughly nine-minute duration is also inaccurate: the cheap command took 21.657 seconds. Neither discrepancy leaves a criterion unproven. No checks were rerun because the reviewed code is unchanged and current evidence covers both criteria.

## Documentation and scope

Opened `docs/reference-index.md`, the hooks and skills area entry points, `fidelity-gate.md`, and `section-shape-contract.md`. No documented behavior changed: the fix makes role acceptance follow the existing public contract, and the documented Bun invocation remains valid. The design's excluded field drift stays outside this review's change scope. No `AREA.md` changed, no index pointer changed, and the hash-pinned gate document is unchanged. No lesson was removed or claimed as applied.

## Test-Change trailers

No `Test-Change:` trailers in `7f223c53515b5c6fa9a3f1530c0864e7220264e1..HEAD`. Under `src/test-files.ts`, the only changed test path is the newly added `.claude/hooks/tests/fidelity-role-source.test.ts`; no existing test file changed, so no trailer is required.

## Grants and pass scope

`readiness.yaml` has empty grants and retained resources. No paid or live operations occurred, and no count lines are required. B launched no proof operation, changed no product files, committed nothing and did not read or contact the peer review. No reusable Nit remains to record.

## Merge pass 2026-11-18

Attempt: `e943e501-d6f5-405f-8f4d-6d247f00866f`.
Rebase target: `797448e0d4da27fa4d9833c942fe1d7f265a4d12`.
Prior reviewed base/head: `7f223c53515b5c6fa9a3f1530c0864e7220264e1` / `7f5369f9d90e5a0b9575d2bfc0b8bce57f10fc82`.
Applied and tested head: `3b790a7d9cd063e105e07795327fd63b5d4dd5de`.

B inspected the applied rebase without fetching or rebasing. Worktree clean. `git range-diff 7f223c53515b5c6fa9a3f1530c0864e7220264e1..7f5369f9d90e5a0b9575d2bfc0b8bce57f10fc82 797448e0d4da27fa4d9833c942fe1d7f265a4d12..3b790a7d9cd063e105e07795327fd63b5d4dd5de` maps both commits with `=`: test `881d689083` → `bb1680b20f`, fix `7f5369f9d9` → `3b790a7d9c`. The leaf still changes only its three reviewed files.

Initial merge run `36b91577-3b94-4fd6-9852-cd48c9dbff97`: `akrogon verify --attempt e943e501-d6f5-405f-8f4d-6d247f00866f` ran configured command `bun run framework:verify`. Result: `verify verify: 137 implementation/check-verify-1795011442778-4059498.log`; merge red on the applied head. B read the retained log with `akrogon log`.

Failing output:

```text
test:satellite-fixture-network       | Signaled: SIGKILL
error: script "framework:verify:cheap" exited with code 137
error: script "framework:verify" exited with code 137
```

No failing test assertion is reported. The process was killed, so this is incomplete proof, not an ordinary runner verdict or evidence eligible for known-red agreement. The leaf's role-membership import and scanner count deletion have no plausible causal path to this fixture-network SIGKILL. B will take the required single retry on the unchanged applied head through `akrogon verify --attempt e943e501-d6f5-405f-8f4d-6d247f00866f`. No source change or mechanical repair is justified by this log.

Retry result: **green**, disposition **inconsistent** for the initial red. The initial fixture-network command is `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`package.json`); the cheap stage ended at 75.0 seconds. No OOM or product defect is inferred from SIGKILL alone.

B reran exactly `akrogon verify --attempt e943e501-d6f5-405f-8f4d-6d247f00866f` on unchanged head `3b790a7d9cd063e105e07795327fd63b5d4dd5de`, target/base `797448e0d4da27fa4d9833c942fe1d7f265a4d12`, tree `b08517195204ea62bcfd190092ec0d0dc346498d`. Receipt `3e269ab2-7f60-45bf-b3e3-8b25374c28c1`, completed status 0, records the configured command `bun run framework:verify`. Output: `verify verify: 0 implementation/check-verify-1795012230587-4132825.log` and `verify merge 3b790a7d9cd063e105e07795327fd63b5d4dd5de: green`. B read the retained log through `akrogon log` and observed the terminal's exit 0. Cheap and core stages completed, including all three leaf cases, the unchanged fidelity replay and hash check, and 5,511 hook tests with zero failures. Diagnostics printed by negative fixtures do not represent failing assertions. No known-red run or filing is needed after a green retry.

No code, tests, expectations or proof commands were changed at merge. No advisory failures or operator actions remain. Completion owner is standalone issue `fidelity-role-source`; its `ISSUE.md` links this leaf, and B gathered the leaf brief before landing.

`akrogon phase fidelity-role-source merged --slot B --check --attempt e943e501-d6f5-405f-8f4d-6d247f00866f` returned `ok` for the tested head. B is proceeding with the command-owned fast-forward push.
