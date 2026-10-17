# Review B: review-deploy-route

Date: 2026-10-16
Base: `7190ac4b681c13d86036d33056f646adc3eabf22`
Reviewed head: `e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31`
Verdict: **fix**

## Findings

### F1 — Required action-pinning deliberate-break proof is missing

The design's Standing design section and plan criterion 2 require widening `phases/bring-up.md` back to the four-action enum and showing the existing mismatch test turn red. No such result is recorded in the implementation report or kept logs.

The saved base `c2` run (`implementation/check-c2-1792131861247-256572.log`, read with `akrogon log`) fails at the positive `review-deploy` admission, with `phase-route-unknown`, after three assertions. It never reaches the negative-pair loop. The later `c2` runs (`...1792132072502-510912.log` and `...1792132225970-609533.log`) are green with eight assertions. Those runs prove current admissions and refusals, but the base red does not prove the new enum-refusal assertion detects removal of the pinning.

Consequence today: the explicitly required failure signal for criterion 2 is unverified. This is a material proof gap, not a demonstrated product defect. The real boundary under review is the blueprint's earlier-phase `deployment-bringup` dispatch, whose route override must reject `bring-up` paired with `review_deploy` before scripts execute.

Required repair: using the existing runner and test, capture a run on the implemented state with only the bring-up enum widened that fails specifically at the `bring-up`/`review_deploy` refusal assertion. Restore the pinned enum and capture the same command green. Record both kept logs and the temporary change in `implementation/report.md`. Command: `akrogon run-check --name <label> -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "deploy routes pair"`. No new test or product change is requested. Under check.repair's proof-recording rule, this missing recording belongs under Handed to A.

## Review scope and contracts

Reviewed the entire base-to-head diff against brief criteria 1–4, design exclusions and plan decisions. Debate is `no`, so positions/rebuttal artifacts are absent as expected. No peer review was read. Worktree is clean and HEAD unchanged.

The product diff declares exactly `review-deploy: [phases/review-deploy]`, removes this skill's default, pins each routed manifest to its own action, preserves the skill-level four-action enum and variant blocks, and updates both blueprint dispatch instructions including first-pass empty affected_files and repaired paths in the loop. No generic validator change or other skill default change is included.

Traced `validateRouteContracts` → `resolveRouteEntries` → `resolveEffectiveInputManifest` → `validateEnumInput`: the route's subroutine manifest supplies the checked enum. The override takes precedence over the blueprint phase route. Tests mirror live manifests and blueprint content rather than copying route/enum definitions. No deploy script or external service is needed for these admission proofs.

Opened the changed SKILL.md, routed procedure documents, blueprint dispatch section, reference index/area pointers, and unchanged `.claude/workflow/skill-shape-contract.md` Named Routes and dispatch sections. The documented behavior changes are the new review route, per-route action refusal and this skill's default removal. The shared contract still says every skill requires default. The plan explicitly identifies this drift and assigns it to the excluded shared-contracts work, so it is not a separate finding here. No AREA.md changed, and no lesson lines were removed.

## Test-Change trailers

Both commits change `.claude/hooks/tests/validate-handoff-schema.test.ts`, which matches the installed akrogon `src/test-files.ts` path rule.

- `779573b249cc4772f7f7a2a8e98d854b9c400ba9`: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts plan.synthesis — adds the four criterion tests and moves dev-cf-workers-deploy fixtures to their action-matched routes; the deployHandoff inputs widen to the prep set and its route moves to prep so the integer-vocabulary coverage is preserved.` Accepted against design 2c, its fixture-list correction, and plan D5. Moving the integer helper to prep preserves the actual optional integer manifest check.
- `e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31`: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts — the variant-tolerance case moves its bring_up handoff to route: bring-up and supplies that action's required inputs, because the prep route now refuses foreign deploy_action values; the prep-variant tolerance assertion is unchanged.` Accepted against criterion 2 and design 2c. The former prep/bring_up combination contradicts the newly required refusal. The revised case omits prep-only descriptors while supplying the bring-up path inputs.

## Verification evidence

Read all cited saved logs with `akrogon log`. No required check was rerun because the reviewed code and tests are unchanged and current green results exist. No planned check, runner configuration, helper or fixture was skipped or disabled by this diff.

- `check c1: 0 implementation/check-c1-1792132225563-608962.log`: review handoff admitted, exact phase resolved, misspelled route refused. Base red read from `implementation/check-c1-1792131854548-252955.log` (the earlier `...1844796...` attempt is not the useful behavior proof).
- `check c2: 0 implementation/check-c2-1792132225970-609533.log`: four own-action admissions and four enum refusals. F1 describes the missing deliberate-break evidence.
- `check c3: 0 implementation/check-c3-1792132231109-617079.log`: this skill's default refused, another skill's declared default admitted. Corresponding base red read.
- `check c4: 0 implementation/check-c4-1792132231552-618070.log`: both live dispatch instructions contain the fixed route/action references and affected_files. Corresponding base red read. These assertions concern literal contract references, not discretionary prose wording.
- `check handoff-schema-file: 0 implementation/check-handoff-schema-file-1792132200391-581433.log`: 326 pass, zero fail, after the final test edits.
- `check cheap: 0 implementation/check-cheap-1792132265337-625472.log`: report's `akrogon verify` required-check evidence on reviewed head, including contracts and skills scans. No merge checks required in this phase.
- `check review-b-context: 0 implementation/check-review-b-context-1792132329074-688609.log`: live admission/registry trace and installed test-path rule.
- `check review-b-evidence-index: 0 implementation/check-review-b-evidence-index-1792132340366-694016.log`: saved evidence inventory and changed fixture consumers.
- `check review-b-final-inspect: 0 implementation/check-review-b-final-inspect-1792132359904-703119.log`: contract read, fixture isolation, clean diff whitespace, clean worktree and unchanged HEAD.

The first inspection command (`check review-b-diff: 1 implementation/check-review-b-diff-1792132322822-685567.log`) used two incorrect documentation/source paths. Their correct paths were located and read in subsequent inspection commands. This was an inspection error, not a failed test/check.

## Nits and operator actions

None. No live grants or credentials are required.

## 2026-10-16 check.repair

Read both initial reviews against reviewed head `e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31`. A has no Fixes. B has only F1, the criterion 2 deliberate-break recording gap. No product repair, test change, new machinery or operator action is needed.

The worktree is clean and HEAD is unchanged: `check repair-b-state: 0 implementation/check-repair-b-state-1792132436534-738852.log`. No commits were created. Existing green proofs remain applicable. No checks were rerun because all repair work is handed to A and no code or proof input changed.

### Handed to A

- **F1 / criterion 2:** proof-recording exception. Existing tool: `akrogon run-check --name <label> -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "deploy routes pair"`. Missing recording: widen only `phases/bring-up.md` deploy_action enum to its original four actions on the implemented state, capture failure specifically at the bring-up/review_deploy refusal assertion, restore the pinned enum, capture the same command green, and record both logs plus the temporary change in `implementation/report.md`. The existing runner and helpers suffice. No new test is requested.

Next phase requested: `check.fix` for A to finish F1. No open operator actions or B-held reusable Nits.

## 2026-10-16 check.review after check.fix

Verdict: **ready**. F1 resolved. No remaining Fixes, B-held Nits or operator actions.

Prior base/head: `7190ac4b681c13d86036d33056f646adc3eabf22` / `e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31`.
Handed-off and reviewed base/head: `6badb4648009d28db14060a8f86d898fa77c3bfe` / `ed26213a659491ad83a28faaeb5d4471421b7169`.

Computed `git range-diff 7190ac4b681c13d86036d33056f646adc3eabf22..e7820e5a5a937aa1a5ac8cbc18c8a83934e59a31 6badb4648009d28db14060a8f86d898fa77c3bfe..ed26213a659491ad83a28faaeb5d4471421b7169` myself. Both commits are equal (`=`), now `d3457826e` and `ed26213a6`. No added/changed leaf commits or conflict resolutions need repair review. Main's sibling changes are not reviewed as repair. The worktree is clean, HEAD matches the handoff, and the bring-up manifest is restored to only `bring_up`: `check recheck-b-range: 0 implementation/check-recheck-b-range-1792132611103-829189.log`, read back with `akrogon log`.

The report now records F1's temporary enum widening, exact reproducing command, red result, restoration and green result. Read each following saved log with `akrogon log`:

- `check c2-break: 1 implementation/check-c2-break-1792132502264-769412.log`: four positive admissions pass, then the bring-up/review_deploy negative case fails with `Expected: false`, `Received: true`. This is the deliberate-break signal missing from the initial review, not an unresolved failed check.
- `check c2: 0 implementation/check-c2-1792132512328-774946.log`: same test command after restoration, eight assertions, zero failures.
- `check c1: 0 implementation/check-c1-1792132518116-777880.log`, `check c3: 0 implementation/check-c3-1792132518383-778089.log`, and `check c4: 0 implementation/check-c4-1792132518670-778287.log`: remaining planned criterion proofs green on the rebased state.
- `check handoff-schema-file: 0 implementation/check-handoff-schema-file-1792132524101-781603.log`: 326 pass, zero fail.
- `check cheap: 0 implementation/check-cheap-1792132554956-785626.log`: report's fresh `akrogon verify` evidence on the rebased head, green.

No tests or proof inputs changed after these runs. The prior Test-Change trailer judgments remain applicable to the unchanged rebased commits. No further documented behavior changed in this repair, which only supplies the missing recording. No tests were rerun during re-check because current evidence covers the handoff and F1. Requested next phase: merge.

## 2026-10-16 merge

Attempt: `ca99a6b0-cec4-4073-ba02-4a6d21e97406`. Applied memberless top: `ed26213a659491ad83a28faaeb5d4471421b7169`, matching the reviewed head. Worktree clean. No fetch, rebase or code change during this merge pass.

`akrogon verify --attempt ca99a6b0-cec4-4073-ba02-4a6d21e97406` exited 0: `verify merge ed26213a659491ad83a28faaeb5d4471421b7169: green`. Full configured merge check: `check verify: 0 implementation/check-verify-1792133353218-1249136.log`, read back with `akrogon log`. Configured merge_covers includes cheap, so the full verify covers that required check. No advisory commands configured.

`akrogon phase review-deploy-route merged --slot B --check --attempt ca99a6b0-cec4-4073-ba02-4a6d21e97406` returned `ok`, accepting the receipt and Test-Change trailers.

Gathered this issue's leaf brief and all available epic leaf briefs, plus EPIC.md and review-deploy-dispatch/ISSUE.md. Evidence: `check merge-completion-context: 0 implementation/check-merge-completion-context-1792133056759-1258002.log` and `check merge-owner-context: 0 implementation/check-merge-owner-context-1792133065745-1263535.log`. The earlier owner lookup assumed parent brief.md files that do not exist; the actual owner indexes and leaf briefs were subsequently read. The early progress lookup ran before the verify log was finalized and found no log; the finalized log is cited above. Neither lookup was a test/check failure.

Ready for the command-owned fast-forward push under the checked attempt.
