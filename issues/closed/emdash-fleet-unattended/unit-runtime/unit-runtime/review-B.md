# Review B: unit-runtime

Date: 2026-10-18. Phase: check.review. Verdict: **fix**.

Base: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0`.
Reviewed head: `6e9ad8be2a98468b52c4d8a1d4d3c71d38168579`.

Read the brief, locked design, plan, report, complete four-file diff, affected schedule-install procedure, its SKILL.md pointers, childEnv and the test-file path rule. Debate is disabled, so positions-B/rebuttal-B are absent as expected. No peer review read. No AREA.md or lesson changes occur in this diff. No code changed or committed during review.

## Fixes

### F1. Criterion 2's clean child launch outcome is not proved

`test/unit-runtime-proof.ts:135-138,167-175` runs `which <tool>` in transient units for bun, node, python3 and git. It never launches python3 or git, and never launches these four tools through the cleaned childEnv environment. The receiver launches Bun in the rendered service and the separate Wrangler version call launches node, but neither supplies the missing four-tool childEnv launch proof. `clean()` also starts from the review process's ordinary environment rather than only the PATH observed from the rendered service, despite the nearby claim that PATH is the only carried environment.

This blocks the explicit outcome in brief criterion 2: a cleaned child given the captured PATH **launches** all four tools through the existing child environment. Executable discovery does not establish that a runtime or wrapper can start without the login environment. The green live log only reports successful resolution and Wrangler execution, so the report's claim that all five criteria are proved is incomplete. This is a named criterion proof gap, not a claimed production failure.

Repair: use the existing transient runner and childEnv to launch harmless commands for each tool under env -i, with the PATH observed from the rendered service, and record a current green proof. Existing machinery supports this. The missing launch cases/capture belong to A under the proof-only handoff rule.

Evidence: `check review-boundaries: 1 implementation/check-review-boundaries-1792275693242-3527441.log` contains the complete proof source. That inspection command's exit 1 is solely its final attempt to read `src/test-files.ts` in the framework repo. The path rule was subsequently read successfully from the registered akrogon repo in `check review-contracts: 0 implementation/check-review-contracts-1792275707920-3546016.log`. The inspection error is not a product check failure. Both logs were read back with `akrogon log`.

### F2. The procedure omits reinstallation after a runtime move

`subroutines/phases/schedule-install.md:40` instructs re-running only when the **checkout** moves. Brief criterion 5 and design Taken 5 require the procedure to state re-running after a **runtime** moves, before removing the old runtime. The plan's D6 narrowed this requirement to checkout moves without a corresponding design change.

Real source: the operator updates or relocates Bun or another runtime while leaving the checkout in place. The generated services retain the absolute Bun executable and the captured runtime directories on PATH (`run-schedule-install.ts:63-65,201-202`). Following the current procedure does not refresh those units before removing the old runtime, leaving scheduled jobs pointing at removed executables or directories. This is the current maintenance action explicitly covered by criterion 5.

Repair: state that schedule-install must also be re-run after a runtime moves, before the old runtime is removed. Keep the existing checkout-move instruction. Review the sentence directly rather than adding a prose wording test.

Evidence: affected procedure and runtime capture read in `check review-contracts: 0 implementation/check-review-contracts-1792275707920-3546016.log`, read back with `akrogon log`.

## Verification evidence

Existing evidence was reused because the head and proof inputs have not changed during review. No full-check rerun was needed. The report records a clean rebase onto the reviewed base, without conflict resolutions.

- `check criterion-tests: 0 implementation/check-criterion-tests-1792275619703-3492185.log`: read back, 26 pass, 0 fail. Covers rendering expectations, both backslash refusals, four missing tools and both service-check failure orderings. The fake exec ignores the environment argument, so it does not itself prove clean runtime launches.
- `check live-unit-proof: 0 implementation/check-live-unit-proof-1792275622556-3492425.log`: read back, both rendered services start with the special-character repo/fleet paths and expected argv/cwd/PATH, pinned Wrangler 4.143.1 fails with exit 127 on the node-less PATH. Accepted for criterion 1 and criterion 2's Wrangler-negative portion. F1 identifies the remaining criterion 2 gap.
- `akrogon verify` recorded green by implementation on the reviewed head, with `implementation/check-cheap-1792275653257-3492843.log` read back. No skipped/filtered planned command or changed runner configuration in the diff. This required check does not run the separate live proof, as planned.
- Red-first logs read back: `check criterion-tests: 1 implementation/check-criterion-tests-1792275421917-3417272.log` (14 failures on old behavior), `check live-unit-proof: 1 implementation/check-live-unit-proof-1792275426837-3418667.log` (real rendered service start fails). Later green runs follow the final test/proof changes. The live red log itself shows the failed start, not the report's more specific CHDIR journal diagnosis.
- `check review-inspect: 0 implementation/check-review-inspect-1792275685238-3520941.log`: clean worktree, exact head, diff and commit trailers, read back with `akrogon log`.

All paths above are relative to this leaf. No live mutations were performed by this review. No operator action is required. No reusable Nit remains.

## Test-Change trailers

The changed-file path rule treats both files under `test/` as test files. All existing test-file modifications have a trailer:

1. `d5dae6b179ad7d5da735aae619bb44d1701ccfe7`: `Test-Change: .claude/skills/admin-emdash-fleet/test/schedule-install.test.ts locked design Taken 1-3 changes the renderer contract and install order; updated ExecStart/WorkingDirectory/Environment expectations and the enable sequence, added refusal and no-enable cases`. Accepted: Taken 1-3 explicitly replace unquoted unit output and enable-before-check behavior. Existing regression checks remain.
2. `712b13e1427f6fbbb4fc5ebf00ee9e09507d914b`: `Test-Change: .claude/skills/admin-emdash-fleet/test/schedule-install.test.ts corrected three planned expectations against locked Taken 1 and brief criterion 4: --fleet is one quoted argument, %% input doubles to %%%% , and a failed service check issues zero enable --now calls`. Accepted: literal argument quoting, percent doubling and no enables after either service failure match those binding sources.
3. `6e9ad8be2a98468b52c4d8a1d4d3c71d38168579`: `Test-Change: .claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts corrected expected argv to the renderer's real four arguments and cwd to the normalized path, citing the observed live output`. Accepted: real Bun argv consists of executable, script, --fleet and fleet path. Removing the scratch path's trailing slash reflects process.cwd(). The bus and node-less PATH adjustments exercise the intended manager and exclude actual system node resolution. These corrections do not waive F1.

## Verdict

**fix** for F1 and F2. Request check.repair. No other concrete product defect found in the reviewed diff. Criteria 1, 3 and 4 have supporting green evidence. Criterion 2 needs launch proof and criterion 5 needs the runtime-move instruction.

## 2026-10-18 check.repair B

Read both initial reviews against head `6e9ad8be2a98468b52c4d8a1d4d3c71d38168579`. A has no Fixes. No operator-only item is open. This is the first repair round.

F2 repaired in `b3bd111f9218b2036f8e7aed83e72fdb83cf84da`, a separate documentation-only commit. Added the brief criterion 5/design Taken 5 requirement as one dated implementation note in plan.md before editing the procedure. The procedure retains the checkout-move instruction and adds: “When Bun or another runtime moves, re-run this script with the new runtime on PATH before removing the old runtime.” No tests or product code changed.

Before evidence: `check repair-before: 0 implementation/check-repair-before-1792275766858-3556190.log` shows the old instruction covering only checkout moves. After evidence: the planned criterion 5 command, `akrogon run-check --name doc-procedure -- grep -n 're-run\|re-run' .claude/skills/admin-emdash-fleet/subroutines/phases/schedule-install.md`, produced `check doc-procedure: 0 implementation/check-doc-procedure-1792275773495-3556746.log`. Read the resulting sentence directly and confirmed both runtime movement and removal order. Both logs were read back with `akrogon log`. No prose assertion test was added.

Commit and clean-worktree evidence: `check repair-commit: 0 implementation/check-repair-commit-1792275778334-3557093.log`, read back with `akrogon log`. The only committed file is the affected procedure. No Test-Change trailer is needed for this documentation file.

Criteria 1, 3 and 4 retain the earlier green proofs because their code, tests, helpers, fixtures, configuration and lockfiles are unchanged. Criterion 2 remains open as F1. No live action or fixture creation occurred in this repair. No reusable Nit is held by B.

### Handed to A

- F1: criterion 2 lacks four harmless tool launches under env -i through childEnv with the PATH observed from the rendered service. The existing `test/unit-runtime-proof.ts` transient runner and childEnv helper can run these cases and capture the service PATH. This meets the skill's proof-only case/capture/recording exception. Add the missing cases and record a current green run with the planned live-unit-proof command.

### Repair verification and disposition

`akrogon verify` on committed head `b3bd111f9218b2036f8e7aed83e72fdb83cf84da` exited 0 and printed `verify leaf b3bd111f9218b2036f8e7aed83e72fdb83cf84da: green`. Evidence: `verify cheap: 0 implementation/check-cheap-1792275807533-3557329.log`, read back with `akrogon log`. No merge_checks ran. Final scope and saved-state check: `check repair-final: 0 implementation/check-repair-final-1792275814427-3566351.log`, read back with `akrogon log`, confirms clean worktree, one changed documentation file since the reviewed head, and passing diff whitespace check.

F2 is closed. F1 remains handed to A. Request `check.fix`.

## 2026-10-18 check.review B re-check

Verdict: **ready**.

Prior reviewed base/head: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0` / `6e9ad8be2a98468b52c4d8a1d4d3c71d38168579`.
Handed-off base/head: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0` / `8529fe3d5f9addcb01e417db89191c154463a668`.

Read the current brief, design, plan including its implementation note, report, skill and references. Reviewed only the repair diff from the prior reviewed head. The report says refresh moved nothing. Independently ran `git range-diff` between the two recorded ranges: all three original commits are unchanged, with only `b3bd111f9` (F2 docs) and `8529fe3d5` (F1 proof) added. No main commits or conflict resolutions enter this repair review.

### Findings resolved

- F1 closed: the cleaned-child loop now actually launches `bun --version`, `node --version`, `python3 --version` and `git --version` through the existing childEnv helper, inside `systemd-run ... /usr/bin/env -i`. The existing run helper rejects nonzero exits. PATH comes from the rendered file, and the receiver and manager assertions independently establish that same PATH reached both services. The proof carries the ordinary variables allowed by childEnv, with no inherited environment beyond those explicit assignments. Its corrected comment no longer claims PATH is the only carried variable. This satisfies the criterion's existing child-environment boundary. The current live proof runs after the proof edit and is green.
- F2 remains closed: read the procedure on the handed-off head. It explicitly requires re-running after Bun or another runtime moves, before removing the old runtime, alongside the checkout-move instruction.

No new defect was introduced by the repair. No product code, runner configuration or planned test command changed. No AREA.md/index/lesson changes occur. No reusable Nit remains with B. No operator action is open.

### Evidence

All paths below are relative to this leaf. Every cited log was read back using `akrogon log`.

- `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1792275907386-3622042.log`: clean worktree, exact handed-off head, both repair commits, complete repair diff, passing whitespace check and current procedure.
- `check recheck-range: 0 implementation/check-recheck-range-1792275915750-3622823.log`: independently computed range-diff confirms only the two repair commits were added.
- `check live-unit-proof: 0 implementation/check-live-unit-proof-1792275850875-3571782.log`: the planned command ran the updated proof, which completed both rendered-unit starts, four child tool launches and pinned Wrangler's node-less exit 127. The proof's success line is reached only after those commands complete successfully. Criteria 1 and 2 now have current evidence.
- `akrogon verify` on `8529fe3d5f9addcb01e417db89191c154463a668` is recorded green in the repair report. Its required-check log, `implementation/check-cheap-1792275887678-3574583.log`, was read back. No code or proof input changed after that run. Criteria 3 and 4 retain their prior green criterion-test evidence because all their inputs are unchanged. Criterion 5 retains the documented procedure check from B's repair and was read directly again here. No rerun is needed for unchanged evidence.
- `check recheck-proof-boundary: 0 implementation/check-recheck-proof-boundary-1792275922485-3623256.log`: checked the service observation/PATH assertions and transient-launch boundary, and independently confirmed absence of both runtime links for `unit-runtime-3571837-{backup,health}.service` and scratch directory `unit-runtime-proof-q78mcM` from A's recorded run. No fixtures were created by this re-check.

### Repair Test-Change trailer

`8529fe3d5f9addcb01e417db89191c154463a668` includes `Test-Change: .claude/skills/admin-emdash-fleet/test/unit-runtime-proof.ts check-issue F1 finding on brief criterion 2: executable discovery did not prove a runtime launches through the existing child environment`. Accepted: the brief requires actual launches. The replacement strengthens the childEnv section from locating tools to starting them, while the earlier PATH-only discovery loop remains. The docs-only repair needs no test trailer. The latest proof run includes this edit.

Both earlier Fixes are resolved. Request merge with verdict **ready**. No code or commits were written during this review.

## 2026-10-18 merge: stacked attempt e740d498-b43c-412d-936f-cf2812128c39

Assigned and tested stack top: `8c433f76209318013daaf5450abea3862cde7861`.
Fetched integration base: `a12e272beefa18cd1e640c4395784d032945cec8` (`origin/main`, printed AKROGON_BASE).
Holder: unit-runtime. Recorded members: upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range, deferred-form-action.

Read the holder's current brief, design, plan, implementation report and both reviews before acting. `check merge-stack-state: 0 implementation/check-merge-stack-state-1792299347347-2716497.log`, read back with `akrogon log`, confirms clean worktree and HEAD equal to the assigned top. No fetch, rebase, code edit, commit or push was performed by this seat.

Ran exactly `akrogon verify --attempt e740d498-b43c-412d-936f-cf2812128c39`. It exited 1: `verify merge 8c433f76209318013daaf5450abea3862cde7861: red`.

Failing configured command, exactly as invoked by verify:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792299425025-2716725.log`, read back through `akrogon log`. hooks:selftest reports 4216 pass, 11 fail. Concrete failures:

- M1. `.claude/hooks/tests/prereq-fails.test.ts:150`: the explicit `test:cf-pages-deploy` command does not contain newly added `wrangler-replay.test.ts`. The stack adds that test and changes package.json. This is a stack-caused coverage contract failure.
- M2. `.claude/hooks/tests/validate-handoff-schema.test.ts:4172`: `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. The stack changes that cadence subroutine's input contract, while the hook test still requires the former input.
- M3. `.claude/hooks/tests/writer-proof.test.ts:261`: the recorded extraction pair returns exit 1 instead of 0, reporting `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the corresponding Complete tier. The stack changes the extraction checker; the recorded regression is red.
- M4. Eight `.claude/hooks/tests/unit-outcome-spine.test.ts` cases fail while materializing satellite-update/rendered-review recordings: seeded file SHA mismatch for the corresponding satellite-network-config.json. These are real failing named replay cases, not runner setup failures.

Causal inspection: `check merge-red-cause: 2 implementation/check-merge-red-cause-1792299434526-2766355.log` contains the stack's changed-file listing and relevant test locations. Read back with `akrogon log`. Exit 2 is an inspection typo naming a nonexistent test-extracted-entries directory in the final rg command, independent of the completed full-check failure. The listing confirms the new Pages replay test, package command change, cadence dry-run contract change and extraction checker changes. Because the required command has concrete causes in the stack diff, the unrelated-red retry/known-red path does not apply. No assertion is corrected by this merge seat.

The skill prohibits repairs on a stack with members. Request `akrogon phase unit-runtime check.fix --slot B --attempt e740d498-b43c-412d-936f-cf2812128c39` to reject this stack, record its member heads on this base and restart the holder alone. No merge preflight or completion call was made, so nothing was pushed, no issue/epic completed and no broadcast is due.

Actual phase result: `stack red; holder turn restarts alone`. This ends the stacked attempt, restores the holder branch and leaves unit-runtime for a new solo merge turn, rather than moving it to check.fix. Stop this pass.

## 2026-10-18 merge: memberless attempt ab9d7954-b02e-476b-ad08-281b08263caa

Assigned top: `fc4baf7c30122d3aaa475819c06d53def3f5beb0`. Integration base: `a12e272beefa18cd1e640c4395784d032945cec8`. No recorded members. Re-read the merge skill, current brief/design, plan, implementation report and both reviews. The command already applied this top, so no fetch or rebase is needed.

`check solo-top-state: 0 implementation/check-solo-top-state-1792299489632-2772732.log` confirms clean worktree and exact assigned HEAD, with only the four unit-runtime files changed from origin/main. `check solo-reviewed-inputs: 0 implementation/check-solo-reviewed-inputs-1792299496655-2773377.log` confirms the installer, childEnv source, criterion tests, live proof and procedure are byte-identical to reviewed head `8529fe3d5f9addcb01e417db89191c154463a668`. Both logs read back with `akrogon log`. Existing criterion evidence therefore remains applicable. No code edit or commit was made.

Started `akrogon verify --attempt ab9d7954-b02e-476b-ad08-281b08263caa` on the assigned top. Completion owner is epic emdash-fleet-unattended; read EPIC.md and its sole unit-runtime leaf brief before any completion call.

Verification exited 0: `verify merge fc4baf7c30122d3aaa475819c06d53def3f5beb0: green`. Evidence: `verify verify: 0 implementation/check-verify-1792300229728-2772821.log`, read back with `akrogon log`. Both required stages completed successfully: framework:verify:fast exit 0 (72.7s) and framework:verify:core exit 0 (665.5s). No advisory commands are configured. No repairs or reruns were needed.

`akrogon phase unit-runtime merged --slot B --check --attempt ab9d7954-b02e-476b-ad08-281b08263caa` returned `ok`, confirming the green receipt and pushed-range trailer preflight for this top. Proceed to the command-owned push and completion; no manual git push is used.
