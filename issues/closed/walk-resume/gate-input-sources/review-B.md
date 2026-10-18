# Review B: gate-input-sources

Date: 2026-10-17. Phase: check.review. Verdict: **fix**.
Base: `b800b57920d74f10898f0f475bb6433efe9086f9`.
Reviewed head: `0341bf68c0b5577005321107d54482c2554ee708`.
Initial blind review. No peer review read. Debate artifacts are absent as expected for debate off. No code changed or commits made.

## Fixes

### F1: Default Astro route still lacks the required build-root input

The real `draft()` resolver, using the shipped `phases/whole-skill-default` receiving manifest and the default route, returns `RESOLVED` with only `output_path`, `project_name`, and `site_url` in inputs and `log_path`/`deliverable_dir` in outputs. It carries no `project_path`. `validateHandoffSchema()` reports no missing `project_path` error. The manifest's `outputs: project_path` declaration does not populate the dispatch handoff: `createDraftHandoff()` copies existing outputs and the resolver only requires the two standard output keys.

Real source: an operator's ordinary default-route full Astro build, resolved through `handoff-resolver.ts:739-750,1048-1120`. The default route is explicitly listed on the shipped Astro gates. `bindDeclaredKey()` reads handoff inputs and outputs, not the subroutine's future result (`skill-completion.ts:1021-1038`). Consequence: completion cannot bind `${project_path}` or derived `${dist_root}`, so the build is blocked after work rather than refused before it.

This violates brief criterion 4 and design decision 1.1's requirement that a typed output binding actually be carried. Plan D3's claim that declaring this output satisfies carriage is contradicted by the live resolver. Require the chosen build-root field on this receiving route too, consistent with the locked design, and cover its missing-value admission outcome.

Evidence: `check review-default-admission: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-review-default-admission-1792264389675-139128.log`. The real draft is `RESOLVED`, has no project_path, and prints `DEFAULT ADMISSION project_path errors []`.

### F2: Static proof proves declarations instead of guaranteed bindings

In `.claude/hooks/tests/gate-input-sources.test.ts:45-110`, optional inputs are accepted unconditionally, all variant requirements are unioned without evaluating `when`, and every declared output is accepted without exercising producer-to-handoff carriage. Route contexts discard phase/blueprint conditions. The absent-value test checks a different design-system handoff and does not establish carriage for these supposed sources.

Real source: the shipped Astro `composition-coverage` gate always binds `component_library_path` and `composition_maps_path` on `build-verify` and `page-assembly-finalize`, but those receiving contracts permit their absence. The new optional declarations in page-assembly-finalize make this proof green without supplying a value or requiring one. F1 independently demonstrates the same false positive for a declared output using the real resolver. These are current shipped gate contracts, not invented placeholder names.

Consequence: criterion 5's green result certifies handoffs whose gates fail unbound. Design decision 1.1 explicitly requires required receiving inputs, active `when` variants, or typed outputs actually carried by dispatch. Correct the oracle to evaluate those contracts and real carriage, then resolve the shipped violations it exposes. Do not treat declaration-only optional values or inactive variants as guaranteed sources.

Evidence: the same kept `review-default-admission` run executes a temporary copy of the existing oracle against the shipped optional `component_library_path` binding. It reports zero violations where a guaranteed-source check must reject it. The original nine tests pass while both review checks fail. The temporary copy changes import locations only and adds two review checks. Its directory is removed on exit. This is a criterion-5 outcome failure, not an unrelated coverage request.

### F3: Criterion 1's claimed proof still supplies design_system_path

At `.claude/hooks/tests/gate-input-sources.test.ts:343-352`, the helper creates and carries `design_system_path` unless `targetedPath` is explicitly null. The default-route success at line 479 omits that option, so the test still supplies the key real create runs lack. It only checks a completion message and never attempts admission of the next design skill.

Criterion 1 explicitly requires a successful default completion without that key and admission of the next design skill. Neither required outcome combination is exercised by the claimed proof. The edited verification-gates test removes the key only in default/targeted failure cases, not a successful default run. Change the default success fixture to omit the key and exercise subsequent admission through the existing lifecycle harness. Record a current green run after the test changes and the required deliberate-break evidence. This is a material missing done-criterion proof, not a claim that the route split itself is wrong.

## Verification

Read back the implementation logs with `akrogon log`:

- `check gate-input-sources-static: 0 .../implementation/check-gate-input-sources-static-1792264252744-88741.log`: 9 pass. Tests include the helper/oracle gaps above.
- `check verification-gates-edited: 0 .../implementation/check-verification-gates-edited-1792264254876-89955.log`: 34 pass.
- `check contrast-self-test: 0 .../implementation/check-contrast-self-test-1792264256565-90929.log`: self-test passes.
- `check cheap: 0 .../implementation/check-cheap-1792264292860-93266.log`: existing committed-head `akrogon verify` receipt. No code changed since that run, so the full checks were not repeated.
- `check review-default-admission: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-review-default-admission-1792264389675-139128.log`: original nine cases pass, two added review checks fail. Setup ran under the configured install lock. Failure is directly causal to the reviewed oracle and criterion gaps, so no unrelated-red retry or known-red procedure applies.

Earlier probe attempts had shell-quoting/module-resolution problems and are superseded by review-default-admission. No proof relies on those attempts. No live services, grants, or operator actions were needed.

## Test-Change trailers

- `90a3cdc8e`: `.claude/hooks/tests/verification-gates.test.ts` cites #262 and the former vacuous-pass fixture. Accepted: the brief/design explicitly require replacing that expectation and removing the fabricated input. Unrelated lifecycle assertions remain.
- `0341bf68c`: `.claude/hooks/tests/gate-input-sources.test.ts` cites truncated gate metadata and pending-state-only unbound details. The actual emitter/binder behavior supports changing those output expectations. The replacement absent-value assertion alone does not prove the exact pending error code, and it does not repair F2/F3. The required file paths match `src/test-files.ts`'s path rule.

The recorded targeted runs are after the latest test changes and use the planned commands. No planned runner was skipped, filtered, or disabled in this diff.

## Documentation and scope

Opened the skills and hooks area entries, reference index, design-create-design-system SKILL.md, Astro receiving procedures, validation guide, and Astro post-build-gate documentation. The documented binder consumes carried inputs/outputs and fails missing values, corroborating F1/F2. The changed gate descriptions describe the intended route-specific files. No AREA.md changed. No lesson removals, new dependencies, or runtime admission-policy expansion occurred.

## Nits and operator actions

None retained. No operator action blocks this review.

## 2026-10-17 check.repair

Reviewed both initial reviews for head `0341bf68c0b5577005321107d54482c2554ee708`. A recorded no Fixes. B F1 is repaired. B F2/F3 remain for A under the skill's explicit test-correction/proof-case exceptions.

### F1 repaired

- Reproduction commit: `870f85410`. Adds one admission regression for an ordinary default Astro handoff with the receiving procedure's other required values but no `project_path`. Existing assertions and fixtures are unchanged. Its Test-Change trailer cites F1's actual default-route source and brief criterion 4.
- Fix commit: `f2744bc6b`. Adds required path input `project_path` to `phases/whole-skill-default.md`. No runtime resolver or fallback is added. Appended one implementation note to the plan because its D3 omitted the default receiving route despite brief criterion 4 and design decision 1.4.
- Red: `check repair-f1-red-current: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f1-red-current-1792264472207-165291.log` shows the new missing-field assertion failing, with the original nine cases passing.
- Green: `check repair-f1-green-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f1-green-current-1792264473526-166054.log` shows all ten cases passing with the manifest correction. This reruns the planned proof authored by A in addition to B's one reproduction.
- The first draft of B's reproduction compared a complete error array element with a prefix. Corrected B's own new test before finalizing its reproduction commit, then demonstrated that final version red before the manifest repair and green after. No pre-existing expectation was corrected.
- `check repair-verification-gates: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-verification-gates-1792264485297-171420.log`: 34 pass on committed repaired head. The unchanged contrast script/fixtures retain their prior self-test evidence. All cited proof logs were read back with `akrogon log`.

The route search in `check repair-f1-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f1-context-1792264445750-152033.log` confirms every gate carrying project_path lists exactly default, build-verify, and page-assembly-finalize. Their receiving manifests now all require the field. F2's other optional placeholders remain explicitly open, not certified by the still-green flawed oracle.

### Handed to A

- F2: correction of the existing static proof's expectations/oracle is excluded from B repair. Criterion 5 already has a runner and contract readers in `gate-input-sources.test.ts`; replace unconditional optional/variant/output acceptance with active required contracts and real carried-output evidence, and resolve the shipped violations this exposes as F2 requests. Its current green is not acceptance evidence for F2.
- F3: criterion 1 lacks a case the existing `runDesignSystemCompletion` helper and verification lifecycle harness can run. Omit `design_system_path` on default success, then prove the next design skill is admitted. This is the explicit missing-proof-case handoff exception, not absent machinery. Record current green and deliberate-break evidence after correcting the case.

No operator action, widened grant, live-service mutation, or reusable Nit is open. B wrote no additional tests beyond the one F1 reproduction.

Final validation: `akrogon verify` on committed head `f2744bc6b782c32b0599c1f565e0e9067683fe68` returned `verify leaf ...: green`, with `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-cheap-1792264507489-167904.log`. Read back with `akrogon log`. No merge_checks ran. The worktree has no uncommitted code changes. Destination requested: check.fix for A's F2/F3 handoff.

## 2026-10-17 check.review after check.fix

Verdict: **fix**. Reviewed head: `ec89112425a15342a8ec091865e4d7cfecb7fa7d`. Refreshed base: `77fe461d005a3f5bbb3f670ca55c779a1e88eb9e`.

Computed the required range-diff myself: `git range-diff b800b57920d74f10898f0f475bb6433efe9086f9..0341bf68c0b5577005321107d54482c2554ee708 77fe461d0..ec89112425a15342a8ec091865e4d7cfecb7fa7d`. The two initial commits are unchanged (`=`). B's F1 reproduction/fix replay as `54184f062`/`79095d5ed`; A adds `dfe67af1b` and `ec8911242`. Reviewed those repairs, not main's changes. Evidence: `check recheck-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-recheck-range-diff-1792265041206-578217.log` (read back).

### Earlier findings

- F1 resolved: required project_path remains on the default Astro receiving manifest and its admission reproduction remains intact.
- F2 resolved: optional inputs and merely declared outputs no longer count as guarantees. The oracle evaluates variant conditions against dispatch contexts, counts standard carried outputs, and the corrected proof exposed shipped optional bindings that the product repair now requires. The recorded corrected-oracle red run demonstrates those violations before the manifest changes.
- F3 resolved: the default success fixture explicitly omits design_system_path. The new case shares the sandbox root with the completion process, observes pending state, and invokes the real admission rule for design-create-components. The report records a deliberate wrong-file break and restoration. The final planned test run includes this case.

### F4: New pitch receiving manifest drops the existing startup input contract

Introduced by `ec8911242` at `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md:6-10`. Before this repair, the subroutine had no frontmatter inputs, so `resolveReceivingManifest()` fell back to SKILL.md. The new manifest replaces that contract with only `project_path`; manifests are not merged. Consequently pitch_id, client_slug, genre, output_root, and business_data_path are no longer required on the assemble route.

Real source: the shipped `client-pitch-presentation` blueprint's assemble phase dispatches this route without phase inputs. Its ordinary handoff resolver consumes this receiving manifest. A direct assemble request uses the same path. The real `draft()` probe with project_path and standard output destinations returns RESOLVED with no missing fields and carries none of those five startup inputs. `validateHandoffSchema()` then returns `valid: true, errors: []`. This is representative output from the real resolver and receiving validator, not an oracle-only hypothetical.

Consequence today: the orchestrator admits assembly without the pitch identity, workspace output root, or agency data that SKILL.md Startup steps 3 and 6 still require. A normally resolved assembly request can reach the skill and halt for missing inputs instead of those inputs being resolved/refused at admission. The output_root workspace-artifact-root validation is also lost. This is a receiving-contract regression caused by the repair, not a new acceptance condition.

Preserve the existing required startup inputs while requiring project_path. The smallest fix is to remove the newly added subroutine input frontmatter and retain the existing SKILL.md fallback, whose repaired manifest already requires project_path. Add one admission regression for the assemble route's original required inputs.

Evidence: `check recheck-pitch-admission: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-recheck-pitch-admission-1792265072730-775482.log` (read back). Its output includes `ADMISSION {"valid":true,"errors":[]...}` with only project_path in inputs, while the printed SKILL REQUIRED list includes all six keys. Configured setup ran under the install lock; the probe used the canonical sandbox preload and created no live resources. `check recheck-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-recheck-final-state-1792265085640-877823.log` records the prior no-frontmatter file and the validator's replacement/fallback branches.

### Verification and trailers

Read with `akrogon log`: corrected-oracle red `check-f2-oracle-corrected-1792264889433-428186.log`, final `check-f2f3-final-1792264991651-463112.log` (13 pass), `check-verification-gates-edited-1792264992250-463873.log` (34 pass), and committed-head verify `check-cheap-1792265022709-464690.log` (green). These run after the final changed tests and their manifest inputs. No planned checks were skipped or disabled. Existing complete green evidence was reused; the specific pitch admission concern received the additional live-module probe above.

New Test-Change trailer: `dfe67af1b` names `.claude/hooks/tests/gate-input-sources.test.ts` and cites review F2/F3 and design 1.1. Accepted: it corrects the flawed guarantee oracle, removes the fabricated input on default success, and adds the missing admission case without removing existing regression outcomes. B's replayed reproduction trailer remains accepted. Earlier initial trailers are unchanged per range-diff.

Opened the pitch skill Startup, assembly procedure, shipped pitch blueprint, validation documentation, receiving-manifest resolver, gate admission rule, and sandbox root propagation. No AREA.md or lesson files changed. No retained Nits or operator actions. No commits or code edits in this re-check.

## 2026-10-17 check.repair: F4

Starting head: `ec89112425a15342a8ec091865e4d7cfecb7fa7d`. Repaired the sole open finding F4. F1–F3 remain resolved.

Reproduction commit `07d4931a8` adds one real `validateHandoffSchema()` admission case for the pitch assemble route. A handoff carrying project_path must still report the five missing startup inputs. Its Test-Change trailer cites F4's shipped assemble route and SKILL.md startup contract. No existing test expectations changed.

Fix commit `3f84941c5` removes the newly introduced project_path-only frontmatter from `finalize/assemble-pitch-page.md`. The established no-input-manifest route behavior now selects SKILL.md's complete receiving contract, which already requires project_path along with the five startup inputs and output_root's workspace-artifact-root constraint. This removes the duplicate partial contract rather than maintaining two lists. No resolver or runtime fallback was added, and no brief/design decision changed.

Evidence (read back with `akrogon log`):

- `check repair-f4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f4-red-1792265130685-1112491.log`: new regression fails on missing pitch_id not being rejected; all original 13 cases pass.
- `check repair-f4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f4-green-1792265140061-1165244.log`: all 14 cases pass after the manifest removal, including all five startup-input assertions and A's planned shipped-gate binding proof. Thus the planned proof B did not author still passes on the repaired surface.
- `check repair-f4-verification-gates: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f4-verification-gates-1792265149173-1212017.log`: 34 pass on the committed repaired head. Both planned test files were rerun after the changed test/manifest inputs. The unchanged token-contrast CLI retains its prior self-test evidence.

The previous repair missed F4 because its new subroutine manifest replaced, rather than extended, the skill receiving contract. Inspected the prior repair's complete manifest diff in `check repair-f4-surface: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f4-surface-1792265128590-1110922.log`: pitch assembly was its only newly created receiving input manifest. The Astro changes edit existing receiving manifests and retain their original required fields. No other instance of this replacement regression was introduced by that repair.

No Handed to A items, operator actions, or retained Nits remain. No live services or temporary helper files were used. Verification used the configured install lock and sandboxed hook state.

Final validation: `akrogon verify` returned `verify leaf 3f84941c52102790f3df8e7bc178b86a6855196d: green`. Receipt: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-cheap-1792265173258-1178304.log`, read back with `akrogon log`. No merge_checks ran. `check repair-f4-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-repair-f4-final-state-1792265177542-1309306.log` confirms a clean worktree, passing diff check, and the separate reproduction/fix commits. All findings are repaired. Destination: merge.

## 2026-10-17 merge: stacked attempt red

Attempt: `b98783d6-bd80-4e81-9783-ad8409810daa`.
Rebase target / built_on: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`.
Tested top: `5e596a1959ef8b661188521b6367caeac72db167`.
Holder pre-stack head: `3f84941c52102790f3df8e7bc178b86a6855196d`.
Members: manual-phase-close (tip `55451d38106b15008ce69819c72eceba49174819`), residue-verdicts (tip equals tested top).

Confirmed clean worktree at the exact applied top. No fetch, rebase, code edit, or commit performed. Read the holder's brief/design/plan/report/reviews and completion owner walk-resume/ISSUE.md plus all five leaf briefs before any completion call.

Ran `akrogon verify --attempt b98783d6-bd80-4e81-9783-ad8409810daa`: exit 1, `verify merge 5e596a1959ef8b661188521b6367caeac72db167: red`.

Failing configured merge check, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-verify-1792266298739-2955021.log`. Read back using `akrogon log`; 3833 hook tests pass, seven fail. The hook runner command is `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`.

Failing outcomes and causal fit:

1. `validate-handoff-schema.test.ts:2011`, live required-versus-optional vocabulary scan: schema_recommendations_path conflicts between the Astro skill contract and the three receiving manifests changed by gate-input-sources. The log lists all three receiving manifests.
2. `validate-handoff-schema.test.ts:4732`, default Astro handoff validity: existing fixture lacks project_path and the four newly required gate-bound paths. The log names each missing required input.
3. `validate-handoff-schema.test.ts:4741`, accepted workspace artifact roots: the shared Astro fixture lacks the same five required inputs, masking the intended path validation result.
4. `handoff-resolver.test.ts:1663`, complete synthetic handoff admission: its Astro fixture lacks those same five required inputs.
5. `verification-gates.test.ts:490`, failure guard assertion: the expected source string `if (logPath && failureEvidence === null) {` no longer matches the residue-verdicts completion change.
6. `verification-gates.test.ts:564`, runner-error catch assertion: it still expects nearby `return true;` after runner-error, contradicted by residue-verdicts' changed gate result flow.
7. `phase-actor.test.ts:106,217`, local-business-website opening: it expects project-init checkpoint false, but manual-phase-close correctly changed it to true under that leaf's criterion 1.

`check merge-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-merge-red-cause-1792266308791-3001365.log` records the stack's changed files and confirms all failing outcomes have plausible causes in this stack. This is not an unrelated-red run, so no retry or known-red baseline run applies. Test expectation/fixture corrections belong to A, and the stack has members, so B cannot commit a repair here.

Requested ending: `akrogon phase gate-input-sources check.fix --slot B --attempt b98783d6-bd80-4e81-9783-ad8409810daa`. Under the stacked-red contract this records the rejected member heads, restores the holder, and restarts its turn alone rather than moving the stacked leaves to check.fix. No push or completion broadcast occurred.

## 2026-10-17 merge: memberless attempt red

Attempt: `118b4b9f-348f-4957-9ff2-f3ee349b0ae3`.
Rebase target / built_on: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`.
Tested head / recorded top: `83990b5452e15bbdcb416595a4b93dadec195af8`.
Members: none. Confirmed clean worktree and the applied top. No fetch, rebase, code changes or commits performed.

Ran `akrogon verify --attempt 118b4b9f-348f-4957-9ff2-f3ee349b0ae3`: exit 1, `verify merge 83990b5452e15bbdcb416595a4b93dadec195af8: red`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-verify-1792266736077-3479670.log`. Read back with `akrogon log`. Hook runner: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`. Result: 3808 pass, four fail.

Remaining failures, all causal to this leaf:

1. `validate-handoff-schema.test.ts:2011`: live required-versus-optional vocabulary scan reports schema_recommendations_path on page-assembly-finalize, build-verify and whole-skill-default conflicting with the owning skill's optional declaration. Align the live skill/receiving contracts with the gate-required decision, rather than relaxing the scan.
2. `validate-handoff-schema.test.ts:4732`: the default Astro handoff fixture lacks project_path, component_library_path, composition_maps_path, analytics_config_path and schema_recommendations_path. The error output names all five.
3. `validate-handoff-schema.test.ts:4741`: the artifact-root acceptance fixture lacks the same five inputs, so it fails before establishing the intended valid-root result.
4. `handoff-resolver.test.ts:1663`: the complete synthetic Astro handoff fixture lacks those five inputs, contradicting its validity expectation under the updated receiving contract.

The prior stack's residue-verdicts and manual-phase-close failures are absent on this memberless head. `check merge-single-surface: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-merge-single-surface-1792266681495-3482865.log` records this attempt's memberless batch and changed manifest files, confirming the current red has cause in this leaf. No unrelated-red retry or known-red run applies. Updating the existing test fixtures/expectations belongs to A under the merge repair exceptions, so B makes no partial mechanical repair here.

Handoff to A: correct the live manifest vocabulary and the existing valid-handoff fixtures, preserving their original path/admission coverage. Record the rejected base/head above, the exact reproducing full-check command, current fail-before/pass-after evidence, and the planned proof reruns required for a red merge handoff. Destination: check.fix under this attempt. No push or completion broadcast occurred.

## 2026-10-17 check.review: repair of memberless merge rejection

Verdict: **ready**. Prior rebased/rejected head: `83990b5452e15bbdcb416595a4b93dadec195af8`. Reviewed head: `cd0a2d041e975041a409e4b4a32607b21c6a2c14`. Base remains `916a0e59b5f0fe6819f6a55d217bc443bb12a777`. No branch refresh or conflict resolution occurred during this check.fix pass, so reviewed the direct repair diff from the rejected head. One added commit, three changed files. Evidence: `check recheck-merge-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-recheck-merge-repair-diff-1792266917503-4078165.log`.

The four merge failures are addressed:

- The Astro skill's schema_recommendations_path declaration is now variant-required alongside the other design/analytics inputs. This resolves the required-versus-optional vocabulary conflict with the three receiving manifests, without weakening their unconditional gate binding requirements.
- The artifact-root helper and two valid default-route fixtures carry project_path and the four gate-bound artifact paths. All original validity/path assertions remain. The added verified_inputs entries describe those supplied paths. No invalid-root case or admission guarantee was deleted, skipped or disabled.

The repair's two Test-Change trailers name `.claude/hooks/tests/validate-handoff-schema.test.ts` and `.claude/hooks/tests/handoff-resolver.test.ts`, matching the test-file path rule. Accepted: the rejected run's actual missing-input errors establish why those otherwise-valid fixtures became invalid. Adding the required fields preserves their original test intent under brief criterion 4 and design decision 1.1.

Read the red-merge repair entry in implementation/report.md. It records the exact rejected configured command, the narrower reproducing command with both test-file arguments, the red outcome on rejected head/base, the unchanged rerun base, repaired head, and green rerun. The rejected full-run log already records each of the four relevant failures on those files. The narrower green rerun is appropriate under implement-issue's red-merge reproducer rule; it does not replace the next merge attempt's required full checks.

Read back these current proof logs with `akrogon log`:

- `check merge-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-merge-repro-1792266851838-3973272.log`: 394 tests pass across the two files containing all four rejected failures.
- `check f2f3-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-f2f3-final-1792266857763-3978940.log`: all 14 leaf proof/regression cases pass after the final manifest change, preserving F1–F4 repairs.
- Committed-head `akrogon verify`: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-cheap-1792266894061-3982445.log`. The unchanged verification-gates and token-contrast script proofs retain their earlier green evidence. No additional full checks were run during this re-check.

Opened the changed Astro skill contract and validation documentation, which describes receiving-manifest-only admission. No documented runtime behavior changed in this repair beyond aligning the skill vocabulary with the already-required receiving contracts. No AREA.md, lesson, runner or dependency changes. `check recheck-merge-repair-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-recheck-merge-repair-evidence-1792266928637-4106335.log` confirms the unchanged merge base and clean worktree/diff check.

No new Fixes, retained Nits, operator actions, or code edits. All earlier findings and this leaf's four memberless merge failures are resolved for re-entry to merge. The merge seat still runs the required full checks on its next recorded top.

## 2026-10-17 merge: attempt 733316a7 red in core suite

Attempt: `733316a7-b726-4b07-a81d-627ade1c9682`. No members.
Rebase target / built_on: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`.
Tested head / recorded top: `cd0a2d041e975041a409e4b4a32607b21c6a2c14`.
Confirmed a clean worktree at the supplied top. Read the completion owner's issue index and all five leaf briefs. No code edits, commits, fetch or rebase performed.

Ran `akrogon verify --attempt 733316a7-b726-4b07-a81d-627ade1c9682`: exit 1. The fast stage, including the full hook tests, completed and the core suite ran. The core suite has one actual failing test: `satellite token gate accepts valid YAML and rejects malformed contracts` in `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js:401`. It expects the satellite gate's legacy phase value `per-site-design-system`, but this leaf's D2 changes that gate to `routes: ["satellite"]`, so the actual phase property is undefined. The failing assertion pins the old registry binding, not the token script behavior its test title describes.

Failing configured merge command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-verify-1792268032634-321101.log`, read back with `akrogon log`. `verify merge cd0a2d041e975041a409e4b4a32607b21c6a2c14: red`. Failure excerpt: `expected: "per-site-design-system"`, `actual: undefined`, `ERR_ASSERTION`, test location `pipeline-contract.test.js:401`. The failing core task is `test:sb-bootstrap-image-slots`; the other printed `FAIL case.first-fails/second-fails` messages are expected output of a passing failure-aggregation fixture, not additional failing tests.

The cause is directly in this leaf's gate JSON change, so no unrelated-red retry or known-red run applies. This is an existing test-expectation correction and is excluded from B's mechanical merge repair. Hand to A: update the registry-binding expectation to the route contract, retain the test's valid/malformed token checks, and provide rejected-head red and repaired-head green reproducer evidence, normal leaf proof, and the red-merge report fields. No push or broadcast occurred. Requested destination: check.fix under this attempt.

## 2026-10-17 check.review: satellite registry expectation repair

Verdict: **ready**. Rejected/prior reviewed head: `cd0a2d041e975041a409e4b4a32607b21c6a2c14`. Reviewed head: `ffe7feca707a5b057ece2b43a9183c1954fdb2fc`. Base: `916a0e59b5f0fe6819f6a55d217bc443bb12a777`. No refresh/rebase during this repair, so reviewed the direct diff. One commit changes only the registry-binding assertions in pipeline-contract.test.js. Evidence: `check recheck-satellite-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-recheck-satellite-repair-diff-1792268181532-2544764.log`.

The corrected assertion requires routes exactly `["satellite"]`, matching plan D2 and the live gate registry. The test's valid, malformed, missing-field, invalid-color, symlink/canonical and divergent-path checks remain unchanged. No runner or test is skipped or disabled. The Test-Change trailer names the exact modified test file and cites the real merge rejection caused by D2; accepted. No documented behavior changed in this test-only repair. All earlier behavior findings remain resolved.

Read back with `akrogon log`:

- `check merge-repro2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-merge-repro2-1792268087591-2316297.log`: the rejected head reproduces the exact phase-binding failure, with 19 other cases passing.
- `check merge-repro2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-merge-repro2-1792268103726-2343002.log`: all 20 cases pass after the final test edit.
- Committed-head `akrogon verify`: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/gate-input-sources/implementation/check-cheap-1792268160393-2354664.log`.

The report records the rejected configured command and log, the exact narrower reproducer `bun test ./.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js`, its red result, rejected base/head and repaired base/head, plus the green result. The unchanged leaf criterion tests retain their prior passing evidence because this repair changes none of their inputs. No new full check run was needed during review; the merge seat runs its required full checks next.

Clean worktree and passing diff check. No new Fixes, retained Nits, operator actions, AREA.md/lesson changes, code edits or commits during this review. Destination: merge.
