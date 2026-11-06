# Review B: writer-move-duties

Date: 2026-11-04. Initial blind review, slot B.

Base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`
Reviewed head: `02cfae2d35fbf155fa043a23ba9813aabdc528a1`
Verdict: **nits**. No Fixes or operator actions.

## Scope and contracts

Reviewed the whole four-file diff against brief criteria 1–4, locked design 1a/2b, plan D1–D7 and the implementation report. The worktree was clean. No schema, gate, fixture, recording, runner configuration or existing assertion changed. No AREA.md or lesson removal is in the diff.

Home and about drop the specified move duties and explicitly source their section plans from `direction.section_intents`. Identity grounding, the self-description opening ban, proper-noun constraints, dilutor and client-link rules, and disclaimer pointers remain. Home retains supplied-evidence-only local claims, the final-paragraph sentinel prohibition and the unheaded who-writes paragraph with unrestricted position. About retains supplied-facts and link restrictions. Prep binds intents to the site's purpose and evidence and reader_purpose to the publication's own words, with both prohibited patterns stated.

Opened the affected instruction pages and followed docs/reference-index.md through the skills area and fixture README. The unchanged satellite review lane and quickref still describe the remaining duties correctly and prescribe none of the removed moves. No affected index pointer needs changing.

Inspection evidence, read back with `akrogon log`:

- `check b-review-scope: 0 implementation/check-b-review-scope-1793802766543-3530856.log`
- `check b-review-contracts: 0 implementation/check-b-review-contracts-1793802778784-3531957.log`
- `check b-review-final-evidence: 0 implementation/check-b-review-final-evidence-1793802843924-3539473.log`

## Verification

The report uses the planned test commands without filtering or disabling cases. No proof-command correction was made. The recorded instruction run contains all 32 current cases. Its timestamp precedes the final product commit, so I also ran the current committed instruction suite after the configured locked dependency setup:

- `check b-current-instructions: 0 implementation/check-b-current-instructions-1793802882065-3543768.log` — 32 pass, 0 fail, 441 assertions.
- `check c4-direction-gate: 0 implementation/check-c4-direction-gate-1793802638104-3504677.log` — read back, 6 pass.
- `check c4-summit-replay: 0 implementation/check-c4-summit-replay-1793802649436-3505606.log` — read back, 186 pass, including real prepare-briefs reproducing the recorded Summit briefs. The sole contact_form_fact omission already exists at the base.
- `check c4-brief-schemas: 0 implementation/check-c4-brief-schemas-1793802652017-3509247.log` — read back, 22 pass, including fixture manifest/evidence validation and recorded contact reassembly.

The unchanged schema/gate/replay inputs justify retaining those existing observations. Read the planned red demonstrations for move removal, who-writes, self-description, both prep constraints and schema minItems. They exercise the claimed failures. Earlier unsuccessful mutation attempts are disclosed in the plan and do not replace the final red demonstrations.

Configured checks receipt `82eecb79-db9e-47d3-9bbb-d36870c1bb29` in issues/verify-runs.jsonl records this exact head and tree, setup 0 and cheap exit 0. Read back `implementation/check-cheap-1793802716365-3513547.log`; the recorded satellite fixture-network replay completes successfully. No required check is red or blocked. The full check set was not repeated.

No grants exist or are needed. The leaf logs show local file tests, setup and configured verification, with no paid/live launch or recording change. Review launched no covered operation.

## Test-Change trailers

In `fe9b363b3709a61f738a3fd6aa77186c11edd4a8..HEAD`:

`877cacf17b798dbc5438a3dad115447e9b258f30`:

```text
Test-Change: .claude/skills/write-satellite-content/test/direction-instructions.test.ts writer-move-duties criteria 1,2,3
```

The path matches src/test-files.ts through both its test directory and .test.ts basename. The cited criteria require the new cases. The commit only adds assertions and cases, preserving every existing expectation. The product commit changes no test file. Trailer accepted.

## Nit N1: exact prose sentence in section-plan assertions

At direction-instructions.test.ts:106, SECTION_PLAN_LINE pins the entire sentence “The section plan comes from `direction.section_intents`”; both new move-removal tests require it verbatim. Equivalent guidance such as “Use `direction.section_intents` to plan the sections” would fail those assertions despite satisfying criterion 1. Other new phrase patterns also rely on the chosen editorial wording.

Deferred because the current instructions meet the criterion and all tests pass. This is wording coupling with no current functional failure, which the review rules classify as a Nit. A demonstrated current false failure on required content, or a realistic incorrect instruction passing as the sole proof of a done outcome, would promote it to a Fix. No test or issue was added for this concern.

Recorded N1 as a new case in the matching judgment lesson at the registered checkout's learnings/history/2026-09-30-resolver-guidance-prose-tests.md. The existing active lesson line already names this mechanism, date and history, so no duplicate line was added. The history edit is left uncommitted for the operator.

## Result

All four done outcomes hold. Submitted `nits`, requesting merge. The phase command's actual aggregate result is reported in the pass footer.

## Merge attempt 7aec57bb-7c8b-4ff8-8029-cda29ce2946b, 2026-11-04

Result: merge blocked by a stale existing test expectation. Handed to A through check.fix. The earlier review missed this consumer test; the narrow criterion proofs and cheap checks did not exercise it.

- Rebase target / batch built_on: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`.
- Prior reviewed head, applied top and rejected tested head: `02cfae2d35fbf155fa043a23ba9813aabdc528a1`.
- Rejected verify run: `4381393c-8413-43ee-ba0f-4ad984860568`, merge scope, exit 1. Receipt read from issues/verify-runs.jsonl.
- Invocation: `akrogon verify --attempt 7aec57bb-7c8b-4ff8-8029-cda29ce2946b`.
- Failing receipt command, exactly as invoked: `bun run framework:verify`.
- Kept output: `implementation/check-verify-1793803287094-3558266.log`, read with `akrogon log`.
- Failing child command: `bun test --isolate ./.claude/skills/write-satellite-content/test/` (`test:satellite-content`).

Relevant failing output:

```text
reader-focused-copy.test.ts:184:18
Expected to contain: "how the site researches"
(fail) page-kind instruction changes > the about page keeps its required research duty tied to the reader-focus rule
619 pass
1 fail
Ran 620 tests across 34 files.
error: script "framework:verify:core" exited with code 1
error: script "framework:verify" exited with code 1
```

### Fix F1: retire the expectation for the removed about research duty

Real source: the configured merge suite runs reader-focused-copy.test.ts:182–187 against the live about template. Its assertion at line 184 requires `how the site researches`, the exact wording removed from page-kind-about.md by this leaf. Base inspection confirms that wording belonged to the old mandatory research-method move. The consequence today is the real merge suite exiting 1, preventing landing.

Brief criterion 1 and locked design 1a explicitly remove the ordered about method duty. Identity grounding in `research_method` remains required and remains present. Correct the outdated expectation using that brief/design outcome as its source, preserving tests of the surviving fidelity contract. Do not restore the removed duty just to satisfy the old test.

This is an existing test expectation correction, excluded from B's merge repair authority by merge-issue's solo rule and its check-issue repair exceptions. A owns the correction and its Test-Change trailer. The narrow reproducing command for A is:

```bash
akrogon run-check --name merge-about-duty-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts
```

A must record the red reproduction on the rejected head and the green result after correction, plus the rejected and repaired base/head and exact commands in implementation/report.md as required for check.fix after a red merge. This is a test-contract correction, not a request to narrow the configured suite.

The failure is directly caused by the leaf's intended template change. No unchanged-head retry, known-red comparison or base-red filing applies. No code, test, fixture or recording was edited in this merge pass. The worktree remains clean at the applied top. No paid/live operation or grant was used.

Inspection evidence:

- `check b-merge-context: 0 implementation/check-b-merge-context-1793803317826-3814020.log`
- `check b-merge-red-cause: 0 implementation/check-b-merge-red-cause-1793803343111-3815506.log`

## Re-check after check.fix round 1, 2026-11-04

Verdict: **nits**. F1 resolved. No new blocking finding or operator action.

Prior reviewed/rejected head: `02cfae2d35fbf155fa043a23ba9813aabdc528a1`.
Prior base and refreshed handoff base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`.
Reviewed repair head: `ae04800dd6036f050282feeea358a8a9619c4013`.

The report records a refresh, so I computed:

```bash
git range-diff fe9b363b3709a61f738a3fd6aa77186c11edd4a8..02cfae2d35fbf155fa043a23ba9813aabdc528a1 fe9b363b3709a61f738a3fd6aa77186c11edd4a8..ae04800dd6036f050282feeea358a8a9619c4013
```

The original two commits are unchanged; only repair commit ae04800dd6 is added. Reviewed that repair only: one test file changes, with no product, helper, fixture, schema, runner or instruction edits. The worktree is clean. No AREA.md changes or lesson removals. Opened the live about template to confirm its identity binding and section-plan contract. No documented behavior changed during repair.

F1 resolution: the obsolete required-research-move expectation and its stale comment are removed, citing brief criterion 1 and locked design 1a. The retained research_method assertion is strengthened to require the field inside the identity-statement bound. Section-plan attribution is checked. Removing the generic reader-word assertion is consistent with removing that mandatory research move, while other reader-focus tests remain untouched. No surviving fidelity contract is weakened.

### Evidence

implementation/report.md records the rejected merge invocation and failing output, run 4381393c-8413-43ee-ba0f-4ad984860568, rejected base/head, narrow reproducing command with --isolate and the full test-file path, repair commit, refreshed base/head and green rerun. This is an expectation correction with a cited changed outcome, not a proof-command correction. Read back:

- `check merge-about-duty-red: 1 implementation/check-merge-about-duty-red-1793803412984-3828336.log` — rejected-head reproduction, 9 pass and 1 fail, expecting the removed `how the site researches` phrase.
- `check merge-about-duty-rerun: 0 implementation/check-merge-about-duty-rerun-1793803434053-3831139.log` — same unfiltered file and runner arguments after correction, 10 pass and 0 fail, including the corrected identity-grounding case.

Configured leaf receipt f1e140c1-a852-4879-8eb5-03a78d8218b2 records repaired head ae04800dd6036f050282feeea358a8a9619c4013, setup 0 and cheap exit 0. Read back implementation/check-cheap-1793803462209-3832175.log; recorded satellite fixture replay completes. The earlier criterion proofs retain unchanged product inputs. No new test edits after the recorded repaired run are reported or present in the repair history. No additional suite run was needed for this review; full merge verification remains the next merge attempt's responsibility.

Inspection: `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1793803502535-3851670.log`, read back with akrogon log. This includes the independently computed range-diff, repair diff, commit trailer and configured receipt.

### Repair Test-Change trailer

Commit ae04800dd6036f050282feeea358a8a9619c4013:

```text
Test-Change: .claude/skills/write-satellite-content/test/reader-focused-copy.test.ts writer-move-duties criterion 1 + design 1a remove the ordered about research-move duty; corrected the stale expectation to pin the surviving research_method identity binding, no product change
```

Accepted: the existing test path matches src/test-files.ts and the cited brief/design outcome directly contradicts the old expectation. Earlier trailers remain as reviewed.

N1 remains non-blocking and also covers the repair's exact section-plan prose assertion. Its mechanism and evidence were already recorded for this leaf in the matching judgment lesson, so no duplicate lesson or issue is added. No covered operation or paid/live launch occurred. Submitted nits, requesting merge.
