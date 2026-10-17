# Review B: prep-registry-check

Date: 2026-10-16
Phase: check.review (initial, blind)
Base: 7190ac4b681c13d86036d33056f646adc3eabf22
Reviewed head: e5b5843908e0c26b423e79f985f00c3282162e52
Verdict: ready

## Findings

No Fixes or Nits. No operator actions. No reusable Nit to record.

Reviewed the whole two-file diff against brief criteria 1–4, design exclusions and plan D1–D6. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No code changed during review.

The standalone prep registry read, schema validation, label lookup and host comparison precede its first product-file write. The shared registry reader maps ENOENT, YAMLException and schema failures to DeployHalt INVALID_CONFIG with registry_path, adding validation_errors for schema failures. Other read failures propagate. Existing runner catches therefore write or replace typed error evidence. Bring-up reads the registry before credential resolution, Wrangler execution and Cloudflare-client construction. Join dispatch keeps its recorded hub host semantics. Prep never resolves credentials or writes the registry. Shared writeDone removes stale error evidence for its existing success callers and only tolerates ENOENT.

The fixtureRegistry extraction preserves every existing fixture field and value. No existing assertion or regression test is removed, no runner configuration is changed, and none of the planned proof commands is skipped or narrowed. The six new tests exercise the actual prep/bring-up runners. Registry failures cover all four criterion-1 inputs, including both subcases in the unusable-entry test. Product code confirms existing output files also remain untouched because rejection occurs before any product write.

## Documentation and scope

Opened docs/reference-index.md, .claude/skills/AREA.md and the deploy skill's SKILL.md, kit/quickref.md, subroutines/prep/resolve-deploy-target.md and subroutines/phases/bring-up.md. The named shared-registry path agrees with joinRegistryPath. The new validation enforces the documented intended account and Worker target. No documented successful behavior changes. No AREA.md is changed or deleted. No lesson line is removed. Adjacent headers, zone and output_dir work remains outside this diff.

## Test-Change trailers

Commit 370c09effd47135f100f907bf87c46b2f2c64113 contains the only trailer in base..HEAD:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts new fixtureRegistry() helper plus six tests pinning brief done-criteria 1-4 (typed registry halts, host check, error-file cleanup); planned by prep-registry-check plan.md before product code

The path matches src/test-files.ts via its test segment and .test.ts basename. The cited brief criteria and pre-product plan support the added tests. The sole change to existing fixture setup is a value-preserving typed extraction, not an expectation correction.

## Verification evidence

Read every cited log using akrogon log. Reused current implementation evidence because the reviewed head and test/helper files have not changed. No redundant test rerun or full-suite invocation was needed.

All paths below are relative to this leaf. Each line gives the retained run-check receipt label and exit status.

| Proof | Red before product fix | Green on reviewed head |
|---|---|---|
| C1, planned `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "deploy registry"` | `check c1-prep-registry: 1 implementation/check-c1-prep-registry-1792131644841-146524.log` | `check c1-prep-registry: 0 implementation/check-c1-prep-registry-1792131706233-174931.log` (3 pass) |
| C2, planned `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "workers_dev_url"` | `check c2-workers-dev-url: 1 implementation/check-c2-workers-dev-url-1792131649022-148499.log` | `check c2-workers-dev-url: 0 implementation/check-c2-workers-dev-url-1792131711396-177252.log` (1 pass) |
| C3, planned `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "schema-broken registry"` | `check c3-bringup-registry: 1 implementation/check-c3-bringup-registry-1792131653927-150949.log` | `check c3-bringup-registry: 0 implementation/check-c3-bringup-registry-1792131711877-177582.log` (1 pass) |
| C4, planned `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "clears the error file"` | `check c4-stale-error-cleared: 1 implementation/check-c4-stale-error-cleared-1792131658249-153043.log` | `check c4-stale-error-cleared: 0 implementation/check-c4-stale-error-cleared-1792131712346-177931.log` (1 pass) |

The red C1/C2 runs resolve unexpectedly, C3 exposes the raw schema error, and C4 retains the error file. For C2, the tested pre-product revision omits the host comparison entirely and the mismatch case is red, establishing that the test detects omission of the new behavior. Green receipts postdate the final test/helper changes.

Additional current evidence:

- `check deploy-core-full: 0 implementation/check-deploy-core-full-1792131797042-180724.log`: 323 pass, 0 fail, including the six new tests.
- `check typecheck-deploy-core: 0 implementation/check-typecheck-deploy-core-1792131804619-226303.log`: touched-source typecheck passed.
- `check cheap: 0 implementation/check-cheap-1792131928576-297314.log`: required checks through akrogon verify, reported green for reviewed head. Existing lint warnings do not fail this command.
- `check review-b-inspect: 0 implementation/check-review-b-inspect-1792131976920-426848.log`: clean worktree, exact head, complete commit trailers and diff.
- `check review-b-context: 0 implementation/check-review-b-context-1792131984452-436186.log`: live documentation and changed prep path.
- `check review-b-flow: 0 implementation/check-review-b-flow-1792131995487-453736.log`: registry consumers, bring-up ordering, shared schema and fixture setup.

No live service, credentials or external mutations were required by this leaf.

## Merge attempt 2026-10-16

Attempt: 6b0c892b-dfaf-4fbb-bbe1-8444bb60d442
Prior reviewed head: e5b5843908e0c26b423e79f985f00c3282162e52
Rebase target / rejected run base: 6badb4648009d28db14060a8f86d898fa77c3bfe
Rejected tested head: 61a26911ca56e6f72fbbc80ecc035d8e2bbfaf8c
Members: none.

The command supplied this already-applied top. Clean worktree and matching HEAD confirmed by `check merge-inspect: 0 implementation/check-merge-inspect-1792132184315-574757.log`. Independently computed range-diff maps both reviewed commits unchanged to 48786ebc6 and 61a26911c (`check merge-owner-briefs: 0 implementation/check-merge-owner-briefs-1792132191592-578064.log`). Completion-owner ISSUE.md, EPIC.md and the open epic leaf briefs were gathered. Both logs were read back with akrogon log.

`akrogon verify --attempt 6b0c892b-dfaf-4fbb-bbe1-8444bb60d442` exited 1:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-registry/prep-registry-check/implementation/check-verify-1792132251909-577503.log`

`verify merge 61a26911ca56e6f72fbbc80ecc035d8e2bbfaf8c: red`

Configured failing command exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The failing nested command is:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests
```

Read the failure log through akrogon log. Relevant output:

```text
DeployHalt: INVALID_CONFIG: deploy accounts registry is missing
phase: "validation/preflight"
registry_path: "<scratch>/.temp/csp-spine-tests/prep-<run>/.spec/shared/infrastructure/deploy-accounts.yaml"
(fail) stage 5: runPrep ships the built _headers byte-equal > prep with the analytics-on dist ships the CSP line byte-equal
(fail) stage 5: runPrep ships the built _headers byte-equal > prep with a baseline-only dist (analytics off) still ships headers
3712 pass
2 fail
```

### F1: CSP spine fixture lacks the newly required registry

Real source: required framework verification runs .claude/hooks/tests/csp-spine.test.ts stage 5. Its runSpinePrep helper (lines 300–355) creates a scratch repository and writes a prep handoff with account_label primary and workers_dev_url https://csp-spine-fixture.tamdoma.workers.dev/, but never creates the derived deploy account registry. The new readRegistry in runPrep correctly rejects that fixture. Consequently both real header-shipping regression tests stop before their assertions and the required merge check is red.

Trace: the failure log names runSpinePrep at csp-spine.test.ts:346 and deploy-core.ts:2071; `check merge-red-fixture: 0 implementation/check-merge-red-fixture-1792132288981-669340.log` captures the helper and both callers. `check merge-red-source: 0 implementation/check-merge-red-source-1792132280300-665393.log` confirms the rejected diff is the reviewed two files.

This is caused by the leaf's new prep prerequisite, so the unrelated-red retry rule does not apply. It needs a test fixture update, outside merge's mechanical repair cases. Return to A through check.fix. Add a schema-valid registry at the path derived from fixture.projectConfigPath, matching the existing account label and host. Preserve the header assertions and use the real registry schema. Include the required Test-Change trailer citing the new prerequisite in this leaf's brief. Reproduce red on this rejected head, prove green after the repair and rerun the exact failed verification through the prescribed lifecycle commands. No code was changed or committed during this merge attempt, and nothing was pushed.

The first check.fix call was refused by requireFrozenCitations because main's prep-docs changes altered the frozen deploy-core.ts blob since planning. The command requested a Test-Change trailer for that source path. Added only empty citation commit a78b8114e, supported by prep-docs criterion 1 and this leaf's criteria 1–4, with no tree change: `check merge-handoff-citation: 0 implementation/check-merge-handoff-citation-1792132325261-686894.log` (read through akrogon log). The failed verification above remains the current tree's evidence. Retrying the check.fix handoff under the same attempt.

## Re-check after check.fix — 2026-10-16

Verdict: ready. F1 resolved. No new Fixes, Nits or operator actions.

Prior reviewed base/head: 7190ac4b681c13d86036d33056f646adc3eabf22 / e5b5843908e0c26b423e79f985f00c3282162e52.
Rejected merge base/head: 6badb4648009d28db14060a8f86d898fa77c3bfe / 61a26911ca56e6f72fbbc80ecc035d8e2bbfaf8c.
Repair start (same tree as rejected head): a78b8114e56b9f4acd307ba03ddffad9d70c1c6b.
Handed-off and reviewed base/head: 6badb4648009d28db14060a8f86d898fa77c3bfe / c0e076395a21be600c6198ee3d5f49723b311474.

Independently ran range-diff from the report's prior reviewed range to its handed-off range. Both original commits are unchanged. Added commits are the previously recorded empty citation a78b8114e and fixture repair c0e076395. Reviewed only those additions, not main's commits. Working tree is clean. Evidence: `check recheck-b-repair: 0 implementation/check-recheck-b-repair-1792132575839-812842.log`, read back using akrogon log.

The repair writes the registry inside the existing scratch root at the same four-parent-derived spec path prep reads. Its primary label and tamdoma subdomain match the existing handoff and URL. The real runPrep reader validates this fixture against the actual schema. It copies no schema-required-field list or validator. Existing success and failure cleanup removes the scratch root including the new registry. No assertion, test case, runner configuration or product code changes. Opened the unchanged quickref shared-registry documentation and the real registry schema. No documented behavior changed, no AREA.md changed and no lessons removed.

### Trailer review

All trailers in target 6badb4648..HEAD were inspected:

- 48786ebc6: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts new fixtureRegistry() helper plus six tests pinning brief done-criteria 1-4 (typed registry halts, host check, error-file cleanup); planned by prep-registry-check plan.md before product code`. Unchanged and accepted in initial review.
- a78b8114e: `Test-Change: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts retain prep-docs brief criterion 1 output_dir halt clarification from main alongside prep-registry-check brief criteria 1-4 registry validation and stale-error cleanup; no test expectation changed`. Empty citation commit already recorded at merge, supported by the stated briefs.
- c0e076395: `Test-Change: .claude/hooks/tests/csp-spine.test.ts runSpinePrep writes a schema-valid deploy-accounts.yaml at the derived spec path; required by this leaf's new runPrep registry prerequisite (brief criteria 1-4)`. Valid citation for the necessary fixture prerequisite. The file matches src/test-files.ts by its tests segment and .test.ts basename. No existing expectation is corrected or removed.

### Repair verification

Read all logs below via akrogon log. The report records the rejected merge invocation, rejected and rerun base/head, reproducing command and arguments, red result on the citation-only equivalent of the rejected tree, and green result on the repaired head. That satisfies the red-merge repair evidence requirement. The exact configured rejected command remains recorded in the preceding merge entry.

Reproducer: `bun test --timeout=60000 ./.claude/hooks/tests/csp-spine.test.ts -t "ships the built _headers"`.

- `check checkfix-csp-spine-red: 1 implementation/check-checkfix-csp-spine-red-1792132408935-725092.log`: both cases halt INVALID_CONFIG for the missing registry on a78b8114e, whose tree equals rejected 61a26911c.
- `check checkfix-csp-spine-green: 0 implementation/check-checkfix-csp-spine-green-1792132428292-734495.log`: both cases pass on c0e076395.
- `check checkfix-csp-spine-full: 0 implementation/check-checkfix-csp-spine-full-1792132542612-792777.log`: `bun test --timeout=120000 ./.claude/hooks/tests/csp-spine.test.ts`, 20 pass, 0 fail on c0e076395, including cleanup and existing header regressions.
- `check checkfix-proof-deploy registry: 0 implementation/check-checkfix-proof-deploy%20registry-1792132488768-762482.log`: criterion 1, 3 pass.
- `check checkfix-proof-workers_dev_url: 0 implementation/check-checkfix-proof-workers_dev_url-1792132489236-762791.log`: criterion 2, 1 pass.
- `check checkfix-proof-schema-broken registry: 0 implementation/check-checkfix-proof-schema-broken%20registry-1792132489714-763162.log`: criterion 3, 1 pass.
- `check checkfix-proof-clears the error file: 0 implementation/check-checkfix-proof-clears%20the%20error%20file-1792132490178-763560.log`: criterion 4, 1 pass.
- `check cheap: 0 implementation/check-cheap-1792132525050-767514.log`: required checks through akrogon verify, green on committed c0e076395.

The criterion commands retain the plan's test path and filters. All current green evidence follows the repaired fixture and unchanged product/test inputs. Reused these runs without redundant reruns. The complete merge check will run on the next prepared merge top. No reusable Nit remains to record.

## Merge attempt 2 — 2026-10-16

Attempt: 4aa6cc04-3483-481e-9ed5-25a9b6f6fcdc.
Built-on base: 6badb4648009d28db14060a8f86d898fa77c3bfe.
Tested/rejected head: c0e076395a21be600c6198ee3d5f49723b311474.
Members: none. No code changed, no commits, no push.

Confirmed clean worktree, exact requested top and gathered completion-owner briefs: `check merge2-inspect: 0 implementation/check-merge2-inspect-1792132647126-850010.log` (read back with akrogon log).

`akrogon verify --attempt 4aa6cc04-3483-481e-9ed5-25a9b6f6fcdc` exited 1, reporting `verify merge c0e076395a21be600c6198ee3d5f49723b311474: red`. Kept failing merge-check log: `implementation/check-verify-1792132956919-850181.log` (read through akrogon log).

Configured failing command exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing nested command:

```sh
bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts
```

Failure output:

```text
framework:verify:rest-a | test:satellite-fixture-network | RUN 1 FAILED
framework:verify:rest-a | test:satellite-fixture-network | STEP_FAIL per-site-deploy-preflight: INVALID_CONFIG: deploy accounts registry is missing
framework:verify:rest-a | test:satellite-fixture-network | Exited with code 1
```

### F2: Satellite-network prep fixture also lacks the required registry

F1's CSP cases now pass in the full merge run. A second real required integration runner, `test:satellite-fixture-network`, invokes runPrep from `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:551` with a synthesized project_config_path, account_label cf-fixture-a and a fixture.workers.dev host, but supplies no registry at the derived path. The new prep validation correctly stops this fixture at per-site-deploy-preflight. Consequence today: the required framework:verify:core command is red, so this head cannot merge.

Evidence: `check merge2-fixture-trace: 0 implementation/check-merge2-fixture-trace-1792132998623-1220515.log` records the real caller, handoff fields and failing step; `check merge2-red-cause: 0 implementation/check-merge2-red-cause-1792132988064-1214780.log` records the exact configured test command and three-file leaf diff. Both were inspected alongside the merge failure log. This has a direct cause in the leaf's new prep prerequisite, so it does not qualify for an unrelated-red retry.

Return to A for fixture repair, preserving the integration assertions and actual runner boundary. Supply a registry at the path this fixture's project_config_path derives, matching cf-fixture-a and the fixture subdomain. Record a narrow reproducer red on the rejected head and green after repair, its command/arguments, rejected and rerun base/head, and current proof. This repeats the same missing-prerequisite mechanism at another caller: explain why the prior repair missed it and search all other runPrep callers and fixture factories for missing registries or mismatching label/host prerequisites, recording the results. No product fallback or relaxed registry check is warranted.

## Re-check round 2 — 2026-10-16

Verdict: ready. F2 resolved. F1 remains resolved. No new Fix, Nit or operator action.

Prior reviewed and rejected head: c0e076395a21be600c6198ee3d5f49723b311474.
Prior reviewed, rejected and handed-off base: 6badb4648009d28db14060a8f86d898fa77c3bfe.
Reviewed handed-off head: 5671429be0a03df9598f45cb41ac457c652f42c0.

Independently computed `git range-diff 6badb4648..c0e076395 6badb4648..5671429be`: the four previously reviewed commits are unchanged, with only 537e3b289 and 5671429be added. Inspected their complete repair diff and caller contexts. Clean worktree, exact head and range evidence: `check recheck2-b-inspect: 0 implementation/check-recheck2-b-inspect-1792133412782-1635052.log` (read back with akrogon log).

537e3b289 supplies the schema-valid cf-fixture-a registry at the actual four-parent-derived registry path for the existing satellite handoffs. The fixture subdomain matches all four existing worker URLs. 5671429be supplies the same prerequisite for the manual CSP live-proof prep helper at its existing scratch spec path, matching its primary account and tamdoma URL. Neither change modifies product behavior, existing assertions, runner arguments or external actions. Registry fixtures are validated by the real prep reader, not a copied required-field validator. No documented behavior changed, no AREA.md changed and no lesson was removed. Reopened the unchanged quickref shared-registry contract.

The report explains that F1's search missed script runners outside bun:test and records the broader caller search. Independently searched runPrep and run-prep.ts call sites and confirmed the satellite dynamic call and manual CSP helper. Existing product/criterion-test files are unchanged in this repair. Supplementary evidence: `check recheck2-b-boundaries: 0 implementation/check-recheck2-b-boundaries-1792133423709-1645225.log` (read back with akrogon log). The sweep repair is within F2's requested same-mechanism search.

### Test-Change trailers

Inspected every trailer in 6badb4648..HEAD. The previously accepted trailers for 48786ebc6, a78b8114e and c0e076395 remain unchanged and retain their previous dispositions. New trailers:

- 537e3b289: `Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts execDeployPrep writes a schema-valid deploy-accounts.yaml (cf-fixture-a, subdomain fixture) at the derived spec root; required by this leaf's new runPrep registry prerequisite (brief criteria 1-4)`.
- 5671429be: `Test-Change: .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts emitDeployConfig writes a schema-valid deploy-accounts.yaml at its scratch .spec path; required by this leaf's new runPrep registry prerequisite (brief criteria 1-4)`.

Both paths match src/test-files.ts by test/tests/fixtures segments. Both fixture additions are supported by the brief's registry prerequisite and the traced real prep invocations. No existing test expectation changes.

### Verification

Read the following logs through akrogon log:

- `check checkfix-f2-red: 1 implementation/check-checkfix-f2-red-1792133284726-1531345.log`: `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` on the rejected c0e076395 tree fails per-site-deploy-preflight with INVALID_CONFIG for the missing registry.
- `check checkfix-f2-green: 0 implementation/check-checkfix-f2-green-1792133295343-1535172.log`: the identical reproducer on the repaired fixture reports real prep x4 passing, run2_status ok, 356 deterministic files and no mismatches, with contract, boundary and negative suites passing.
- `check cheap: 0 implementation/check-cheap-1792133363937-1565047.log`: required akrogon verify checks green on committed 5671429be.

The implementation report records the rejected merge attempt, failing nested command, exact reproducer and arguments, red rejected-tree result, base/head for rejected and repaired runs, and green result. The preceding merge entry records the full configured command. The satellite green run covers the latest change to that runner and its inputs. The additional manual proof fixture is inspected but its live proof was not run, consistent with this leaf's no-live-call scope.

Retained the previous four criterion proof receipts because product code, their test file, helpers and inputs did not change in these fixture-only commits. No filters or runner configuration were changed. No additional checks were needed for this re-check. Full merge verification remains required on the next prepared top. No reusable Nit remains to record.

## Merge attempt 3 — 2026-10-16

Attempt: dac6bea2-a63b-49f1-ad82-95acb751b0d9.
Built-on base: ed26213a659491ad83a28faaeb5d4471421b7169.
Prior reviewed head: 5671429be0a03df9598f45cb41ac457c652f42c0.
Prepared/tested top: b9b32e8c91129b283676d69634dfacc09deeffc5.
Members: none.

Confirmed clean worktree and requested top. Independently computed range-diff maps all six reviewed commits unchanged onto the new base. Gathered issue/epic completion-owner briefs. `check merge3-inspect: 0 implementation/check-merge3-inspect-1792133475768-1678189.log`, read back with akrogon log.

`akrogon verify --attempt dac6bea2-a63b-49f1-ad82-95acb751b0d9` exited 0:

`verify merge b9b32e8c91129b283676d69634dfacc09deeffc5: green`

Full required merge-check evidence: `implementation/check-verify-1792133778020-1678356.log` (read through akrogon log). Both fast and core stages passed, including the CSP and satellite-network fixture regressions. No advisory commands are configured. No additional repairs or commits were made.

`akrogon phase prep-registry-check merged --slot B --check --attempt dac6bea2-a63b-49f1-ad82-95acb751b0d9` returned `ok`, accepting the tested top and its citations. Proceeding with the command-owned fast-forward push and completion move.
