# Review B: print-plan-dirty-tree

Date: 2026-11-13
Phase: check.review
Base: `048383df936e0e4031a137472ba9aef0713990dc`
Reviewed head: `089e6dee6265056aa00c15dc78019f735c2d8776`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions.

The three-file diff follows the brief, design, and plan. The new option gates only the existing dirty-status throw, requires explicit `true`, and leaves revision validation, archive materialization, installation, and input failures intact. The only production caller passing it is the driver's print-plan branch. Replay, trial, snapshot recording, and capture callers retain the default refusal. Both replay and snapshot recording call the builder before any session launch, and the builder refuses before creating `consumer/`.

Opened `docs/reference-index.md`, the workflow and hooks area entries, and the driver header describing the changed behavior. The header now names the refusing modes and print-plan's exemption, satisfying C3. No AREA.md, index, runner configuration, dependency, or existing test expectation changes.

## Verification evidence

Read the cited logs through `akrogon log` and matched their exits and completion times against `issues/timings.jsonl`. Paths below are relative to this leaf's `implementation/`.

| Evidence | Result |
| --- | --- |
| `check allowdirty-red: 1 check-allowdirty-red-1794607291781-2120314.log` | New option case fails at the original dirty-tree refusal before the product change. |
| `check consumer-tests: 0 check-consumer-tests-1794607377733-2205540.log` | All 10 cases pass, including opt-in construction from committed bytes and unchanged default refusal. |
| `check refusal-case: 0 check-refusal-case-1794607403417-2226879.log` | Direct call without the option still throws the stable dirty-worktree error. |
| `check print-plan-dirty: 0 check-print-plan-dirty-1794607441607-2260247.log` | Existing, unchanged print-plan case passes in the scratch clone of the reviewed head with the three required dirty files, as recorded in the implementation report. |
| `check replay-refusal: 2 check-replay-refusal-1794607449873-2272246.log` | Replay refuses, naming modified `.claude/README.md`, modified `README.md`, and untracked `sentinel-print-plan.txt`. |
| `check snapshot-refusal: 2 check-snapshot-refusal-1794607453073-2274134.log` | Snapshot recording refuses on the same dirty tree. The report records the absent consumer directory, consistent with the builder's refusal before its first mkdir. |
| `check conflict-error: 1 check-conflict-error-1794607453418-2274600.log` | Print-plan still rejects the incompatible fixture-root argument. |
| `check header-doc: 0 check-header-doc-1794607403863-2227267.log` | Header documents the mode distinction. |
| `check callsite-pin: 0 check-callsite-pin-1794607404532-2227744.log` | Only print-plan opts in among the driver's four builder calls. |
| `check setup: 0 check-setup-1794607458300-2276383.log` | Configured setup passed. |
| `check cheap: 0 check-cheap-1794607483587-2276383.log` | Configured leaf check passed. |

The unchanged `printPlan` implementation writes its complete routed phase table to stdout before returning. Its successful execution on the dirty clone, the recorded setup, and the unchanged error propagation establish C1. The direct-call test, both driver refusal runs, and the inspected allocation order establish C2.

Receipt `78428de1-0fd0-4777-a21e-c4352265faaf` in the registered checkout's `issues/verify-runs.jsonl` records completed setup and cheap exits 0 for this exact head and tree `375fa6284a5aef0fadc0a63ab84dd9bdd4dba27c`. The runner used `bun run framework:verify:cheap` as configured. No planned test was removed, disabled, or newly filtered. The targeted proof filters match plan.md. No proof-command correction was needed.

The red-first, amended test commit, and reviewed head all hold test blob `e009c37a70833a7a4115567db289b3ff662e5a68`. The green consumer run follows the product edit, and the dirty-clone proofs and verify receipt follow the final product commit. No subsequent test/helper changes invalidate those runs. Existing evidence is sufficient, so review reruns no checks.

No covered, paid, or live operations were launched. The leaf requires no grants or environment values. Its 11 kept check logs have matching completed timing records, including the intentional reproduction failure and expected refusal/error exits.

## Test-Change trailers

The only trailer in `048383df936e0e4031a137472ba9aef0713990dc..HEAD` is on `dc90acad5d8c8ba1cc37bab6998e010827f160f9`:

```text
Test-Change: .claude/hooks/tests/satellite-replay-consumer.test.ts adds the option case proving print-plan-dirty-tree design D1 before product code
```

The path matches the installed command's `src/test-files.ts` rule. The cited option behavior is required by the design's consumer-builder surface and plan D1. The commit adds one case, changes no old expectations, and its red/green evidence exercises the real builder with only installation replaced by the existing external-command shim. The trailer is supported.

`git diff --check` passes and the code worktree remains clean. No reusable Nits remain to record.

## Merge pass: attempt 4b23a1ef-7da7-41d3-86d4-92a6b3841f9f

Applied rebase target: `1ad01e58c08fd12d4262a66594b996fd457cf9c4`. Prior reviewed head: `089e6dee6265056aa00c15dc78019f735c2d8776`. Tested top: `f3bd730ecc4824e001accae024b24e64339e4195`. Worktree is clean and the scoped three-file diff preserves the reviewed implementation. No fetch, rebase, code repair, or new commit was needed.

The land run handed over at the gate because interrupted capture `c30663c7-bce6-4c7c-a0b5-5bf71ba23345` had no clearance record. Read both capture logs. They end with SIGTERM during the merge suite, so that incomplete run supplies no passing or known-red evidence. Discovery and exact-run absence are recorded in `implementation/cleared-c30663c7-bce6-4c7c-a0b5-5bf71ba23345.md`. The absence check passed and its log was read back. No remaining run directory, browser alias, disposable checkout, or matching process requires cleanup. No grants, paid operations, live changes, or retained resources apply.

A later completed merge receipt already exists for this exact top and tree: `c3ff5af0-b376-41dc-a606-866f9f272ac5`, setup 0 and `bun run framework:verify` 0, log `implementation/check-verify-1794610963345-11283.log`. Read the log through `akrogon log`; the full suite completed. The required attempt-scoped verification and merge gates follow below.

`akrogon verify --attempt 4b23a1ef-7da7-41d3-86d4-92a6b3841f9f` exited 0 and printed `reuse receipt c3ff5af0-b376-41dc-a606-866f9f272ac5 tree=e786ff87fbfcb6bc80930fdde702e2f273b3e96b`. No code or integration changed since that complete green run. No advisory failures or merge Nits. Read the completion owner's `ISSUE.md` and all four leaf briefs under `portable-framework-tests` before landing.

`akrogon phase print-plan-dirty-tree merged --slot B --check --attempt 4b23a1ef-7da7-41d3-86d4-92a6b3841f9f` exited 0 with `ok`. The interrupted-capture, tested-top, retired-lesson, and Test-Change gates accept this head. Proceeding with the command-owned push and phase move.

Final merge call exited 0 and printed `moved merged` and `deployed 1ad01e58c08f..f3bd730ecc48`. Read-back confirms `phase: merged`, a clean worktree, and both `HEAD` and `origin/main` at `f3bd730ecc4824e001accae024b24e64339e4195`. No `issue complete` or `epic complete` line was printed, so no completion broadcast is due from this pass.
