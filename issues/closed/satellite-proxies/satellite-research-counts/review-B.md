# Review B: satellite-research-counts

2026-11-17, initial `check.review`. Verdict: **fix**.

Base: `70633028a9cb9e8d74e828fb8d50f2ca815011e3`.
Reviewed head: `fcd11566f080e947964390ef2a3e2f3e5795190a`.
Reviewed the whole diff, brief, design, plan, report, readiness, affected skill instructions and callers. Initial review was blind. No code was changed or committed.

## Fixes

### F1: The no-minimum path silently drops required review cities

Location: `.claude/skills/arch-discover-providers/scripts/build-providers.ts:427`.

Source and trace: initial provider discovery reads every configured `review_or_comparison` target city and the session's external `provider-observations.json`. `search-providers.md` step 5 requires exactly one client observation for each city. The new filter removes cities with zero observations before the existing exactly-one-client validation can inspect them. An incomplete research file therefore becomes a successful, incomplete dossier instead of reporting its missing client/reference. This is not a minimum-provider-count decision.

The leaf's own `config-two-review-cities.json` requests Austin and Denver, while `observations-under-min.json` contains only three Austin observations. The kept boundary probe calls the real `buildProviders` with those files and no minimum: `{"requested":["Austin","Denver"],"emitted":["Austin"],"active":true}`. The new green no-flag test checks only that some geography exists, so it accepts Denver disappearing. Later `generate-sitemap.ts:474-475` rejects the same missing city as `PROVIDER_GEOGRAPHY_MISSING`, after discovery has reported success.

Contract hit: the retained client/reference protection in design W1, `search-providers.md` step 5, and the skill's output contract of one geography per review city. Keep the optional minimum change, but map every review city through the existing client validation. Prove a small complete city builds without a minimum and a missing city fails its client/reference validation. The existing no-flag case uses an incomplete fixture and will need its input/expectation corrected under the repair split.

### F2: Research instructions permit a rewrite without the required choice record

Location: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md:40-46`.

Source and trace: `arch-discover-providers/SKILL.md` dispatches the real pool research session to this subroutine after an EMPTY preflight or for citation refresh. Step 7 explicitly allows an error-page finding to be answered with a record **or** by replacing the candidate. Step 8 likewise permits a choice record **or** cleaning the value, and Ban obedience says to drop/replace it **or** keep it and record a verdict. Thus a session following the supplied instructions can choose rewrite because of printed pattern/citation evidence and write no choice, reason or evidence. Thin-group count decisions also have no explicit recording instruction.

Criterion hit: brief criterion 4 and standing-design's record requirement apply to both keep and rewrite whenever printed counts/patterns inform the decision. The `choices` property may remain optional when no such decision occurred, but the instructions must require a record for each decision that did occur, including rewrites and group-count judgments. This finding concerns the record contract, not a different opinion about any model choice. No paid call or prose-matching test is needed to correct and inspect these instructions.

### F3: A whitespace-only choice reason passes the function check

Location: `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json:96-102`.

Criterion scenario: brief criterion 4 explicitly requires a non-blank reason. The new definition checks `minLength: 1`, which accepts a string consisting only of spaces. The real observations validator compiles this definition, and build-pools then reports the choice as recorded. The kept schema probe validates `{choice:"keep", reason:"   ", evidence:"formulaic pattern: top-5"}` successfully with no errors. The current test covers only the empty string, so it misses this function-check breach.

Require non-whitespace content for the reason at the schema boundary. The research instructions also require non-blank evidence, whose identical schema constraint has the same problem. Test these blank-value checks without judging the choice or matching its prose.

## Verification evidence

The implementation's current tests are green. They do not catch F1-F3:

- `check build-pools-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-build-pools-full-1794952629610-4158277.log` — read back with `akrogon log`, 43 pass. This run includes the final formulaic-title test correction.
- `check w1-changed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-w1-changed-1794952240137-4112422.log` — read back, 91 pass across smell/page-record/provider tests, plus the duplicate refusal case in prepare-briefs. Later edits do not change those tested inputs.
- `check capacity-kept: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-capacity-kept-1794951835336-4077954.log` — read back, 7 pass. The suite includes the `PAGE_RECORD_GROUP_CAPACITY` assertion at question-records.test.ts:200. Its implementation and inputs are unchanged.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-cheap-1794952731528-4171707.log` — inspected the configured verify result, including fixture-network and typecheck completion. No full suite rerun was necessary for this review.
- `check b-review-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-b-review-contracts-1794952880180-15419.log` — B's read-only local probe, read back with `akrogon log`. It ran the configured setup under the install lock before using dependencies and demonstrated F1 and F3. Exit 0 means the probe completed, not that the demonstrated contracts hold.

Also read the fail-first build-pools, provider and page-record logs, and the current typecheck, smell-consumer and draw-consumer logs. Planned test files/cases still run, with no runner/config filtering introduced by this diff. No proof-command correction is recorded or needed. No claimed green proof predates a later change to the test/helper it proves. Criterion 4's model verdict remains explicitly unproven as the brief permits when no recording exists. The changed research instructions are model-facing input; this review made no fresh recording or paid call.

Count audit: readiness has `grants: []`. No covered launch was made. The leaf has 25 `check-*.log` files and 25 matching `check_end` timing entries, with no unmatched files/entries. These are local setup/tests/probes, with no unexplained paid or live activity. No abandoned capture requires cleanup. The review probe created no fixture or external resource.

## Test-Change trailers

Path classification was checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Trailers in base..HEAD:

1. `937902c7df`: `.claude/skills/_shared/scripts/pool-smell.test.ts` — brief criterion 1/design V7 P14: pattern+share print evidence, duplicate still fails. Supported by the cited source.
2. `937902c7df`: `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — brief criteria 1/3/4, V7 P14/V10 P17: evidence replaces the specified halts, protected rejections remain, choice records added. Supported.
3. `937902c7df`: `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — brief criterion 2/V10 P17: no default 12, explicit flag still halts. This source supports optional minimums, but not the missing-city acceptance described in F1.
4. `937902c7df`: `.claude/workspaces/seo/satellite-network/test/page-records.test.ts` — design leaf architecture/V7: remove per-record smell rejection, retain value checks. Supported. The removed empty-ban case's behavior is covered by the new pattern-acceptance case after the bans argument is removed.
5. `fcd11566f0`: `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — brief criterion 1/V7 P14 corrects the obsolete formulaic-title halt. Supported and rerun afterward in build-pools-full.

The other three commits have no Test-Change trailers and change no existing test files. No lesson line or AREA.md is in the diff.

## Documentation and operator actions

Opened the skills index, discovery skill, research/finalize instructions and quickref for the changed behavior. F2 identifies a current documentation contract defect.

N1: `finalize/build-pools-file.md:24,43` still lists former formulaic/error-title/thin-group halt examples (reproduced by searching that file for `formulaic pattern`, `error-page` and `below minimum`). Those conditional halt instructions do not themselves cause a demonstrated rejection now, so this documentation concern is deferred. Evidence of a real session following them to reject accepted evidence, or a criterion requiring their correction, would promote it to a Fix.

No operator-only action is needed.

## check.repair B, 2026-11-17

Repair base/prior reviewed head: `fcd11566f080e947964390ef2a3e2f3e5795190a`. Repaired head: `ae944b1ce6781a605046ca71b499229e057294c4`. Both initial reviews were read. A-F1 and B-F1 concern the same missing-city filter. B-F2 and B-F3 are repaired below. No operator action or proof-machinery blocker is open.

### F2 repaired: record both outcomes

Commit `ae944b1ce` changes only `search-pools-citations.md`. Before, step 7 permitted a record "or replace the candidate", step 8 permitted a record "or clean the value here", and Ban obedience required a record only for keeping a value. After, steps 7/8 and Ban obedience direct either outcome to step 9. Step 9 now says: "Whenever a printed count or pattern informs a keep-or-rewrite decision, record that decision, its reason and the evidence weighed, including decisions about thin page-record groups. Record rewrites and replacements as well as kept values. Omit `choices` only when no such decision occurred."

This is the record requirement in brief criterion 4. Added one dated implementation note to plan.md before the repair because its checklist did not explicitly require both outcomes and thin-group decisions. No other plan text or design decision changed. Inspected every keep/replace/clean alternative in the subroutine after editing. The planned build-pools proof prints the corrected step-7 instructions and passes. No prose assertion, model-choice test or paid recording was added. The changed model-facing input is this research subroutine, also changed by the initial implementation; the existing fixture research recording was not refreshed.

### F3 repaired: non-blank schema fields

Reproduction commit `18b186535` adds one parameterized boundary test to the existing build-pools suite, covering whitespace-only reason and evidence through the real build CLI entry point and its observations schema. It changes no existing expectation and carries the required Test-Change trailer citing B-F3 and brief criterion 4.

Before the fix, on the prior reviewed product code plus that reproduction, both cases returned build success instead of the schema halt: 43 pass, 2 fail. Fix commit `9a8647975` replaces the two insufficient `minLength: 1` checks with `pattern: "\\S"`. This uses the schema boundary's existing validation and adds no downstream guard or choice judgment. After the fix, both cases and the pre-existing planned proof pass.

### Kept repair evidence

- Red: `check b-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-b-f3-red-1794953081406-168965.log` — `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`, 43 pass, 2 fail, both newly added whitespace cases. This is a reproduced leaf defect, not an unexplained check failure.
- Green: `check b-repair-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-b-repair-proofs-1794953118352-223842.log` — exact planned commands `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` (57 pass) and `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` (7 pass), on committed head `ae944b1ce` after all repair edits. Both outputs were read back with `akrogon log`.

Both runs first executed configured setup under the install lock. The existing planned cases were written before this repair by A and pass on the repaired head. These reruns cover criteria 1/3/4 and the changed schema/test/instruction inputs. Criterion 2's earlier green evidence is retained because B changed no provider script, test, fixture, config or dependency. Its F1 correctness finding remains open. `git diff --check` is clean, the worktree is clean, and no temporary helper was created. No live/paid launch occurred, grants remain unused, and no fixture cleanup was needed. No full verify or merge check was run for this check.fix handoff, as the phase rule requires.

## Handed to A

- A-F1 / B-F1: repair the missing review-city handling together with the existing `no --min-providers flag builds an under-count geography without halting` test and its input. Exception: correcting an existing test expectation/input is reserved to A. That case currently combines a legitimate three-provider Austin count with a missing Denver client and expects success. Preserve no default count halt while retaining the exactly-one-client and per-review-city output contracts. B changed none of those provider files. A's proposed evidence-only drop and B's retained-client concern must be settled against these existing contracts, not by restoring a numeric minimum.

## Re-check B, 2026-11-17

Verdict: **fix**, for missing F1 fail-before evidence only. The product repairs resolve the three original findings.

Prior reviewed base: `70633028a9cb9e8d74e828fb8d50f2ca815011e3`. Prior reviewed head: `fcd11566f080e947964390ef2a3e2f3e5795190a`. B's repair handoff head: `ae944b1ce6781a605046ca71b499229e057294c4`. Current reviewed head: `300d4eff5e495149d06efc54910485c621c933c4`, with the same base. Reviewed only the repairs after the prior reviewed head. A's check.fix did not refresh/rebase the branch, so no range-diff was required. No code was changed or committed in this re-check.

### Earlier findings

- F1: code resolved by `300d4eff5`. Every configured review city now reaches the existing exactly-one-client validation. The corrected no-flag test uses complete under-count cities and asserts both are emitted. The new missing-city case requires `PROVIDERS_SCHEMA_INVALID` naming Denver. The explicit-minimum rejection remains tested. This resolves both seats' missing-city concern without restoring a default count threshold.
- F2: confirmed `ae944b1ce` still requires recording keep and rewrite outcomes, including thin-group decisions, in the actual research instructions. The current proof prints the corrected step 7.
- F3: confirmed `9a8647975` still validates non-whitespace reason/evidence at the schema boundary. Both reproduction cases and the existing choice-acceptance case pass in the current proof.

### F4: F1's regression test lacks its required red run

Location: `implementation/report.md`, check.fix pass, and `.claude/skills/arch-discover-providers/test/build-providers.test.ts` missing-city case.

The repair adds a real regression test for the missing review-city defect, but the artifacts contain only passing runs after the product fix. `check-f1-fix` is 73 pass; `check-checkfix-proofs` is green; the configured cheap check is green. The report records no fail-before run of the new test against the pre-fix product code. The earlier B review probe shows the missing-city output but is not a red execution of this regression test. Thus the required fail-before/pass-after test evidence for this repair is incomplete under check.review's bug-fix proof rule. This is a verification gap introduced by the repair, not a new product defect.

Required evidence: run the new missing-client-city case with the pre-fix provider implementation from `ae944b1ce` (or the prior reviewed head), retaining the repaired test/input. Keep the red output through `akrogon run-check` and record the product revision, test revision and command. Its expected failure is build exit 0 instead of required exit 1. The existing green run on `300d4eff5` supplies the after side while its files remain unchanged. No expectation, product behavior, paid call or new proof machinery needs changing.

### Evidence and scope audit

- `check f1-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-f1-fix-1794953224426-262579.log` — read back, 73 provider tests pass, including both new/corrected cases.
- `check checkfix-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-checkfix-proofs-1794953239245-267657.log` — read back, 144 tests pass across the five planned proof files, plus AC4.1 separately passing. No planned case was skipped or disabled by the repair. The optional AC4.1 filter is unchanged from the earlier proof and does not replace the planned proof files.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-cheap-1794953269488-269739.log` — read back the completed configured verify log, with typecheck, fixture-network and remaining lanes completed successfully. The proof suite ran after commit `300d4eff5`; no later test/helper/input change invalidates it.

New Test-Change trailers since the initial review: `18b186535` names build-pools.test.ts and cites B-F3/criterion 4 for the whitespace boundary reproduction. `300d4eff5` names build-providers.test.ts and cites B-F1/criterion 2 for separating complete under-count cities from a missing client city. Both sources support the changes. Its second trailer names the newly added observations-below-min.json fixture; no old fixture was changed or deleted. The other repair commits change no test files. No runner/config changes, AREA.md changes or lesson removals are present. The retained provider client contract was re-read in search-providers.md; the only changed documentation is the F2 record requirement already reviewed.

No live/paid operation was launched. Readiness still has no grants. There are 31 matching check logs and 31 check_end timing entries, with no unmatched or missing logs. No operator action, abandoned capture or cleanup blocker is open. The earlier N1 documentation concern remains deferred and was not introduced by this repair. No full suite rerun was needed to inspect the current green evidence. Worktree and `git diff --check` are clean.

## check.repair B, 2026-11-17, F4 proof handoff

Head remains `300d4eff5e495149d06efc54910485c621c933c4`. Read the latest re-check and current report. F1-F3 remain resolved, and F4 is the only open Fix. No new red capture has been recorded. No code, test, expectation, fixture or proof command was changed in this pass. Existing green evidence remains current, so no check was rerun. No operator action or missing proof machinery is involved.

### Handed to A

- F4: missing fail-before capture for F1's regression, supporting criterion 2's retained client/reference behavior. Exception: check.repair assigns a proof that lacks only a case/capture/recording runnable with existing tools to A. Use the existing `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` runner and current test/input revision `300d4eff5`, with the provider implementation from `ae944b1ce`. Capture the missing-client-city case failing because the old implementation returns exit 0 instead of required exit 1 through `akrogon run-check`, and record the exact command and revisions in implementation/report.md. Restore/retain the committed repaired implementation afterward. The existing 73-test green provider run and 144-test green proof run on unchanged `300d4eff5` supply the after side. This requires no corrected expectation, new machinery, paid call or product change.

No B-owned Fix remains. Moving to check.fix without running full verification, as required for this handoff.

## Re-check B, 2026-11-17, F4 closed

Verdict: **nits**. No Fix or operator action remains.

Base remains `70633028a9cb9e8d74e828fb8d50f2ca815011e3`. Prior and current reviewed head are both `300d4eff5e495149d06efc54910485c621c933c4`. This pass reviews the new proof/report only. There is no code diff, branch refresh, new commit or Test-Change trailer since the last review. The repaired provider script is restored and the worktree is clean.

F4 is resolved. Read back with `akrogon log`:

`check f4-fail-before: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-f4-fail-before-1794953431088-348732.log`

The captured command is `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t "missing its client"`, with pre-fix provider code from `ae944b1ce` and test/inputs from `300d4eff5`. It runs the intended regression and fails at the build exit assertion: expected 1, received 0. The runner completes normally with one failed test. This is the intended pre-fix product defect, not an unexplained current-head failure. The report records the exact revisions and restoration. The already-read green `f1-fix` (73 tests), `checkfix-proofs` (144 tests plus AC4.1), and configured verify logs on unchanged `300d4eff5` remain valid. No repeat run is needed. F1-F3 remain resolved as recorded in the preceding re-check.

The sole retained B Nit is N1, the unchanged finalize procedure's obsolete conditional halt examples. Its promotion evidence and deferral reason remain those in the initial review. Matched it to the existing active lesson about gate classifications drifting from manual checklists and appended this case/evidence/learning to the registered checkout's `learnings/history/2026-10-08-gate-activation-packaging-checklist-drift.md`. The existing LESSONS.md line already points there, so no duplicate line was added. This is a semantic judgment lesson, not a fixed-pattern check or a gate that rejected valid work, so it needs no seed issue. The history edit is left uncommitted for the operator.

No covered/live/paid operation ran in this review. There are 32 check logs and 32 matching check_end timing entries, with no unmatched or missing logs. No abandoned capture, fixture cleanup or operator blocker remains. Requesting merge with verdict nits.

## Merge B, 2026-11-17: red applied top

Attempt: `f6a81e67-8fbd-460d-b5b1-d69c02b4de30`. Wake: `red`, run `ec53e364-b2b9-48ae-a82c-f8c627f633aa`.

The command already rebased the leaf. Prior reviewed base/head: `70633028a9cb9e8d74e828fb8d50f2ca815011e3` / `300d4eff5e495149d06efc54910485c621c933c4`. Rebase target: `84fd038548b945a3491554f1ed97479836eb27d2`. Rejected/tested top: `a15c06e42f235081bb9af824398531b7f049ee99`. HEAD matches that top and the worktree is clean. B fetched/rebased/committed/pushed nothing.

Read the command's verify record and the kept log with `akrogon log`:

`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-verify-1794954897879-744101.log`

The merge command exactly as invoked is `bun run framework:verify`, exit 1. The runner reached its own final summary and exited normally. It contains these three distinct failing tests:

### F5: Two sibling end-to-end expectations still require removed halts

Nested command exactly as invoked by `test:satellite-anatomy`: `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/`.

Source: the configured merge suite runs `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` against the real pool builder this leaf changes. Its `pool-build negatives` block still expects exit 1 for:

- `formulaic record title halts POOLS_SCHEMA_INVALID`, line 444, failing at the shared assertion on line 421: `Expected: 1, Received: 0`.
- `topic_hub group below minimum names group plus have plus need`, line 475, same failure: `Expected: 1, Received: 0`.

These expectations contradict brief criteria 1 and 3 / design V7 P14 and V10 P17. The changed builder correctly accepts these patterns/counts as evidence, so the stale expectations make the real merge check fail. The targeted planning tests did not include this sibling file. Fixing these expectations is reserved to A under the merge repair exception. Keep the protected negative cases, including references, duplicates, reserved slugs and actual page capacity. Reproduce the rejected top using the narrowest existing command through run-check:

`bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`

Then correct the two obsolete expectations to the brief's build-and-print outcomes, with Test-Change provenance and current proof. Do not rerun the whole merge suite in check.fix for this reproduction.

### F6: Independent homepage sequence timed out in the same merge run

Nested command exactly as invoked by `test:homepage-design`: `bun test --isolate ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/libraries/site-design-constraint.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`.

Failed title: `design-prep rerun sequence > one two-cycle sequence: display-copy redispatch after a DONE log, pending upgrade members kept through repairs, at-target drop beside a later admission`. The log reports timeout after 5000ms (5069.05ms elapsed), a nonempty `failures` result at `design-prep.test.ts:1493`, and the suite's completed summary of 237 pass / 1 fail. No design-satellite-homepage code/test is in the leaf diff, and no direct causal link from its changed pool gates to this design-prep sequence was found. This timeout is not established as a base red or an inconsistent check. It remains evidence to investigate, not grounds to silently increase a timeout or change an expectation.

The narrow reproducing command is `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "one two-cycle sequence"`, kept through run-check. Apply the no-cause retry/base judgment if this remains red outside the leaf's cause. The merge aggregate itself has a definite leaf cause in F5, so it does not qualify for a no-cause whole-verify retry/known-red cover. B ran no extra full verification and changed no test expectation.

No merge check, tested-top gate or push has passed for this attempt. No operator-only blocker or covered live/paid launch occurred. Returning the held attempt to check.fix for A to correct F5 and account for F6, retaining these exact rejected-run/base/head records for the next review.

## Re-check B, 2026-11-17: merge repair accepted

Verdict: **nits**. No blocking finding or operator action remains.

Repair base is the rejected applied top `a15c06e42f235081bb9af824398531b7f049ee99`, built on `84fd038548b945a3491554f1ed97479836eb27d2`. Reviewed repair head: `f6d78babaae90643224328b13a5a95ee9bab769d`. The only new commit changes `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`. No product code, existing fixture, runner configuration, planned case or timeout changes.

Computed and read back the full old/new range comparison through `akrogon run-check`:

`check b-merge-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-b-merge-repair-range-1794955239127-1179820.log`

Command: `git range-diff 70633028a9cb9e8d74e828fb8d50f2ca815011e3..300d4eff5e495149d06efc54910485c621c933c4 84fd038548b945a3491554f1ed97479836eb27d2..f6d78babaae90643224328b13a5a95ee9bab769d`. All nine previously reviewed leaf commits are equivalent after rebase; only the F5 test correction was added. Main's commits were not reviewed as leaf repairs.

F5 is resolved. The two obsolete assertions now require build success and the corresponding pattern/count evidence from stdout. The inputs, real build-pools entry point and protected rejection cases remain. The new helper cleans its temporary directory on either outcome. The commit's Test-Change trailer names the changed existing test file and cites B-F5 / brief criteria 1 and 3, which directly support correcting those old expectations. This is an expectation correction, not a product or proof-command change.

Read both reproducing logs with `akrogon log`. The command on both sides is `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`:

- `check f5-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-f5-repro-1794955042406-1138680.log` — on the rejected top, the same two obsolete expectations fail, 5 pass / 2 fail, expected exit 1 and received 0.
- `check f5-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-f5-fix-1794955060570-1140782.log` — final repaired file, 7 pass / 0 fail, including the real pool/init/plan/briefs chain. This proof ran after the test/helper's final edit; committing the same bytes afterward does not invalidate it.

The report and preceding merge entry retain the original failing command/output, rejected base/head, repair command and green outcome. F1-F4 remain resolved. The other criterion proofs retain their earlier green evidence because this repair changes only the sibling test file and its local helper. No planned proof was filtered or disabled.

F6 is accounted for as **inconsistent**, with no timeout or expectation edit. Read back:

- `check f6-retry: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-f6-retry-1794955065759-1141360.log` — `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "one two-cycle sequence"`, 1 pass, sequence in 1806ms.
- `check f6-full-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-f6-full-file-1794955146731-1155238.log` — `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, 63 pass, same sequence in 1818ms.

The original timeout run completed with the runner's summary. The unchanged design code and green narrow retry support non-recurrence; no base-red claim or cover is needed or accepted.

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-research-counts/implementation/check-cheap-1794955170099-1162580.log` is the current configured-check evidence on the repaired head. It is **not** a full merge-suite rerun. The report's phrase "all lanes incl. design-prep" overstates this receipt; design-prep is proven by the separate file run above. Full `framework:verify` remains mandatory at the next merge turn. This does not hide a missing done-criterion or a skipped required check.

N1 remains the unchanged finalize-documentation concern, already recorded as a lesson. N2: the report's "under suite load" cause is unproven by the isolated green reruns. Deferred because the timeout does not recur and no cause-dependent code change or waiver is made; a trace or controlled reproduction establishing load causality would resolve that uncertainty, while an actual repeated required-check failure would block by the red-check rule. Matched N2 to the existing isolated-rerun lesson and appended this case to the registered checkout's `learnings/history/2026-10-05-test-verify-merge-econnreset.md`, leaving it uncommitted for the operator. No duplicate active lesson or seed issue was created.

Count audit after the range command completed: 41 check logs and 41 matching check_end timing entries, no unmatched/missing logs. No covered/live/paid activity or abandoned capture. No AREA.md change, lesson removal or new model-facing input in this repair. Worktree and diff checks are clean. Requesting merge with verdict nits.
