# Review B: inline-claim-credit

Date: 2026-11-05
Phase: check.review, initial blind review
Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`
Reviewed head: `f15959ac785dd17dbc06fac2d4975ec01f5e5316`
Verdict: **fix**

## Fixes

### F1. Heading detection recognizes only the first sentence of a heading

Location: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:993`, also the candidate exclusion at line 995.

`headingByStart.has(sentence.start)` identifies only the sentence starting at the heading's first character. `claimSentences` splits on punctuation followed by whitespace, so later sentences on that same heading line are treated as non-heading sentences.

Criterion 2 requires a heading figure to pass with same-binding non-heading credit inside its section and fail without it. Both outcomes fail for valid Markdown:

```markdown
## Why this clinic? A 4.9 rating

Alpha Services holds a [4.9 rating](<provider-profile>).
```

With a resolved Alpha rating binding, this throws `CLAIM_BINDING_WRONG_PROVIDER: 4.9`, although the same-binding credit is in the section. The control with `## A 4.9 rating` passes. Conversely:

```markdown
## Why this clinic? A [4.9 rating](<provider-profile>)

Plain text without figures.
```

This passes despite having no non-heading credit sentence. The second heading sentence credits itself. The kept commands use the concrete Google profile URL and full dossier/binding records, not the placeholder above.

Source and consequence: the body written by the provider-review writer is accepted Markdown, and `assemble-page.ts` and `verify-network.ts` call this shared gate through `runReviewPageChecks`. Such headings either stop valid assembly/verification or bypass the required non-heading credit. This is directly a failed outcome of brief criterion 2 and design 2a precise form, not an extra heading policy.

Repair: classify all sentences belonging to a heading, including later sentences on its line, and use that classification both when requesting section credit and when excluding heading candidates. Keep section extent and page-level Source behavior unchanged. Add the reproductions, show red before and green after.

Evidence, read back with `akrogon log`:

```text
check review-b-heading-punctuation: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-review-b-heading-punctuation-1793871027172-2181860.log
check review-b-heading-self-credit: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-review-b-heading-self-credit-1793871068753-2186670.log
```

The first run throws the claim error after its passing control. The second fails `assert.throws` with `Missing expected exception`. Both are criterion failures in the changed heading logic, so the unrelated-red retry rule does not apply.

### F2. Criterion 4 has no test for losing a target's last link

Location: `.claude/hooks/tests/review-copy-edit.test.ts:143` through the retarget assertion at line 170.

The test records one Hollow Brook link, adds a second link to that same target, then retargets only the second link to `unrecorded.example`. The original Hollow Brook link remains. Its final transition is therefore `{Hollow Brook}` to `{Hollow Brook, unrecorded}`, not removal of a target. The other satellite tests move a link without losing it, normalize a legacy record, or remove a sentinel.

Consequence today: the report claims the last-link-loss outcome is proven, but none of the tests would catch a comparator that rejects new targets while accepting deleted targets. Brief criterion 4 explicitly requires an edit removing the last link to fail. This is a missing test for a named done outcome under the review test rule. The current comparator appears correct by inspection.

Add a case using the existing satellite CLI harness that records a target, removes its final link without adding another target or changing the sentinel, and expects exit 1 with `link_targets_changed`. Show a deliberate break of removal detection turning that case red, then run the planned criterion-4 command on the final test. This needs no new proof machinery. In check.repair this missing-case item follows the skill's handoff-to-A rule.

Source listing and trailer/receipt audit:

```text
check review-b-source-lines: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-review-b-source-lines-1793871126507-2190750.log
check review-b-proof-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-review-b-proof-audit-1793871068912-2186742.log
```

## Verification audit

Read the brief, design, complete plan, report, ponytail guidance, lesson rule and plan.synthesis proof-command rule before judging. Reviewed the whole base-to-head diff. Worktree was clean and HEAD unchanged. No peer review was read. No code or tests were changed and no commits were made.

The implementation's six criterion logs were read with `akrogon log`. Their current tests pass: criterion 1 has 1 passing test, criterion 2 has 3, criterion 3 has 2, criterion 4 has 3, and the two criterion-5 commands have 2 and 1. The host log includes the Google-form case as well as the planned host-name case. The full contract run `u1-fixes` also includes both and the added subsection-boundary case. These green runs follow the latest test and product changes. No planned test or runner configuration was removed, disabled or narrowed in the diff. There is no recorded proof-command correction to judge. F1 and F2 explain why the green runs do not establish all required outcomes.

```text
check crit1-digits: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit1-digits-1793870848206-2153543.log
check crit2-heading: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit2-heading-1793870850452-2154042.log
check crit3-host: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit3-host-1793870850609-2154144.log
check crit4-review: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit4-review-1793870850924-2154219.log
check crit5-source-display: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit5-source-display-1793870851108-2154384.log
check crit5-display-field: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit5-display-field-1793870851392-2154459.log
check u1-fixes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-u1-fixes-1793870829619-2151500.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-cheap-1793870874838-2154999.log
```

The verify receipt in `issues/verify-runs.jsonl` and run `f1b53cb9-ba2e-46e0-87d0-0d9ff4afd9bf` name the reviewed head, successful setup and the configured `cheap` check with exit 0. The cheap log was read back. No whole-suite rerun was needed. Review probes followed the configured locked install, which completed without changes. No live/paid operations or grants are involved, and no fixtures were created by the probes.

## Test-Change trailers

All three changed test files match the installed `src/test-files.ts` rule. The trailers in `5f400c0e5fd073fc3c6d6df19f184eb585939779..HEAD` are:

- `97f47d15ba`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts adds the inline-claim-credit describe (name/code digit masking, heading-section credit per binding, host-name credit, page-level Source) plus an assertFieldClaimCoverage import; no existing expectation changed`
- `97f47d15ba`: `Test-Change: .claude/hooks/tests/review-copy-edit.test.ts adds a satellite link-target set describe (second same-target link, Source-move, multiset before-record); no existing expectation changed`
- `97f47d15ba`: `Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts adds one display-field digit-rules case; no existing expectation changed`
- `04a63941e1`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts corrects the no-Gbp geo to drop Beta Cooling's profile (design 3a precise form: a no-profile Google kind credits by host; the committed case wrongly kept the profile, letting a review count pass host credit on a profiled provider) and adds the profile-pinned count and subsection-boundary cases beside them; no existing expectation deleted`

Judgment: the first commit adds cases without changing existing expectations, so no external source is required for those additions. The correction's cited design 3a precisely requires the no-profile fixture to remove the profile. Its additional count and section-boundary cases match designs 3a and 2a. No unexplained old-test change or deletion was found. F2 concerns the added test's missing outcome, not trailer authorization.

## Documentation and scope

Opened `docs/reference-index.md`, the provider-review page-kind template, the review-copy skill and its satellite lane, plus the live assembly/verification call sites. The documented inline-attribution and review record/check flows remain the relevant consumers. Design 5a and the leaf exclusions explicitly leave writer instructions unchanged. No documentation or AREA.md changed in this diff, and there are no changed area pointers to list. Number, claim and link changes stay in the owned functions. No noun-builder work, client networks, lesson removals, extra dependencies or exported signature changes were introduced.

## Nits and operator actions

None. No reusable Nit or separate lesson was identified in this pass.

## Requested transition

`akrogon phase inline-claim-credit check.repair --slot B --verdict fix`

## 2026-11-05 check.repair

Input head: `f15959ac785dd17dbc06fac2d4975ec01f5e5316`.
Repaired head: `a74adfa21b6b5233089636d5e0364bfb49f74bfa`.
Read both initial reviews and all three Fixes. References below distinguish B-F1/B-F2 from A-F1.

### Repaired: B-F1

Replaced heading-start equality with a sentence-to-heading map over the heading's full text-line span. The same classification decides which figures require section credit and which sentences cannot supply it. It covers punctuation inside ATX headings, nested headings and multiline setext headings without changing section boundaries, Source credit or shared heading APIs. This also resolves A's N1.

Commits, in order:

- `ddabfc032`: one reproduction test through `runReviewPageChecks`, the assembly/verification consumer gate. Its five inputs cover valid section credit and invalid heading-only credit for ATX and multiline setext headings, plus borrowing from a child heading. The final `Test-Change:` trailer cites B-F1 and brief criterion 2. Existing expectations remain untouched.
- `a74adfa21`: the product repair, 7 additions and 13 deletions in the owned claim function. No other Fix shares these commits.

The reproduction was red against the reviewed product before its test commit and green after the product fix. An initial test-authoring attempt omitted required frontmatter and failed `FRONTMATTER_NOT_FOUND`; it is not bug evidence. The corrected test uses the existing serializer and produced the meaningful red below. No test change followed that red run.

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-repair-b-f1-red-1793871317356-2204324.log
check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-repair-b-f1-green-1793871338948-2205298.log
check repair-b-f1-test-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-repair-b-f1-test-commit-1793871325607-2204581.log
check repair-b-f1-fix-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-repair-b-f1-fix-commit-1793871363996-2208556.log
```

All cited logs were read back with `akrogon log`. The meaningful red compares all five actual outcomes with the criterion's required outcomes, exposing both false rejection and false acceptance. Green has 1 pass and 0 fail.

### Verification after repair

The configured locked setup completed without changes. Reran all six planned proof commands because the plan names any contract-file change as their rerun trigger. They all passed. The planned criterion-2 command, written by A before this repair, passes the pre-existing section-credit, wrong-binding, section-boundary and Source checks along with the new reproduction. This is the required independent planned proof accepting B's repair.

The exact planned host selector runs one test. The full contract file additionally proves Google-form rating/count and no-profile host behavior. The exact planned `source-line|display` selector runs the display case. Source compatibility is also green in the criterion-2 run and full contract file. No proof command was changed.

```text
check crit1-digits: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit1-digits-1793871350493-2206458.log
check crit2-heading: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit2-heading-1793871350486-2206456.log
check crit3-host: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit3-host-1793871350493-2206457.log
check crit4-review: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit4-review-1793871350623-2206459.log
check crit5-source-display: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit5-source-display-1793871350494-2206460.log
check crit5-display-field: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-crit5-display-field-1793871350605-2206461.log
check repair-b-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-repair-b-contract-1793871350663-2206462.log
check repair-b-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-repair-b-typecheck-1793871353575-2206463.log
```

Read each log back. The full contract file has 70 pass, 0 fail, including the recorded-body assembly test. Typecheck passes. The final commit's diff check passed and the worktree is clean. No documentation behavior changed, no temporary helpers or fixtures were created, no grants were used and no operator action is open. No full `checks` or `merge_checks` run was launched because this pass hands work to A rather than moving to merge.

### Handed to A

- **B-F2, criterion 4:** missing-case exception. Use the existing satellite CLI harness in `review-copy-edit.test.ts` to remove the final link to a recorded target without adding a target or changing the sentinel. Prove rejection and show the case red with removal detection deliberately broken, then rerun the planned criterion-4 command. The currently green command still lacks this outcome.
- **A-F1, criterion 3 / design 3a precise:** test-expectation-correction exception. Correct the stale body-wide host-credit fixture in `review-page-contracts.test.ts` so the host appears in each relevant claim sentence, retaining the city-scoping assertions. A's recorded `review-satellite-suite` run is red (675 pass, 1 fail) on that expectation, and B read its error back: `CLAIM_BINDING_WRONG_PROVIDER: 4.9` at line 195. The product repair here does not change host-credit semantics. Rerun that test file and A's recorded satellite suite after correction.

Requested transition: `akrogon phase inline-claim-credit check.fix --slot B`.

## 2026-11-05 check.review after check.fix

Verdict: **ready**.
Prior reviewed base/head: `5f400c0e5fd073fc3c6d6df19f184eb585939779` / `f15959ac785dd17dbc06fac2d4975ec01f5e5316`.
Handed-off base/head: `155e9a11379874e23fd349ef66f6aa9d77cb751b` / `9aa77d2467f9f9e40d89b002a5047977389ddbfd`.
B's prior repair head `a74adfa21b` maps to `a13cd1cca6` after refresh.

### Repair scope and refresh

Re-read the skill references, brief, design, plan and implementation report. Computed the required range-diff between the prior reviewed range and the handed-off range. All five originally reviewed commits are unchanged. The added commits are B's reproduction and heading repair (`7a90826533`, `a13cd1cca6`) and A's two test repairs (`3ac789de5a`, `9aa77d2467`). B's repairs retain the evidence recorded above. Inspected A's complete two-file repair diff. Main's commits were not reviewed as repair.

Also computed the report's pre-refresh range `5f400c0e5f..50d57f4fbd` against `155e9a1137..9aa77d2467`: all nine commits compare equal, confirming no conflict resolution or other change was hidden by the rebase. The worktree is clean, HEAD matches the handoff, and the repair diff passes `git diff --check`.

```text
check recheck-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-recheck-b-range-diff-1793871675117-2394520.log
check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-recheck-b-repair-diff-1793871675290-2394686.log
check recheck-b-refresh-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-recheck-b-refresh-receipt-1793871699922-2404468.log
```

### Earlier findings

- **B-F1 closed:** the heading-sentence repair is unchanged by refresh. Its reproduction passes on the handed-off head in both the 70-test contract file and satellite suite.
- **B-F2 closed:** the added CLI test records a target, removes its only link, preserves the recorded sentinel count, adds no target and requires exit 1 with `link_targets_changed`. A's deliberate removal-accepting comparator makes this case fail with expected 1 / received 0. The restored comparator passes the planned criterion-4 selector (4 tests), and the final rebased review-edit file passes all 12 tests.
- **A-F1 closed:** the corrected fixture names `phoenix-reviews.example` inside the sentence containing the provider figures. This follows design 3a precise form. All original binding and city-scoping assertions remain. The test file passes 11 tests, and the previously red satellite suite now passes 677 tests with zero failures on the rebased head.

No new defect was introduced by these repairs. No Fix, operator action or reusable Nit remains held by B.

### Proof and receipt audit

Read back the following logs with `akrogon log`. The deliberate break fails the newly added last-link test, and its restored run includes that same case. Final full-file runs include every planned case after the latest test changes and the refresh. There is no skipped or disabled test, no changed runner configuration and no proof-command correction. This check.fix was not caused by a red merge, so the rejected-merge proof rules do not apply.

```text
check fix-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-b-f2-red-1793871514907-2230146.log
check fix-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-b-f2-green-1793871519401-2230394.log
check fix-a-f1-test: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-a-f1-test-1793871526487-2231017.log
check fix-contract-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-contract-final-1793871558854-2245366.log
check fix-review-edit-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-review-edit-final-1793871560576-2245911.log
check fix-display-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-display-final-1793871561242-2249994.log
check fix-satellite-suite-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-fix-satellite-suite-final-1793871598692-2254615.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-cheap-1793871626723-2310470.log
```

The final runs contain 70 contract tests, 12 review-edit tests, 16 display tests and 677 satellite-suite tests, all green. The verify receipt in `issues/verify-runs.jsonl`, run `5a55a7d5-cdc6-482a-b167-2f83612aa9a6`, records successful setup and the configured cheap check on exact head `9aa77d2467f9f9e40d89b002a5047977389ddbfd`. Read its cheap log back. Existing current evidence is complete, so no tests were rerun during this re-check.

### Test-Change trailers

The original four trailers remain unchanged under the range-diff and retain the judgments above. The three added trailers are:

- `7a90826533`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts reproduces review-B F1 and brief criterion 2 through the assembly/verify review gate: later heading sentences must require non-heading credit and cannot supply it.` Judgment: the cited finding and criterion require the tested behavior. Its red/green proof is recorded above.
- `3ac789de5a`: `Test-Change: .claude/hooks/tests/review-copy-edit.test.ts adds the last-link-loss case B handed over for criterion 4 — a recorded target's final link removed emits link_targets_changed exit 1 — shown red under a comparator that accepts removals before this commit; no existing expectation changed` Judgment: adds the missing criterion-4 case without changing earlier assertions. The recorded deliberate break proves it catches removal acceptance.
- `9aa77d2467`: `Test-Change: .claude/skills/write-satellite-content/test/review-page-contracts.test.ts corrects the website-form Phoenix body to name phoenix-reviews.example inside the claim sentence — design 3a precise form scopes host credit to the sentence's own text, so the old body-wide footer sentence fails CLAIM_BINDING_WRONG_PROVIDER on the shipped gate; city-scoping assertions unchanged` Judgment: design 3a sanctions the fixture correction, and the retained assertions preserve its city-scoping coverage.

All three paths match the installed `src/test-files.ts` rule. No unexplained old-test deletion or expectation change was found.

Opened the unchanged satellite review lane and provider-review citation instructions for the affected behavior. No documented behavior changed in the repair. No AREA.md or lesson removal is in the repair, no live or paid operation occurred, and this seat changed no code and made no commits.

Requested transition: `akrogon phase inline-claim-credit merge --slot B --verdict ready`.

## 2026-11-05 merge attempt 548683e9-97e6-4836-9f1d-58209c107291

Outcome: red merge verification, handoff to A for a fixture/test correction. No merge or push was attempted by B.

Recorded rebase target: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`.
Previously reviewed head: `9aa77d2467f9f9e40d89b002a5047977389ddbfd`.
Rejected/tested top: `1b640671ba90750892b54aebe3d676e8dc6086ce`.
Red verify run: `ed56394f-c97d-4d6c-8635-035010a2a267`.

The command applied the rebase. B confirmed clean worktree and exact top, made no fetch or rebase, and computed `git range-diff 155e9a11379874e23fd349ef66f6aa9d77cb751b..9aa77d2467f9f9e40d89b002a5047977389ddbfd 78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071..1b640671ba90750892b54aebe3d676e8dc6086ce`: all nine commits compare equal. Evidence was read back:

```text
check merge-b-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-merge-b-state-1793872157751-2682829.log
```

### M1. Recorded fixture blocks the recorder's session-limit test

The command's invocation was:

```bash
akrogon verify --attempt 548683e9-97e6-4836-9f1d-58209c107291
```

Its receipt records successful setup and this failing configured merge command, exactly as invoked:

```bash
bun run framework:verify
```

Exit 1, kept log read with `akrogon log`:

```text
check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-verify-1793872117742-2471221.log
```

The failure is in the `hooks:selftest` child command, whose configured invocation is:

```bash
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

Failing unit: `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`, `B-F3: a three-handoff copy repair refuses before launching beyond its one-session grant`, line 348. The selftest run completed with 4959 pass and 1 fail. All other reported test failures were checked: this is the only failing test, while negative-test diagnostic messages elsewhere are expected output. The satellite-content child suite itself passes 685 tests on this integrated top.

Short failure excerpt:

```text
Expected to contain: "session guard: copy repair"
Received: ... error: CLAIM_BINDING_WRONG_PROVIDER: 4.9
  at assertNumberCoverage (.../content-weaver-contract.ts:1147:19)
  at assertClaimBindings (.../content-weaver-contract.ts:999:3)
  at synthesizeEvidence (.../record-fixture-weave.ts:264:14)
  at recordAttempt (.../record-fixture-weave.ts:814:30)
(fail) B-F3: a three-handoff copy repair refuses before launching beyond its one-session grant
```

Source and cause: `recordingFixture` copies the real recorded `fixture-network/sites/*/04-content` pages into the test's scratch repository. The recorder synthesizes evidence for unnamed kept pages and calls the live claim gate. Those recorded pages include figures followed by a separate `Source: maps.example, 2026-05-01.` sentence, for example `sites/site-2/04-content/pages/water-heater-installers.md:24`. They do not satisfy design 3a's sentence-scoped host rule. Consequently the real claim gate throws before the test can exercise the copy-repair launch budget. The fixture-network README documents these as recorded outputs consumed by the recorder, and its `synthesizeEvidence` implementation confirms that path. This supplies a concrete execution source for the previously deferred attribution-fixture concern.

This cause is in the leaf's changed claim behavior, so the unrelated-red retry/known-red rule does not apply. No red rerun or base-red filing was made. B cannot correct the test's fixture/expectation under the merge exception, and will not weaken the product's sentence-credit rule or replace the expected session-limit failure with an earlier claim error. This is not a mechanical lint/schema/generator repair.

### Handed to A

**M1:** correct the test/recorded-fixture setup under design 3a so it reaches and continues to prove the session-limit refusal. Preserve the original session-limit assertions and fixture-byte preservation check. Any recorded fixture or expectation changes need their real-source/design citation and `Test-Change:` trailers. No new or widened paid/live operation is authorized by this handoff.

Use this narrow reproducing command through `akrogon run-check`, rather than the whole merge suite:

```bash
akrogon run-check --name merge-m1-repro -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'B-F3: a three-handoff copy repair refuses before launching beyond its one-session grant'
```

Record its red result on rejected head `1b640671ba90750892b54aebe3d676e8dc6086ce`, then its green result after correction, including exact commands, arguments, base and head in `implementation/report.md`. The next check.review must confirm that evidence before another merge turn.

No code changed, commits were made or grants consumed by B in this merge pass. Requested transition:

```bash
akrogon phase inline-claim-credit check.fix --slot B --attempt 548683e9-97e6-4836-9f1d-58209c107291
```

## 2026-11-05 check.review after merge repair M1

Verdict: **ready**.
Base: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`.
Rejected merge head / repair baseline: `1b640671ba90750892b54aebe3d676e8dc6086ce`.
Reviewed head: `e429308afb88cc067e2d299964a9519a8dd02725`.

Re-read the skill references, brief, design, plan and implementation report. Reviewed only the repair from the rebased head recorded at merge. It is one test-only commit, `e429308afb`, with 49 additions to `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`. No further refresh occurred, so no new range-diff was needed. Verified ancestry, clean worktree and `git diff --check`.

### M1 closed

The test setup adapts its scratch copies of old recorded pages to design 3a's sentence-scoped host rule, then updates the two manifest body hashes checked by `synthesizeEvidence`. It runs before each test takes its byte-preservation baseline. The recorded repository artifacts and product gate remain unchanged.

The session-limit test still requires the original refusal, the exact event sequence `['batch', 'judgment']`, and unchanged fixture bytes during recorder execution. No assertion is removed or weakened, and no new mock replaces the claim gate, recorder, hash check or budget guard. The helper fixes the copied prerequisite data so the real recorder can reach the behavior under test. The whole file also retains and passes its successful recording, outside-finding refusal, chrome-only and gate-after-repair cases.

Read A's rejected-head reproduction and repaired runs with `akrogon log`. The rejected test fails with expected `session guard: copy repair` versus actual `CLAIM_BINDING_WRONG_PROVIDER: 4.9`. The same narrow command then passes on the repaired head:

```bash
bun test --timeout=30000 --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'B-F3: a three-handoff copy repair refuses before launching beyond its one-session grant'
```

The implementation report records the original configured merge command `bun run framework:verify`, its claim-binding failure, rejected base/head, the exact narrow reproduction with arguments, the repaired base/head and its green result. It is a fixture correction, not a proof-command correction. The recorded red/green evidence satisfies the red-merge re-check requirement. No test/helper change follows the recorded final file run.

```text
check merge-m1-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-merge-m1-repro-1793872279161-2688971.log
check merge-m1-green2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-merge-m1-green2-1793872788872-2752704.log
check merge-m1-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-merge-m1-file-1793872808244-2753330.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-cheap-1793872836322-2757861.log
check recheck-m1-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-recheck-m1-diff-1793872883799-2770323.log
check recheck-m1-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-recheck-m1-audit-1793872913579-2775776.log
```

Read back every cited log. The narrow repaired run has 1 pass, 0 fail. The complete file has 7 pass, 0 fail and 148 assertions. Verify receipt `9bacd1f1-f3e2-4178-8a54-93418582fd75` records successful setup and the configured cheap check with exit 0 on exact reviewed head `e429308afb88cc067e2d299964a9519a8dd02725`. The full merge suite remains the next merge attempt's responsibility. No redundant test rerun was needed in this review.

### Trailer and scope judgment

The only added trailer since the merge baseline is:

`Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts normalizes the recorded 04-content pages it copies — the fixture's claim sentences predate design 3a's sentence-scoped host credit and carry trailing Source: maps.example lines or standalone Source lines the dossier's host-form bindings no longer accept — by folding 'per maps.example' into each rating/count-bearing sentence and restamping the two manifest body hashes; no existing expectation changed`

The path matches the installed `src/test-files.ts` rule. Design 3a and M1's recorded real test failure justify adapting these copied inputs. The trailer accurately describes the diff, and the existing assertions are unchanged. Previously accepted trailers and findings remain unchanged because the repair is a direct descendant of the rejected top and touches only this test setup.

Opened the fixture-network README and the live `synthesizeEvidence` contract. No documented behavior changed. No AREA.md, recorded repository fixture, runner configuration, test skip or lesson removal is in the repair. No product behavior changed, so earlier criterion proofs remain applicable. No new defect, missing proof, operator action or reusable Nit remains. B changed no code, made no commits and launched no covered operation in this re-check.

Requested transition: `akrogon phase inline-claim-credit merge --slot B --verdict ready`.
