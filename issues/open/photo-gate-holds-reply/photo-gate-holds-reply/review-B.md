# Review B: photo-gate-holds-reply

Date: 2026-12-02. Phase: check.review. Verdict: **fix**.

Base: `148ce5e882a61d51207c2076cd2f9d3a9a20d625`.
Reviewed head: `508f289cc26eb8bd14bb7b580fdb9b2dc49ca36b`.

Reviewed the whole diff against brief.md, design.md, plan.md, implementation/report.md, standing-design.md and the live completion, phase-clock, renderer-resolution and build-input contracts. Initial review was independent. No peer review was read. No branch files were edited or committed.

## Fixes

### F1 — Remove the prose-matching assertions from the doc proof

Location: `.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts:24-26`.

The criterion-5 proof decides whether agent-written step 3 communicates the hold and later reply by regexes, including arbitrary 80/40/30-character windows. Its real input is the route prose produced by this leaf. This replaces the reviewing agent's judgment of meaning with accepted words and distances. A correct rewrite such as “Do not advance network-photo-gate before saving the answer. A subsequent dispatch can submit --reply.” communicates the required behavior but fails these assertions.

This violates standing-design's model-choice rule and check-issue's explicit rejection of prose/output-wording tests. That rule makes the match itself a Fix without requiring a failed run. The current green `c5-doc` run proves only that the chosen wording matches. The command literal is a valid function check and can stay.

Repair: remove the two prose assertions and their test, keep any useful literal-command check, and record an agent reading of criterion 5 in the existing pass artifact. Correct plan.md's “No model choice anywhere” claim for this part. I read the current step 3: it states that an unanswered dispatch blocks without advancing and that a later dispatch can carry done/skip/keep. The current prose satisfies criterion 5. The final numbered gate command also exists. Product prose needs no rewrite.

### F2 — Supply the planned red evidence for the below-version exemptions

Locations: plan.md, criterion 4 / Red at planning, and implementation/report.md, Proof results and Criterion mapping.

Criterion 4 explicitly preserves sites below PHOTO_MIN_VERSION. The plan requires an implementation-time deliberate break applying each floor unconditionally, with its selectivity case turning red. Both retained planning runs instead show the exemption cases passing on the pre-floor implementation. The report's only deliberate-break evidence is `c3-break`, which skips a subset site's photo write and exercises neither exemption. No retained floor-break run is named or present in implementation/.

This is a material missing part of the planned verification, not a claim that the current exemptions are wrong. The current green cases and code inspection support them, but the promised discrimination evidence is absent. The source of the requirement is the brief's below-version outcome and plan.md's explicit criterion-4 proof. The consequence today is that the report claims no unverified criteria while omitting that proof obligation.

Repair: using the existing tests, temporarily bypass the version exemption in design-prep and then render-sites, retain each below-version case's red result through run-check, restore the product files, and retain green results on the restored head. Record the exact breaks and logs in the pass artifact. No new test, runner or permanent product change is needed. If those runs already exist elsewhere, provide and read back their actual retained logs instead.

## Verification evidence

Read the following retained logs through `akrogon log`; no paid or live operation was launched. Existing greens follow the latest test/helper changes and the committed reviewed head. Required checks were not rerun because there was no code change or concern about their recorded result.

- `check c1-completion: 0 implementation/check-c1-completion-1796216825699-3115432.log`: 7 pass, 0 fail. The real gate runner and completion consumer block the unanswered dispatch, retain phase index 8, and advance the reply dispatch to index 9. Subset, stale photos, missing/stale record and missing-clock/foreign-record cases pass. The corresponding `check-c1-completion-red3-1796210429875-3865396.log` shows the original first completion incorrectly passing and advancing.
- `check c4-design-prep: 0 implementation/check-c4-design-prep-1796216876291-3116574.log`: 91 pass, 0 fail. The photo floor halts before handoff/spec creation, and the below-version case passes. Planning log `check-c4-design-prep-red-1796209726728-3236474.log` shows the missing-file refusal failing before implementation and the exemption already green.
- `check c4-render-sites: 0 implementation/check-c4-render-sites-1796216936475-3127263.log`: 26 pass, 0 fail. Missing photos halt with the site and route and an unchanged tree. The below-version case reaches dist output. Planning log `check-c4-render-sites-red2-1796210430823-3956720.log` shows the missing-file case incorrectly rendering and the exemption already green.
- `check c5-doc: 0 implementation/check-c5-doc-1796216821053-3114945.log`: 2 pass, 0 fail, subject to F1.
- `check cheap: 0 implementation/check-cheap-1796216967080-3143391.log`: configured cheap checks completed. The retained timings row independently records exit 0. The report records setup exit 0 and the green leaf receipt at the reviewed head. No merge_checks command was run.
- `check c3-break: 1 implementation/check-c3-break-1796216808335-3108042.log`: the subset pass case turns red with site-2's write omitted. Its restored green is the current c1-completion run. Read `implementation/cleared-c3-break-abandoned.md`: the prior invocation never started the test or created a capture pair, and its empty run root/resource absence was recorded. No covered-operation recovery remains outstanding.

The commands match the planned proof commands. No branch change disables, filters or skips a planned test. The planning red runs and the deliberate c3 break use focused cases, while the final proof runs execute their whole named files. No proof-command substitution was recorded. D6's implementation note dropping the failure-ledger write is consistent with the brief's before-any-write outcome and the existing tree-identity proof.

## Test-Change trailers

Enumerated with `git log 148ce5e882a61d51207c2076cd2f9d3a9a20d625..HEAD --format=%B`. All seven occur in planning commit `a54ba74d6d4466e931319eb57912da13e611c5d0`; the later product commits change no test paths. Classification checked against akrogon's `src/test-files.ts`.

1. `Test-Change: .claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts plan.md criteria 1-3/D10: new completion-path test, red evidence check-c1-completion-red3` — relevant new boundary proof, source fits.
2. `Test-Change: .claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts plan.md criterion 5/D13: new doc test, red evidence check-c5-doc` — source fits the requested doc outcome, but its prose assertions are invalid under F1.
3. `Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts plan.md criterion 4/D11: photo-floor halt and exemption cases added, red evidence check-c4-render-sites-red2` — source fits the two named outcomes, with missing discrimination evidence under F2.
4. `Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts plan.md criterion 4/D11/D12: --photo-floor-strip runner flag for the new cases` — removes the input file to exercise the real floor in the existing child runner.
5. `Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts plan.md criterion 4/D12: schema-valid empty photos.json seeded per built fixture site` — matches the design's explicit schema-valid fixture requirement and normal post-gate state. Existing files are preserved.
6. `Test-Change: .claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts plan.md D12: peer photos.json stripped after seed so absence assertions keep meaning absence` — restores the unchanged read-only-peer absence assertion after central seeding, without weakening it.
7. `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts plan.md criterion 4/D11: floor refusal and exemption cases plus schema-valid fixture photos.json, red evidence check-c4-design-prep-red` — matches the design's fixture requirement and named floor outcomes, with F2's evidence gap.

## Contracts and documentation

The route gate is blocking and scoped to photo-gate, binds the declared network_id, uses the phase entry clock with 100 ms tolerance, and checks the CLI's fresh target record. Its network-level record is outside currentBuildInputHashes' per-site inputs. The constant has one exported definition. render-sites checks targets before favicon, assignment or bundle writes, in both modes. design-prep checks its affected siteIds above emitPlanOnly. loadPhotosFile remains lenient and unchanged. D7's same-run upgrade-resolution limitation and D9's operator gate excuse are explicitly recorded design/plan readings, not new findings here.

Read the affected route page plus the unchanged design-satellite-homepage/SKILL.md phase lane and satellite-network/runbook.md photo instructions through the reference index. The documented later-reply behavior now matches the gate. There is no AREA.md in the reviewed diff. The chain seed already contains both sites' valid photos.json files, so the planned chain-seeding edit is unnecessary.

Lesson retirement: the diff removes the named active line and appends its matching Applied entry in the history. The completion-path proof exercises the previously missed progression mechanism. The history's original case remains intact.

No additional Nits or operator actions. Verdict remains **fix** for F1 and F2.

## check.repair 2026-12-02 — routing before edits

Starting head: `508f289cc26eb8bd14bb7b580fdb9b2dc49ca36b`.

- A Fix 1: B repairs the missing rmSync import. The existing suite is the unchanged accepting proof. No expectation or case changes.
- A Fix 2: B corrects only the two pre-gate render fixtures, seeding schema-valid empty photos.json as design.md explicitly requires. Product behavior and all existing assertions stay unchanged. Retain the current red, deliberate-break evidence against the restored original behavior being asserted, and whole-file green.
- B F2: B supplies missing criterion-4 captures using the existing full test files and temporary product breaks, then restores the original product bytes. No permanent product edit.

### Handed to A

- B F1: remove the prose-matching test and record criterion 5's model-choice reading in plan.md/report.md. check-issue's check.repair rule forbids B from deleting a case, and the criterion has no planned model-choice reading. A's implement-issue proxy-removal exception owns the deletion. Keep the literal gate-command function check. My initial review already records the current prose as satisfying criterion 5.

A's Nits require no separate repair. No operator actions are open.

## check.repair 2026-12-02 — results

Repaired head: `825669a7ab7bf6918b9243543c15836947fc79d2`. No permanent product-code changes, case deletions, skipped cases or widened assertions. All temporary product breaks were restored byte-for-byte before the final runs. The worktree is clean.

### A Fix 1 — repaired

Commit `9c4be017f1986ae9366efc8d9dff18553b762b5f` imports rmSync for the already-present peer cleanup. Its Test-Change trailer cites A's observed ReferenceError in the merge render-satellite lane. Before evidence, read back this pass: `implementation/check-ra-operator-photos-1796217790801-3660830.log`, 0 pass / 1 evaluation failure. After the import, `check rb-operator-photos: 1 implementation/check-rb-operator-photos-1796218074010-3678867.log` evaluates all four cases, with three passing and the baseline now exposing another missing-photos fixture. The remaining fixture failure is repaired under A Fix 2 below. The final unchanged suite passes all four cases.

### A Fix 2 — repaired at the render fixtures

Commit `825669a7ab7bf6918b9243543c15836947fc79d2` seeds schema-valid empty photos.json in the five-site comparison clone and the three legacy-design render targets. Old value: no photos.json after resetGateArtifacts. New value: `{_schema_version:"1.0.0",entries:[],_content_hashes:{}}` only where a render is intended. This is the fixture state design.md explicitly requires. The comparison clone still precedes the gate and contains no gate-produced assignment, so the byte-equality proof remains independent. The package and pooled cases keep all original binding/version assertions.

The import repair also exposed the same defect in the operator skip baseline: runPhotoLane renders all four sites, including site-4 pinned to 1.6.3, after beforeAll deliberately removed that site's photos.json. That version is above the 1.2.0 floor. The same fixture commit supplies an empty file for site-4 during the baseline render and removes it immediately afterward, before the scoped gate. The existing peer-absence, four-site baseline, three-site gate and dist-byte-equality assertions all remain unchanged and now pass. Both changed test paths have Test-Change trailers citing the required fixture state and observed failure.

Before evidence: A's `implementation/check-ra-photo-gate-suite-1796217728092-3398892.log` (28 pass / 2 fail at PHOTOS_FILE_MISSING) and `rb-operator-photos` above. Initial seeded greens: `check rb-photo-gate: 0 implementation/check-rb-photo-gate-1796218101252-3693573.log` (30/30), `check rb-operator-seed: 0 implementation/check-rb-operator-seed-1796218139388-3699291.log` (4/4).

Deliberate-break evidence, with the corrected fixtures and every original case still running:

- `check rb-seed-break: 1 implementation/check-rb-seed-break-1796218179490-3703488.log`: temporarily disabled photo-gate's ensureNetworkAssignments call and removed render-sites' package-version exemption from the legacy-design pre-pass. The assignment case fails with four distinct pairs instead of five. The package legacy-design case reaches the original behavior assertion and fails DESIGN_BINDING_UNRESOLVED on the package site, proving the correction did not hide that requirement. 30 cases ran, 26 pass / 4 fail. Both mutations were restored.
- `check rb-operator-floor-break: 1 implementation/check-rb-operator-floor-break-1796218299256-3742271.log`: temporarily removed the photos-file existence exemption, making the product reject even the valid empty baseline input. The original canned-skip success assertion turns red. All four cases ran, 1 pass / 3 fail. The mutation was restored. Final green below exercises the same cases and expectations.

### B F2 — repaired by captures, no branch edit

Criterion 4, using the existing bun:test runner and the two existing full test files. Temporarily removed only `if (versionLt(version, PHOTO_MIN_VERSION)) continue;` from each floor. This makes the product refuse an otherwise valid 1.1.0 target with no photos file. Neither test file was edited, skipped or filtered.

- `check rb-prep-floor-break: 1 implementation/check-rb-prep-floor-break-1796218256074-3713452.log`: 90 pass / 1 fail. The below-floor case expects exit 0 and observes exit 1 with PHOTOS_FILE_MISSING, site-1 and renderer 1.1.0.
- `check rb-render-floor-break: 1 implementation/check-rb-render-floor-break-1796218258576-3713456.log`: 25 pass / 1 fail. The below-floor case observes PHOTOS_FILE_MISSING instead of reaching the render stage.

Restored both guards and verified the complete product diff empty. The corresponding whole-file green runs below close the missing criterion-4 evidence. These captures change no branch file, so no additional commit is needed.

### Final proof and handoff

All final runs completed on clean committed head `825669a7ab7bf6918b9243543c15836947fc79d2`, after the last helper edit and every temporary product break. Logs were read back with akrogon log.

| Check | Result | Retained log under implementation/ |
| --- | --- | --- |
| rb-photo-gate-green | 30 pass, 0 fail | check-rb-photo-gate-green-1796218324849-3743296.log |
| rb-operator-green | 4 pass, 0 fail | check-rb-operator-green-1796218335162-3743292.log |
| rb-prep-floor-green | 91 pass, 0 fail | check-rb-prep-floor-green-1796218355732-3743288.log |
| rb-render-floor-green | 26 pass, 0 fail | check-rb-render-floor-green-1796218358183-3743297.log |

Commands: each uses `bun test --isolate` and its whole existing file. render-sites retains the planned `--timeout=300000`; the two collateral suites also use that per-test time bound without changing test selection. Setup ran first under the configured install lock: `check rb-setup: 0 implementation/check-rb-setup-1796218054481-3678071.log`.

The two commits change only the operator test's import, photo-gate.test.ts's local fixture inputs and runPhotoLane's skip-baseline fixture input. Criterion 1–3's completion proof imports unchanged fixture-ctx and product code, not these two sibling tests or the child photo-lane runner, so its earlier green remains applicable. Criterion 5's route text, gate command and lesson artifacts are unchanged, with the prose-test correction still handed to A. Criterion 4 was rerun because render-fixture-run is its child helper, and to complete F2's red/green captures. All original case counts are preserved. No other done-criterion input changed.

No paid calls or outside effects. No unresolved operator action or new Nit. No configured checks or merge_checks were run in this repair pass: check.fix is the required destination while B F1 remains under Handed to A, and the skill reserves verify for the move to merge. A should remove the prose proxy, record the criterion-5 reading, and run the checks required by check.fix. B will review that repair diff against this handed-off head.

## check.review re-check 2026-12-02 — verdict fix

Prior reviewed base: `148ce5e882a61d51207c2076cd2f9d3a9a20d625`. Prior reviewed head: `508f289cc26eb8bd14bb7b580fdb9b2dc49ca36b`. B's repaired/handoff head: `825669a7ab7bf6918b9243543c15836947fc79d2`.

Current base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`. Reviewed head: `0f50e6d0df7bb53fc57e2a10d858a954dd8feeed`.

Computed the rebase comparison myself through run-check:

`git range-diff 148ce5e882a61d51207c2076cd2f9d3a9a20d625..825669a7ab7bf6918b9243543c15836947fc79d2 d26110e93704474a205e8c2e7d4213433b8c2ebc..0f50e6d0df7bb53fc57e2a10d858a954dd8feeed`

`check rb-recheck-range: 0 implementation/check-rb-recheck-range-1796218815659-3807074.log`, read back with akrogon log. All six earlier commits replay unchanged. Only `0f50e6d0df` is added. Reviewed that test-file change and A's updated plan/report reading; main's commits are outside the repair review. Worktree clean. No AREA.md or product-doc change in the repair.

### Earlier findings

- B F1's prose-proxy removal and model-choice record are accepted. The two wording regexes are gone. plan.md now identifies the criterion-5 reading and records its choice, reason and evidence. I reread the unchanged route step 3: it communicates the blocked unanswered dispatch and accepted later reply. The reading fits that text. Removing the prose test needs no test of the wording choice.
- B F2 remains resolved by the recorded full-file below-floor red/green captures. Its product/test implementation replays unchanged.
- A Fix 1 and A Fix 2 remain resolved. Their rebased commits are `9d60048b09` and `2a1bc07d10`, byte-equivalent to the prior repairs, and their suites are green after the rebase.

### F3 — Restore the literal handoff-argument check removed with the prose proxy

Location: `.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts:14,22` in added repair commit `0f50e6d0df`.

The old surviving command test checked `--handoff $ARGUMENTS`. A rewrote that case to check only `run-verification-gates.ts --handoff`, deleting the assertion on the actual argument. This is a literal-command function check, not a match judging the prose. The implement-issue proxy-removal exception explicitly preserves function checks whatever the reason they were added. check-issue also requires a cited brief outcome or real source for changing/deleting an existing assertion. The trailer cites only F1's prose-proxy removal, which does not justify removing this command argument check.

Actual source: design.md's binding worker step requires `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`, and the current shipped route still contains precisely that argument. The removed expectation remains true on this real output. Consequence today: the repair has deleted a valid check of dispatch binding while reporting that the literal gate-command function check was kept. The remaining test accepts the same command with its handoff argument absent. Hits the function-check preservation rule and the design's required worker invocation. This finding is introduced solely by the repair, not a new review of unchanged product code.

Repair: preserve the accepted prose removal and model-choice reading. Restore the existing literal argument requirement in the surviving command case, for example by including `--handoff $ARGUMENTS` in GATE_CMD. Keep the same case and its final-step assertion. Prove it discriminates by temporarily removing the argument from the route command, retaining that test's red, restoring the route and retaining green. No product behavior change, prose assertion or new case is requested.

### Current proof and trailers

Read A's retained logs with akrogon log: `check fixa-doc: 0 implementation/check-fixa-doc-1796218703989-3779973.log` (1 pass / 0 fail, subject to F3), `check fixa-photo-gate: 0 implementation/check-fixa-photo-gate-1796218770743-3797671.log` (30/30), `check fixa-operator: 0 implementation/check-fixa-operator-1796218782990-3799577.log` (4/4), and `check fixa-completion: 0 implementation/check-fixa-completion-1796218776197-3799579.log` (7/7). The report records verify green on the reviewed head; the configured cheap log `implementation/check-cheap-1796218731267-3780235.log` completes normally. These results follow the latest repair edit. No repeated run is needed to establish F3's invalid assertion removal.

Re-enumerated all Test-Change trailers in `d26110e937..HEAD`. The seven planning trailers and three B-repair trailers retain their earlier judgments after byte-equivalent replay. The new trailer is:

`Test-Change: .claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts review-B F1: proxy-of-model-choice assertions removed under the implement-issue removal exception, literal gate command check kept`

It correctly sources the prose-proxy removal but does not source the loss of the literal $ARGUMENTS check, as F3 records. No other test or runner change was added by A. The legitimate reduction from two doc cases to one is the removed model-choice proxy, not a skipped criterion. No covered operation, paid call, operator action or additional Nit. Verdict **fix**, requesting check.repair for F3 only.

## check.repair 2026-12-02 — F3 routing

Starting head: `0f50e6d0df7bb53fc57e2a10d858a954dd8feeed`. B owns F3 as an expectation correction with unchanged product code. Source: design.md's binding worker invocation includes `--handoff $ARGUMENTS`. Old expected command: `run-verification-gates.ts --handoff`. Corrected expected command: `run-verification-gates.ts --handoff $ARGUMENTS`. Keep the same test and both assertions. Retain the old test accepting the route with its argument temporarily removed, the corrected test rejecting that same break, and green after restoring the route. No Handed to A items or operator actions remain. The prior repair missed this because it rewrote the function-check case while removing the separate prose case. The doc test contains a single command constant used by both remaining assertions, so correcting it restores the argument requirement at every check of that command.

## check.repair 2026-12-02 — F3 complete, ready for merge

Commit: `96ddc8eba0be0a7d4f26ed8a7c80f7cf4ac6bf15`. Base remains `d26110e93704474a205e8c2e7d4213433b8c2ebc`.

The only permanent change extends GATE_CMD with the required literal `$ARGUMENTS`. The same one case and both assertions remain, covering the final numbered step and its single command occurrence. No prose matching was restored. The commit's Test-Change trailer cites F3 and design.md's binding invocation. Searched the test's command/argument references: one shared definition, consumed by both assertions, with no second shortened expected command left.

Correction evidence, all retained and read back with akrogon log:

- `check rb-f3-setup: 0 implementation/check-rb-f3-setup-1796218949295-3815115.log`: configured setup under the install lock before dependency-using proofs.
- `check rb-f3-old-broken: 0 implementation/check-rb-f3-old-broken-1796218949404-3815111.log`: original test on starting head with only `$ARGUMENTS` temporarily removed from the shipped route command. It incorrectly passes, 1 case / 2 assertions.
- `check rb-f3-corrected-broken: 1 implementation/check-rb-f3-corrected-broken-1796218956619-3815423.log`: corrected expected command against the identical temporary route break. The same case fails at the final-step containment assertion because `$ARGUMENTS` is absent.
- `check rb-f3-green: 0 implementation/check-rb-f3-green-1796218967018-3817730.log`: route restored byte-for-byte, corrected test committed, 1 case / 2 assertions pass on `96ddc8eba0be0a7d4f26ed8a7c80f7cf4ac6bf15`.

Every doc proof used the full planned command `bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts`. No case was skipped or filtered. The permanent product/doc diff is empty. The correction changes no input to criteria 1–4, whose prior green proofs remain applicable. Criterion 5's unchanged prose reading remains accepted, and its changed mechanical command proof was rerun on the committed head.

`akrogon verify` completed on that committed head: `verify setup: 0 implementation/check-setup-1796218980029-3818277.log`, `verify cheap: 0 implementation/check-cheap-1796219003726-3818277.log`, `verify leaf 96ddc8eba0be0a7d4f26ed8a7c80f7cf4ac6bf15: green`. Both logs were read back. No merge_checks command was run by this seat.

F3 is repaired. F1, F2 and A's two initial Fixes stay resolved. No Handed to A items, operator actions or reusable Nits remain. No paid calls, outside effects or temporary helper files. Worktree clean. Requesting merge.

## check.repair 2026-12-02 — red merge 5fe7a931

Merge exit: red. Run: `5fe7a931-0c2f-4e7b-8a7b-7794e0a67457`. Attempt: `7297d95d-de6b-432b-89b4-6ce28c97e54e`. Top/head: `96ddc8eba0be0a7d4f26ed8a7c80f7cf4ac6bf15`. Run record's base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`. state.merge_exit contains no refusal, base or base_verdict fields. The kept run record supplies the base above, not a base-green receipt.

Read `implementation/check-verify-1796219744057-3841157.log` through akrogon log. The command was `bun run framework:verify` and completed red by its own verdict. Seven named cases fail through the leaf's photos floor: record-design-step-timing (1), unit-path-authority (1), text-gate (2), network-plan (2), chrome-gate (1). The remote-image unit also reports a real separate failure, “no network attempts during build: CONNECT cdn.shopify.com:443”; token-contrast's seeded failures belong to its passing aggregation test and are not another red unit.

### F4 — remaining pre-gate design-prep fixtures

Real source: the merge run's hooks:selftest, test:render-satellite, test:satellite-network-plan and test:satellite-content lanes invoke these five real test files. Their setup lacks photos.json while expecting design-prep to proceed at renderer versions 1.11.3, 1.12.0 or current, all at/above PHOTO_MIN_VERSION. Consequence: the new floor prevents the tests reaching their unchanged design-step, manifest identity, text-gate, replan and chrome-migration assertions, making merge red. Source for correction: design.md explicitly requires schema-valid empty photos in fixtures that design-prep without imagery, and plan D12 covers consuming suites.

Routing before edits: B owns F4 as fixture-only corrections with unchanged product code and existing assertions. Preserve all cases, retain narrow red on the rejected head and deliberate-break/green evidence, commit the fixture correction separately. The earlier repair missed these because its sweep covered the direct photo/render suites, not every design-prep consumer. Search the other design-prep test callers and record the coverage result. The separate remote-image failure has no plausible cause in this leaf's diff and needs its narrow rerun before a disposition. No product repair or new machinery is proposed.

F4 reproduction: `check rb-design-fixtures-before: 1 implementation/check-rb-design-fixtures-before-1796220077559-166240.log`, read back with akrogon log, on rejected head `96ddc8eba0be0a7d4f26ed8a7c80f7cf4ac6bf15`. Exact command: `bun test --isolate --timeout=300000 ./.claude/hooks/tests/record-design-step-timing.test.ts ./.claude/hooks/tests/unit-path-authority.test.ts ./.claude/skills/dev-render-satellite/test/text-gate.test.ts ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`. All 161 cases ran: 154 pass, the same seven fail. Setup first: `check rb-merge-setup: 0 implementation/check-rb-merge-setup-1796219880765-166247.log` under the configured install lock.

Root search: searched every *.test.ts reference to design-prep.ts and runDesignPhase. The direct photo-gate/render suites are already seeded by the prior repair; design-prep's own fixture is seeded; repair-regressions already writes a valid empty photos file. display-copy-rule-context, site-package-rules-context and design-step-log reference emitted shapes or the record-design script, not a real prep invocation. replay-no-design deliberately supplies its own prep script. The other actual consumers are the five files reproduced above. The full merge log's named failures corroborate that boundary. The correction seeds these files' existing local setup paths, leaving shared fixtures used by unrelated suites untouched.

Separate remote-image disposition: **inconsistent**, no leaf cause found. Its narrow command `node .claude/skills/dev-build-astro/test/remote-image/run.js` completed green: `check rb-remote-image-retry: 0 implementation/check-rb-remote-image-retry-1796220621976-185378.log`, read back with akrogon log, including `[PASS] no network attempts during build` and `remote-image: all assertions passed`. Compared the leaf diff against the recorded base: no change under dev-build-astro, the fixture-install helper, package.json or bun.lock, and no plausible connection from the photo gate's local-file floor to that Astro fixture's proxied CONNECT. No main-code trace or base-red evidence establishes a main defect. No commit, issue filing or handoff for this inconsistent unit. Both this run and the fixture green run waited for the live provider-site-citations land operation; that wait was admission, not a timeout or failed check.

### F4 repair result — ready

Commit `fdbb1aec0b86416abc1b7fd52b8e5d33de5b8a89` changes only the five reproduced test files, adding 22 lines of fixture inputs. Each changed file has its own Test-Change trailer citing design.md's schema-valid fixture requirement and F4's observed merge failure. Old fixture value: photos.json absent. New value: `{_schema_version:"1.0.0",entries:[],_content_hashes:{}}` at the sites the existing design-prep calls process. The hook tests use their existing one-site seed functions, text-gate seeds its locally staged network before snapshots, network-plan seeds only its two design-prep scenarios, and chrome-gate seeds its existing prep helper. All existing cases and assertions remain unchanged. No shared production code, helper module, package or command configuration changed.

The identical five-file command recorded above supplied all correction evidence, with all 161 cases still selected:

| State | Result | Kept log under implementation/ |
| --- | --- | --- |
| Rejected head, original missing inputs | 154 pass, same 7 fail | check-rb-design-fixtures-before-1796220077559-166240.log |
| Corrected fixture inputs | 161 pass, 0 fail | check-rb-design-fixtures-green-1796220707450-429282.log |
| Corrected fixtures, deliberately broken product floor | 154 pass, same 7 fail | check-rb-design-fixtures-break-1796220815058-704097.log |
| Restored product, committed repair head | 161 pass, 0 fail | check-rb-design-fixtures-final-1796220939617-759856.log |

The deliberate break removed only design-prep's existing-file exemption from the photos floor. Thus it rejected schema-valid photo files the corrected fixtures provided. Each of the seven original cases turned red again. Restored that line byte-for-byte before committing and running the final proof. The final product diff against the rejected head is empty. All four logs were read back with akrogon log. No test deletion, filter, skip, weakened expectation, new case or new machinery.

Configured verification on committed head `fdbb1aec0b86416abc1b7fd52b8e5d33de5b8a89`: `verify setup: 0 implementation/check-setup-1796220847330-760014.log`, `verify cheap: 0 implementation/check-cheap-1796220872032-760014.log`, `verify leaf fdbb1aec0b86416abc1b7fd52b8e5d33de5b8a89: green`. Logs read back. No merge_checks command was run by this seat. The full merge command and its failed output remain recorded above for the land owner.

F4 is fully repaired. The other red unit is the green-retry remote-image inconsistency, with no uncovered main red. Earlier F1–F3 and A's initial fixes remain resolved. This repair changes only sibling test fixtures, not the product or helpers consumed by the done-criterion proofs, so those earlier green proofs remain applicable. The changed fixture proofs were rerun after their latest edits and on the committed head. Worktree clean, no temporary product edit or helper file remains, no paid calls or outside effects, no operator action, Handed to A item or reusable Nit. Requesting merge on the repaired head with its fresh leaf receipt.
