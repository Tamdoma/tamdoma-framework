# Review B

Base: `e8668e9fc9fceb661695d1297989c2de3748478f`
Reviewed head: `0e25d4751a838ddb8d93b27a0664d8cb75d845f2`
Verdict: **fix**

## Fixes

### F1. Contact-pool failures escape instead of returning the collected diagnostics

Location: `.claude/skills/_shared/scripts/site-draws.ts:503-510`, `:620`, and `drawContactSlug`.

Source and trace: the preview accepts frozen research pools as inputs, including the missing/undersized contact-pool states explicitly handled by plan D6. Pool files are produced from research observations by `build-pools.ts`; missing contact observations or insufficient observations are recognized at its expected-file/count checks before writes. A caller evaluating that incomplete pool state must receive the preview's failure result. This is an input the calculation is explicitly designed to diagnose, not an additional successful-planning requirement. The reproduction uses the real plumbing snapshot/config with only its contact pool removed, then separately with its contact pool restricted to one existing slug. These shortage fixtures are synthetic and labelled.

The preview records `CONTACT_POOL_MISSING` or `CONTACT_POOL_TOO_SMALL` but proceeds into contact draws. An empty available pool reaches `hashIndex(0, ...)`, whose BigInt remainder throws `0 is an invalid divisor value.` outside the sitemap catch. In the one-slug case the first site draws, then the second contact draw throws and loses the first site's result too. Neither invocation returns `DrawPreview`, so the collected run failures and any independent diagnostics are unavailable to the caller.

This violates design capacity-check decision 2 (report independently checkable failures), plan D6 (`CONTACT_POOL_MISSING`/`CONTACT_POOL_TOO_SMALL` land in `run_failures`), and the planned interface's exception boundary. Keep collecting independent checks, but prevent dependent draws from consuming an unavailable contact pool and return the recorded failures with undrawn dependent sites blocked. Add a reproduction at the preview boundary.

Evidence: `check review-B-failure-probe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/page-draw-preview/page-draw-preview/implementation/check-review-B-failure-probe-1792274823960-3082723.log`, read back with `akrogon log`. Both contact cases printed `rejected: "0 is an invalid divisor value."`. The command exited zero because it captured and printed each rejection for inspection. Every copied fixture tree was removed in `finally`. The missing-QA control returned structured per-site failures and blocked entries as expected.

The planner's existing contact preflight prevents this particular rejection through `runPlan`; the defect is in the new exported calculation's promised diagnostic behavior.

## Verification

Read the brief, design, full plan, implementation report, ponytail guidance, reference index, the changed behavior's `arch-plan-satellite-network/SKILL.md`, all seven changed files, and the affected planner/persona/sitemap/allocator/update/snapshot contracts. Debate is off and there are no B position/rebuttal files. No `AREA.md` changed. The documentation's draw-owner pointer exists and matches the implementation; the check integration remains owned by pool-parity.

The five planned criterion commands have current green evidence on the reviewed product/test content. Read each kept log with `akrogon log`:

- `check criterion-1: 0 implementation/check-criterion-1-1792274668493-2985852.log`: one pass, 169 assertions, including the 134-file baseline.
- `check criterion-2: 0 implementation/check-criterion-2-1792274668810-2985995.log`: one pass, 106 assertions.
- `check criterion-3: 0 implementation/check-criterion-3-1792274669093-2986165.log`: one pass, 10 assertions.
- `check criterion-4: 0 implementation/check-criterion-4-1792274669288-2986335.log`: one pass, 106 assertions.
- `check criterion-5: 0 implementation/check-criterion-5-1792274669595-2986471.log`: one pass, three assertions.

Also read back `check network-plan-suite: 0 implementation/check-network-plan-suite-1792274679865-2986653.log` (149 pass, zero fail), and the existing verify receipt's `check cheap: 0 implementation/check-cheap-1792274709867-2992352.log`. These runs follow the latest product/test edits. No planned test or runner was skipped, disabled, or filtered beyond the plan's individual criterion commands; the regression command ran the whole directory. Existing green evidence was reused, with a new targeted probe for F1. No code was changed during review.

## Test-Change trailers

`e8668e9fc9fceb661695d1297989c2de3748478f..HEAD` contains one trailer, on `0e25d4751a838ddb8d93b27a0664d8cb75d845f2`:

> Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts corrections confirmed against real output: the criterion-3 drain left one comparison per topn group so site-2 still drew (expected failure unreachable; drain now spills all but one group), criterion-1 compared deliverables count against the whole fixture tree instead of resolving each recorded deliverable to a baseline output, and the env sanity ran at module load where a sibling test file's root override cached repoRoot (rebound per stage with resetRepoRootCache); the unplaceable halts lost their HALT: prefix in the moved code, restored.

Judgment: the path matches `src/test-files.ts`. The criterion-3 fixture correction establishes the brief's named second-site shortage rather than weakening an expectation. The criterion-1 correction distinguishes existing pool/input files from planner deliverables while retaining the complete artifact hash comparison. Rebinding the test environment per stage follows the shared-process harness behavior. The current criterion and whole-suite logs prove the corrected tests. No prior regression test was removed or weakened.

## Nits and operator actions

None.

## 2026-10-18 check.repair

Read both initial reviews for `0e25d4751a838ddb8d93b27a0664d8cb75d845f2`. B F1 is the only Fix; A reported nits and no operator actions. Repaired F1 in two commits:

- `201a5f6970f9ccf8765e8cd6d915f881bbdc57c6`: one reproduction test, with a `Test-Change` trailer citing F1's incomplete frozen-pool source. It covers a missing pool, an undersized pool, blocked dependent draws, and independent path diagnostics retained alongside each failure. No existing expectation changed.
- `9999cd20546fb56e81dba502cff616f40a77c10e`: initialize the existing dependent-draw block from `run_failures.length > 0`. This prevents contact exhaustion at its cause without adding a fallback or swallowing an exception. Independent checks still run, peers retain their recorded results, and affected sites remain blocked after failed preflight. The same guard addresses A N1's run-precondition concern.

The reproduction command was `bun test --timeout 120000 --test-name-pattern 'F1:' ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` through `akrogon run-check`:

- `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792274903370-3125075.log`: fails before the fix with `RangeError: 0 is an invalid divisor value.` at `hashIndex` → `drawContactSlug` → `previewSiteDraws`.
- `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792274910735-3133179.log`: passes after the fix, 44 assertions.

All five planned proofs were rerun on committed head `9999cd20546fb56e81dba502cff616f40a77c10e`, because their shared product input changed. These are A's unchanged criterion proofs, not proofs authored during B's repair. Each used the exact planned `bun test --timeout 120000 --test-name-pattern "criterion N" ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` command:

- `check repair-B-criterion-1: 0 implementation/check-repair-B-criterion-1-1792274918531-3140922.log`.
- `check repair-B-criterion-2: 0 implementation/check-repair-B-criterion-2-1792274918503-3140920.log`.
- `check repair-B-criterion-3: 0 implementation/check-repair-B-criterion-3-1792274918347-3140921.log`.
- `check repair-B-criterion-4: 0 implementation/check-repair-B-criterion-4-1792274918166-3140923.log`.
- `check repair-B-criterion-5: 0 implementation/check-repair-B-criterion-5-1792274918507-3140926.log`.

Regression command: `bun test ./.claude/skills/arch-plan-satellite-network/test/`.
`check repair-B-network-plan-suite: 0 implementation/check-repair-B-network-plan-suite-1792274931552-3140924.log`: 150 pass, zero fail, including F1 and the five criteria. Every cited proof log above was read back with `akrogon log`. Fixture copies use the existing test harness and cleanup. No live action or credential was needed. The two-file repair diff passes `git diff --check`, and the worktree is clean.

`akrogon verify` completed green on `9999cd20546fb56e81dba502cff616f40a77c10e`: `verify cheap: 0 implementation/check-cheap-1792274958318-3145646.log`, read back with `akrogon log`. No merge checks were run during repair.

No Fix is handed to A. No operator action or reusable B Nit remains. Repair complete and ready for merge.

## 2026-10-18 merge attempt 73db97bf-d9e3-4afd-bd6b-4bf3383ab9a2

Applied stack base: `120a3aea51a44f15079dfeb5007da5b9d178fbac`.
Tested top: `235f97a95b29ac58dfe444271d9e1dfa5bdb002c`, matching the prompt and clean worktree.
Members: file-url-paths, unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range.

Ran `akrogon verify --attempt 73db97bf-d9e3-4afd-bd6b-4bf3383ab9a2` on the applied top, without fetching, rebasing or committing. The failing configured merge command, exactly as invoked, was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/page-draw-preview/page-draw-preview/implementation/check-verify-1792297504742-1889010.log`. Read the kept log with `akrogon log`. `framework:verify:fast` and `framework:verify` exited 1; hooks:selftest recorded 4216 passing tests and 11 failing tests.

- M1. `prereq-fails.test.ts`: the explicit `test:cf-pages-deploy` command omits the newly added `wrangler-replay.test.ts`. The test requires every non-smoke test to appear in that runner. The stack adds that file without updating the command.
- M2. `validate-handoff-schema.test.ts`: the cadence dry-run manifest requires `network_id`, while the existing declared-input assertion still requires `network_root`. The cadence inputs and manifests change in this stack.
- M3. `writer-proof.test.ts`: the recorded complete extraction now fails with `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the corresponding Complete tier heading. The stack changes the extracted-entries checker used by this test.
- M4. Eight `unit-outcome-spine.test.ts` cases fail before replay with seeded-file SHA mismatches for the satellite-update and rendered-review network configs. The stack changes those seeded config files; their recorded manifests no longer match the bytes.

The red has direct causes in the stack's changed files, so the unrelated-failure retry/known-red exception does not apply. No repair is permitted on an applied top with members. No files or test expectations were changed during this merge pass. Completion-owner leaf briefs were gathered for all represented owners, but no completion or broadcast is claimed because verification is red.

Ran `akrogon phase page-draw-preview check.fix --slot B --attempt 73db97bf-d9e3-4afd-bd6b-4bf3383ab9a2`. Actual result: `stack red; holder turn restarts alone`. The rejected batch is recorded by the command, the holder restarts by itself, and this pass ends without a push.

## 2026-10-18 memberless merge attempt edadb684-b4c9-4a8c-9f19-6f76cc0b115e

Base: `120a3aea51a44f15079dfeb5007da5b9d178fbac`.
Applied and tested top: `d1dcc899d144c39107fa4f3b06c7fadd003696a6`.
No members. The worktree was clean and matched the recorded top. No fetch, rebase, repair, or commit was performed during this pass.

Ran `akrogon verify --attempt edadb684-b4c9-4a8c-9f19-6f76cc0b115e`: green. Receipt: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/page-draw-preview/page-draw-preview/implementation/check-verify-1792298283346-1946973.log`. Read the kept log with `akrogon log`. The configured full `bun run framework:verify` merge command completed successfully, including the browser suites and the sequential remaining suites. No advisory failures are configured. This is the memberless tree's proof, not reuse of the rejected stack's evidence.

Read the completion owner's available leaf briefs under satellite-plan-fit, including page-draw-preview and brand-override. Proceeding to the command-owned trailer/receipt gate and push.
