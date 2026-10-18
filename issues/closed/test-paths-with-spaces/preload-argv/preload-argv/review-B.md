# Review B: preload-argv

Date: 2026-10-17
Phase: check.review
Base: e8668e9fc9fceb661695d1297989c2de3748478f
Reviewed head: 59b333345c56652a2dd60a27bdcba766882a7172
Verdict: ready

## Findings

No Fixes, Nits or operator actions.

Both direct Bun spawns pass `--preload` and its path as separate arguments and no longer set BUN_OPTIONS. Cwd, remaining arguments and environment fields are preserved. The probe prepends its registration check before the body executes. Its static transport import has no fetch/DNS side effects. The registration symbol matches the generated preload. Production transport selection is unchanged.

The existing network deployment and reconciliation cases exercise the real fixture spawn, offline Wrangler records and deployment/liveness behavior. The added spaced-root probe exercises offline fetch and DNS. The refusal test was red before implementation and passes with the guard. No existing assertion or fixture expectation was changed or removed.

Read docs/reference-index.md, the deployer SKILL.md and kit/quickref.md, and .claude/guides/testing.md. No documented production behavior changed. The offline seam header now describes the actual argv contract. No AREA.md changed. Debate artifacts are absent as expected for debate: no.

## Evidence

- `check review-diff: 0 implementation/check-review-diff-1792274144592-2705341.log`: complete diff, current commits and trailers.
- `check review-head-equivalence: 0 implementation/check-review-head-equivalence-1792274165432-2750214.log`: reviewed skill files are identical to report head b624f9309; the test-only commit's skill files are identical to 677b34697. Rebase added unrelated landing-census changes from main. Earlier criterion proofs therefore remain applicable.
- Read back `check new-criteria: 1 implementation/check-new-criteria-1792273987026-2631911.log`: all three new criteria red, including `Script not found "spaced"` and refusal unexpectedly exiting 0.
- Read back `check new-criteria: 0 implementation/check-new-criteria-1792274039736-2635691.log`: all three green after implementation.
- Read back `check self-test: 0 implementation/check-self-test-1792274042633-2635844.log`: nine tests green.
- `check review-spaced-deploy: 0 implementation/check-review-spaced-deploy-1792274189406-2764327.log`, read back with akrogon log: dependency setup under the install lock, then `bun run test:cf-pages-deploy` on the reviewed head with TMPDIR containing ` #%+`. 101 pass, 0 fail, 497 assertions across eight files, including network deploy, reconciliation and all nine self-tests. The temporary parent directory was removed by TemporaryDirectory cleanup.
- `akrogon verify` accepted existing receipt eb7e1306-3c5c-491d-b6ce-15f8b2d5b240, tree 7f857237a0325be8bec3e2a351e7b0aac6cb4c8e. Read back the implementation's cheap-check log: `check cheap: 0 implementation/check-cheap-1792274101332-2643039.log`.

Plan command assessment: the plan incorrectly says framework:verify:cheap includes deploy/reconcile. package.json places those tests in test:cf-pages-deploy, so the report used that actual suite under spaced TMPDIR. B repeated that suite on the reviewed head. This proves the named outcome directly, while the required checks receipt remains separate. No planned test or runner configuration was skipped, filtered or disabled by the diff.

## Test-Change trailers

The path rule in /home/ivan/Work/infra/akrogon/src/test-files.ts matches all three changed paths through their test directory.

98225c84beec869d252d560a1759a169cc1e5c76:
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts`: brief done-criteria 1–3, plan D1–D3, spaced-root preload, missing-preload refusal and BUN_OPTIONS absence. Supported by the brief and red/green logs.

59b333345c56652a2dd60a27bdcba766882a7172:
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts`: argv spawn, BUN_OPTIONS removal, plan D1. Supported by brief What and criterion 3.
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts`: argv spawn, registration preamble and preload option, plan D2–D3. Supported by brief criterion 2.
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts`: header comment updated to argv, plan D4. Supported by the changed consumer contract.

Every trailer describes its actual change. No old expectations were altered. No reusable Nit remains to record.


## Merge attempt 63211f56-8bf4-4d8e-b66e-66daa8e6cedc (2026-10-18)

Applied stack, 15 recorded members. No edits, commits, fetch or rebase by B.
Rebase target / built-on base: 54e11496320a27c0ee5b94220a15cd54b9631168.
Tested head: 6499e737d5dff369a458f76553625080d661a0a8.

`akrogon verify --attempt 63211f56-8bf4-4d8e-b66e-66daa8e6cedc` exited 1. Setup passed. Required merge command failed:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '''bun install --frozen-lockfile --backend=copyfile''' && akrogon guard own-modules && sh -c '''bun run framework:verify''''
```

Evidence: `verify verify: 1 implementation/check-verify-1792296579840-1482530.log`, read back using `akrogon log`. The hooks self-test ran 4,227 tests: 4,216 passed, 11 failed. No green merge receipt and no push.

- F1: `leaf single-entry manifests resolve every touched subroutine declared keys` fails because cadence dry-run now declares network_id while the integration assertion requires network_root. The stack changes that manifest in cadence-inputs commit 776c7d38a. This is a direct stack-related contract mismatch.
- F2: `proof extraction check > recorded pair passes with zero findings` fails with `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the matching Complete heading. The stack substantially changes check-extracted-entries.js through extracted-entries commits, including a356b4383. This is a plausible direct cause in the stack and requires repair review against the recorded content.
- F3: Eight unit-outcome-spine cases fail before their assertions with seeded file SHA mismatches for satellite-network-config.json in u7-update-net and u7-review-net. Both satellite-update and rendered-review stages 1–4 fail. Recordings must be checked before claiming their replay passed. No independent cause established in this pass.
- F4: The deploy-suite membership check fails because the command omits wrangler-replay.test.ts. The stack adds that test with pages-replay but changes package.json only for cadence, leaving the newly added test outside the explicit deploy suite list.

Causal evidence: `check merge-red-trace: 0 implementation/check-merge-red-trace-1792296591259-1533860.log` and `check merge-failing-inputs: 0 implementation/check-merge-failing-inputs-1792296598707-1534327.log`. Live diff inspection establishes causes in the stack for F1 and F4, and a plausible cause for F2, so this is not an unexplained-red retry or known-red case.

Disposition: return the red applied stack through check.fix with this attempt ID. Under the stacked ending, the command records member heads and restores the holder's pre-stack branch so its next merge turn can start alone. No repair may be committed on this stack with recorded members.


## Merge attempt ceab0b0f-5895-4465-84ac-225b18a4670d (2026-10-18)

Memberless applied top: 120a3aea51a44f15079dfeb5007da5b9d178fbac.
Built-on base: 54e11496320a27c0ee5b94220a15cd54b9631168.
The range changes only the three reviewed preload files. No manual rebase, code change or repair commit was needed.

`akrogon verify --attempt ceab0b0f-5895-4465-84ac-225b18a4670d` exited 0: `verify merge 120a3aea51a44f15079dfeb5007da5b9d178fbac: green`.
Evidence: `verify verify: 0 implementation/check-verify-1792297356866-1541266.log`, read back with `akrogon log`. Setup also passed. The configured full framework verification completed, including the core integration/browser tests. No advisory failures.

`akrogon phase preload-argv merged --slot B --check --attempt ceab0b0f-5895-4465-84ac-225b18a4670d` returned `ok`, accepting the merge receipt and Test-Change trailers.

Read the test-paths-with-spaces epic and all three leaf briefs for completion context. The prior stack's red evidence remains historical and does not describe this memberless head. Proceeding to the command-owned fast-forward push.
