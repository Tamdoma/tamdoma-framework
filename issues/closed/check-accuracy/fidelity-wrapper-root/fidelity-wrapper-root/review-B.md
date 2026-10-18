# Review B

Date: 2026-10-17
Phase: check.review
Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`
Reviewed head: `5a9cc7ebf8229e737eb03fbba318bce3e317dc71`
Verdict: **fix**

## Fixes

### F1. Required library classes can disappear while the gate passes

Location: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:424-430`, and the combined `fidelity-library-wrap-fail/fixture.json` proof.

Source: the real design-create-components recording named by the design, replayed using the committed pass fixture's faithful components. Removing only `text-white` from the recorded Stats root leaves its tag and all other components unchanged. This is the planted class-removal scenario explicitly required by brief criterion 2, on a class actually emitted by the recorded producer.

Consequence: the verifier prints `Library authority: class mismatch for "comp-section-stats"` under `[FINDING]`, then `[PASS] Mockup fidelity checks passed`, exiting 0 even with `--strict`. The new authority selects the correct class string but still sends a missing required class to the non-blocking findings array.

The existing C2 fixture combines a Hero tag mutation with a Content class removal. Its nonzero exit proves the tag half only. Restoring the faithful Hero tag while keeping that exact Content mutation also exits 0. There is no independent test that catches failure of C2's class-removal outcome.

Required correction: make missing required classes on the directly matched wrapped library root fail, preserving the specified variant exception and existing recording results. Prove class removal independently of a tag mismatch with a non-padding class such as the recorded `text-white`. Class order alone must retain its current non-blocking result.

Evidence:

`check review-b-class-isolation: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-review-b-class-isolation-1792269787563-4113942.log`

This diagnostic command succeeded, but records the product's incorrect results: faithful pair exit 0, existing class mutation alone exit 0, required `text-white` removal alone exit 0. The log was read back with `akrogon log`. Reproduce from the reviewed worktree:

```bash
akrogon run-check --name review-b-class-isolation -- python3 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/review-b-class-only.py
```

The retained proof materializes the recorded library and committed component fixtures under the run's temporary directory and removes the project on exit. No live mutation or credentials are involved.

## Scope and contract review

Read brief, design, plan including implementation notes, implementation report, ponytail rules, reference index, Skills/Hooks area entry points, component producer contract and the unchanged fidelity-gate page. This leaf has no positions-B or rebuttal-B artifacts.

The five-file diff implements wrapper descendant selection, missing/ambiguous errors, any-tag built markers and fixture materialization. C1's real recording, C3's missing/ambiguous and different-value cases, and C4's alias and original recording are exercised by the current committed suite. No AREA.md changed. No documented behavior changed beyond restoring the existing producer contract. Leaving the parity checklist unchanged is reasonable because it still describes the intended parity rather than the parser implementation.

No code, test, runner configuration or dependencies were modified during this review. No peer review was read. No operator actions or additional Nits are held.

## Verification

Read back the implementation's current-head test log:

`check internal-gate-function: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-internal-gate-function-1792269684750-4043019.log`

It ran the plan's exact unfiltered `bun test ./.claude/hooks/tests/internal-gate-function.test.ts` command after the final product/fixture changes: 16 pass, 0 fail, including both recording replays and gate hashes. The combined failure fixture does not establish F1's required outcome.

Read back the required check evidence from `akrogon verify` on the reviewed committed head:

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-cheap-1792269716117-4043997.log`

No required check evidence is missing, so the full set was not rerun. No merge checks were run.

Read back the recorded pre-fix planned-test run: `check internal-gate-function: 1 .../implementation/check-internal-gate-function-1792269464151-3905665.log`. It contains 14 pass and 2 fail: wrapper-pass and wrapper-synth failed, while the combined wrapper-fail fixture already passed. This supports the wrapper selection change but does not prove class removal blocks.

Diff, commit trailers and contract inspection were retained in `check-review-b-diff-1792269755543-4094964.log`, `check-review-b-contracts-1792269761756-4098642.log` and `check-review-b-evidence-1792269766814-4102063.log` under `implementation/`, all exit 0. Final context check confirms the unique authoritative leaf, clean worktree and unchanged reviewed head: `check review-b-final-context: 0 .../implementation/check-review-b-final-context-1792269799607-4118550.log`.

## Test-Change trailers

Checked against the installed `src/test-files.ts` path rule and the cited plan/producer sources:

- `a04b7e2b3`: `.claude/hooks/tests/internal-gate-function.test.ts` cites plan C1-C4 and #287 for library-backed replay and negative-output assertions. Valid source and scoped harness extension.
- `5489dc9b6`: the same test path cites plan C1-C4 and #287 for `library`, `libraryFile` and `expectExcludes`. This is an empty citation commit, with no additional test change.
- `5a9cc7ebf`: `fidelity-library-wrap-pass/fixture.json` cites C1 for dropping the mockup's stat marker. The recorded stat producer is a block `<div>`, while the unchanged mockup lane reads semantic section markers. Accepted fixture correction.
- `5a9cc7ebf`: `fidelity-library-wrap-fail/fixture.json` cites C2 for the same stat correction. Accepted for the same producer evidence.
- `5a9cc7ebf`: `fidelity-library-wrap-synth/fixture.json` cites C3/C4 for built root tags and negative assertions. Nested now matches its recorded synthetic library div. Extra's alias intentionally skips parity with its library section, as C4 requires. The retained alias-negative assertions still catch a comparison being applied. These corrections do not waive C2, which remains blocked by F1.

## 2026-10-17 check.repair

Prior reviewed head: `5a9cc7ebf8229e737eb03fbba318bce3e317dc71`.
Repaired head: `57298bf5ad99736d9d5124bf6e44083f67534f2a`.
Disposition: **F1 repaired**, ready for merge. Read both initial reviews. A reported no Fixes. No operator action, locked-decision change, test-expectation correction or handoff remains.

### Repair and commits

- `a75c62a743bbbfd411f9bde03a757ec0f470fd72`: one reproduction test removes only the recorded Stats root's `text-white` class and requires exit 1 from the real verifier. The test failed before the product repair (expected 1, received 0). Its Test-Change trailer cites F1, brief C2 and the recorded producer's actual class. Existing expectations and fixtures were not changed.
- `57298bf5ad99736d9d5124bf6e44083f67534f2a`: wrapped library roots now send a missing required class to blocking errors. Token membership preserves class reordering and additional classes as findings. The existing padding normalization, alias early exit and legacy recording path are preserved. No documented behavior beyond the accepted class-removal criterion changed.

This is the first repair round for F1. Its source and root cause are recorded above. The independent reproduction is the only test written by B. The planned replay suite written by A also passes on the repaired source, independently satisfying the planned-proof requirement. Adding the reproduction alongside the proven product repair addresses C2 without correcting any old test expectation.

### Evidence

All paths below are under this leaf's `implementation/`. Cited red, green and verification logs were read back with `akrogon log`.

```text
check repair-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-repair-b-setup-1792269891065-4165335.log
check repair-b-class-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-repair-b-class-red-1792269891554-4165516.log
check internal-gate-function: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-internal-gate-function-1792269898402-4169006.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-cheap-1792269934442-4174184.log
verify leaf 57298bf5ad99736d9d5124bf6e44083f67534f2a: green
```

Red and green both ran the full planned command, `bun test ./.claude/hooks/tests/internal-gate-function.test.ts`, through run-check. Before: 16 pass, 1 fail, solely the new class-removal reproduction. After: 17 pass, 0 fail, including C1 recorded-library pass, C2 tag/class failures, C3 missing/ambiguous/different-value cases and C4 alias/original recording. All affected criterion proofs were rerun after the final source change. `akrogon verify` ran the required checks on the committed repaired head. No merge checks were run.

`check repair-b-final-state: 0 .../implementation/check-repair-b-final-state-1792269937087-3404.log` confirms the two repair commits, clean worktree and passing diff whitespace check. Commit operations were retained in `check-repair-b-test-commit-1792269897898-4168794.log` and `check-repair-b-fix-commit-1792269904014-4173933.log`, both exit 0.

The optional reference read bundled with `repair-b-diff` exited 1 because the symlink-relative lesson-rule path did not exist. It was resolved to the installed release and read successfully in `check-repair-b-lesson-rule-1792269927123-4190633.log`. This was a documentation lookup failure, not a failed product check. No reusable Nit remains held by B and no lesson was changed.

## 2026-10-18 merge attempt 3954723f-8138-413c-a8db-910e431a95fe

Applied stack tested at `70a97162ba868f0794c0bac1e656830e233a538a`, built on remote base `214021e271be66c6164098ff7efb8f7bdd722720`. Holder plus 15 members: media-identity, motion-probe-scroll, noindex-dist-root, body-links, brand-override, preload-argv, page-draw-preview, file-url-paths, unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay. HEAD matched the supplied top and the worktree was clean. No fetch, rebase, code edit, commit or push was performed by B.

Command: `akrogon verify --attempt 3954723f-8138-413c-a8db-910e431a95fe`.

Failed configured command, exactly as configured:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result:

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-verify-1792285467531-3947287.log
verify merge 70a97162ba868f0794c0bac1e656830e233a538a: red
```

Read the kept log with `akrogon log` in `merge-b-failures`. The hook suite ran to completion: 4147 pass, 11 fail across 282 files. The failure groups are:

- M1. `validate-handoff-schema.test.ts`, `leaf single-entry manifests resolve every touched subroutine declared keys`: `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. The stack changes dry-run's required input from network_root to network_id. Concrete causal fit with cadence-inputs, rather than a transient runner failure.
- M2. `writer-proof.test.ts`, `proof extraction check > recorded pair passes with zero findings`: exit 1 instead of 0, reporting `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the corresponding `blocks[2]` Complete heading. The stack includes extracted-entries consumer changes. This regression requires repair/expectation judgment by the implementation seat, not an expectation edit on a stacked top.
- M3. Eight `unit-outcome-spine.test.ts` failures across the satellite-update and rendered-review recordings, stages 1-4: seeded file SHA mismatch for `.spec/workspaces/seo/satellite-network/u7-update-net/satellite-network-config.json` and `u7-review-net/satellite-network-config.json`. The byte/hash discrepancy is recorded, not waived.
- M4. `prereq-fails.test.ts`, `test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path`: the command lacks `wrangler-replay.test.ts`. The stack adds that file in pages-replay but does not update the deployment test command to include it. Concrete causal fit with the stack.

`check merge-b-cause: 0 .../implementation/check-merge-b-cause-1792285481539-4002083.log` retains the base-to-top dry-run contract diff, package diff, replay test commits and unchanged clean top. `check merge-b-failures: 0 .../implementation/check-merge-b-failures-1792285473314-3999537.log` retains the failing traces and stack changed paths. At least M1 and M4 have direct causes in the applied stack. Therefore the unrelated-red retry/known-red exception does not apply and no redundant full rerun was made.

All completion-owner issue summaries and leaf briefs were gathered in the kept merge-b-owner-briefs, merge-b-issue-context and merge-b-remaining-briefs logs. No completion or broadcast is claimed. This top carries members, so no repair commit is allowed in this pass. Route the red attempt through check.fix so the command records the member heads and restarts the holder alone.

Observed phase result: `stack red; holder turn restarts alone`. The stacked attempt was rejected without a push. The holder remains for its next solo merge turn rather than moving to A's check.fix in this membered attempt.

## 2026-10-18 merge attempt 363d49ba-71a7-4de1-905b-b5d17813fef9

Memberless applied top: `6b1b05aad1699c82a30cfe35fb0dc97f347f03de`, built on `214021e271be66c6164098ff7efb8f7bdd722720`. The clean worktree matches the supplied top and the five-file diff contains only fidelity-wrapper-root. Prior stacked-attempt failures are not a result for this different tree. No fetch, rebase, code changes or commits were needed in this pass.

Command: `akrogon verify --attempt 363d49ba-71a7-4de1-905b-b5d17813fef9`.

```text
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/implementation/check-verify-1792286252894-4015899.log
verify merge 6b1b05aad1699c82a30cfe35fb0dc97f347f03de: green
```

Read the listed log with `akrogon log`. The full configured `bun run framework:verify` completed, including cheap checks, hook tests, integration tests and browser capture checks. There were no advisory commands. The run took roughly twelve minutes with fresh browser captures continuing throughout. No test was stopped, skipped or changed by B.

The leaf belongs to the check-accuracy epic. Its ISSUE.md and leaf brief were read in this pass, and all check-accuracy leaf briefs were gathered during the preceding stack attempt. The producer contract, required class-removal behavior, missing/ambiguous-root failures and variant/recording preservation remain the completed scope. Merge receipt and trailers will be checked before the lifecycle command pushes.

`akrogon phase fidelity-wrapper-root merged --slot B --check --attempt 363d49ba-71a7-4de1-905b-b5d17813fef9` returned `ok`: receipt, top and Test-Change citations accepted. Proceeding with the lifecycle-managed fast-forward push of this tested head.

Final lifecycle result, exit 0:

```text
moved merged
deployed 214021e271be..6b1b05aad169
```

`check merge-final-state: 0 .../implementation/check-merge-final-state-1792286298344-213877.log` confirms local HEAD and origin/main both equal the tested `6b1b05aad1699c82a30cfe35fb0dc97f347f03de`. `check merge-owner-state: 0 .../implementation/check-merge-owner-state-1792286306693-214571.log` confirms phase merged and the enclosing check-accuracy EPIC.md. The completed-folder probe used a nonexistent directory name, but did not affect the push or phase result. No `issue complete` or `epic complete` line was printed, so the broadcast completion trigger was not reached. Sender dependencies were prepared, but no message was sent. This leaf merge is complete.
