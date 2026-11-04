# Review B: copy-decision-replay

Date: 2026-11-03. Phase: `check.review`. Verdict: **fix**.

Base: `77206757568c265027fca044f970fc0e40d700df`.
Reviewed head: `5463ae7d6b4823b495aac59883de42894733509d`.

Reviewed all four changed files against brief criteria 1–4, design exclusions, plan D1–D5, implementation report, verify.md sections 3–5, and the hook/advance-phase contracts. Initial review was blind. No code or test files were changed or committed during review. No AREA.md or lesson changes occur in this diff. The only documentation edit adds the requested fresh-dispatch sentence.

## Fixes

### F1: Changed residual rechecks retain stale acceptance bindings

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2530–2534`.

Real source: the documented collect/judge/recheck flow in verify.md sections 3–5. A read-only peer can change while its residual awaits an answer. The verify session then writes a fresh evidence-bound verdict keeping that residual by `reference: 0`, and the operator accepts the freshly rechecked finding.

The new residual filter suppresses every outcome already in `cycle.awaiting`, including a changed verdict. It never checks `copyVerdictReplay`. Consequently `awaitingRecordFor` does not refresh the finding text or `bound_pages`. `persist` advances the snapshot/baseline anyway. The next accept compares current judged evidence with the old awaiting binding, voids the decision, and halts again. Repeating it retains the same stale binding. This breaks criterion 3's unchanged behavior for changed verdicts and verify.md's acceptance contract.

Concrete reproduction uses the existing real `verifyMain` boundary and copy-cycle fixtures:

1. `copyRepo`, `writeGateHandoff`, and `seedResidual` establish awaiting peer finding `f0`.
2. Write the peer body as `peer revised opening.\n\npeer notes.\n`, collect the stale verdict, and write a current verdict with finding `peer colliding framing, rechecked after peer update`, `reference: 0`, and the peer `peer notes` passage.
3. Recheck, then answer `f0` with `accept` and reason `accept current peer wording after recheck`.

Head result: awaiting binding equals current evidence is `false`, the halt still prints the old finding text, and acceptance exits 1 with `VERIFY_COPY_RESIDUAL`. The identical scenario using the base revision's verifier returns binding equality `true` and acceptance exit 0. The comparison loaded the base verifier with absolute imports into the unchanged dependencies and reused the same fixture boundary. Temporary copies and fixture roots were removed.

Evidence, read back with `akrogon log`:

```text
check review-B-residual-recheck-head: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-review-B-residual-recheck-head-1793714361218-3785207.log
check review-B-residual-recheck-base: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-review-B-residual-recheck-base-1793714383927-3797003.log
```

Repair the suppression at its source so only an unchanged replay retains the unanswered record. Changed residual rechecks must still refresh the awaiting record as before. Add the reproducing boundary test, shown red before the fix and green after.

### F2: Criterion 4's lifecycle proof omits required observations

Location: `.claude/skills/write-satellite-content/test/phase-close.test.ts:540–562`, `phaseHandoff` at line 258, and `completeDispatch` at line 367.

Criterion 4 explicitly requires a newly admitted dispatch carrying the decisions and the halted attempt preserved as failed after completion and advancement. The added test calls `completeDispatch` without decisions. `phaseHandoff` constructs empty inputs for this call, and the helper writes a generic DONE log. The test's sole attempt-history assertion runs before the new dispatch. It never reads the failed attempt after completion or `advance-phase`, so losing or clearing that evidence during either operation would pass every added assertion. Arm B does cover the unrelated-failure refusal.

This is a missing criterion outcome, not a request for additional optional coverage. The current green lifecycle result proves generic same-skill supersession and unrelated-failure refusal, but cannot prove the complete criterion 4 claim in the implementation report.

Evidence: source read-back and the current lifecycle run:

```text
check review-B-final-locations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-review-B-final-locations-1793714409882-3840467.log
check review-B-lifecycle-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-review-B-lifecycle-source-1793714293801-3751115.log
check lifecycle-test: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-lifecycle-test-1793714205198-3723031.log
```

The existing hook fixtures, handoff builder, `runVerifyOnce`, and state reader provide the machinery. A should complete the planned scenario by carrying the decisions into the new dispatch and checking that the same failed attempt and its failure evidence remain after successful advancement. No new runner or live action is needed.

### F3: The planned lifecycle proof command matches no tests

Location: plan.md, C4 criterion-to-observation command, and implementation/report.md commands/results.

Running the plan's exact command, `bun test --isolate -t 'halted dispatch is superseded' ./.claude/skills/write-satellite-content/test/phase-close.test.ts`, exits 1 because the regex matches zero tests. The actual new test omits `is`. The report instead records the shorter filter `halted dispatch`, which does run one test, but contains no proof-command correction record with old command, new command, reason, and equivalence evidence as required by plan-issue's proof-command rule.

The current full-file green run does not repair the broken planned invocation. Record a valid correction under that rule and rerun it after F2's test changes, retaining a deliberate-break result for the corrected proof.

```text
check review-B-planned-lifecycle-filter: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-review-B-planned-lifecycle-filter-1793714409174-3839644.log
```

The log was read back. Its diagnostic is `regex "halted dispatch is superseded" matched 0 tests`.

## Verification and test provenance

Existing evidence was reused rather than rerunning configured checks on an unchanged head. Read back the current A-seat logs: replay proofs pass 5/5, verifier file passes 117/117, lifecycle proof passes 1/1 with the report's shorter filter, and phase-close file passes 5/5. The cheap-check log identifies the reviewed head and completes green. The report records `akrogon verify` green on this same head. The test files were committed in `6f770d8ec231a817f2daee8563f1d5494b00533f` and were not subsequently edited, so these green runs postdate the current tests and product implementation.

Read back the planning red log `implementation/check-replay-tests-1793713174673-3572388.log`: all five new replay tests fail on the original behavior. Also read back `implementation/check-lifecycle-red-cd4-1793713381753-3581695.log`: deliberately disabling supersession fails the lifecycle case at advancement. This establishes that the existing tests catch replay failure and supersession failure, but does not close F1–F3.

Current green logs read through `akrogon log`:

```text
check replay-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-replay-tests-1793714202923-3722912.log
check verify-network-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-verify-network-full-1793714210353-3723671.log
check phase-close-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-phase-close-full-1793714210304-3723673.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-cheap-1793714230352-3725307.log
```

The initial `review-B-residual-recheck` capture ran no scenario because stdin was unavailable to its Python invocation. It is not proof. The subsequent `review-B-residual-recheck-head` and `-base` captures above ran the named test and preserve their own exit statuses. Both review reds have a direct cause in this leaf's changed behavior or planned proof, so neither is a known-base red or an inconsistent check.

The closed-cycle discriminator is a justified refinement: the brief targets halted verdicts, and unchanged F8 explicitly requires a clean-cycle unreferenced rerun to remain invalid. Canonical replay binding, the primary accept/repair_again cases, mixed dispositions, floor routing, and repeat behavior are otherwise supported by the current tests. No planned tests were deleted, disabled, or filtered by a changed runner configuration.

## Test-Change trailers

Target range: `77206757568c265027fca044f970fc0e40d700df..5463ae7d6b4823b495aac59883de42894733509d`. The changed-file rule in akrogon's `src/test-files.ts` matches both existing test paths. Commit `6f770d8ec231a817f2daee8563f1d5494b00533f` contains:

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criteria 1-3 reproduce the verbatim halted verdict re-judged as new findings instead of binding f<i> decisions to the findings the halt named (Tamdoma/tamdoma-framework#535)
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts brief criterion 4 locks halt-then-new-dispatch-then-advance through the gate rule with the halted attempt preserved as failed and an unrelated failure still refusing
```

Both trailers cite applicable brief outcomes and justify additive tests. No old expectation or regression was removed. F2 identifies the remaining gap in the second trailer's claimed proof.

## Disposition

Verdict: **fix**. F1 is a product repair for B. F2 needs A's completion of the existing criterion proof. F3 needs A's proof-command correction. No operator-only actions or reusable Nits are held. No grants or paid/live operations were used.

## check.repair — 2026-11-03

Read both initial reviews on head `5463ae7d6b4823b495aac59883de42894733509d`. Repaired head: `e2f70d7e7fa8a2a69554a33266952941825b6a6a`. The branch was not refreshed or rebased in this pass.

### Repaired findings

- **B-F1:** added the real-boundary reproduction in commit `5f5bbfc9c01d205593b2c3024a855e93c8a0ee16`, then fixed the residual filter in separate commit `777d94d1278ad711583aaf23b3477ac8d0164022`. The filter now suppresses an existing awaiting record only when `copyVerdictReplay` confirms unchanged findings and evidence. Changed rechecks again refresh their finding and judged-page binding. The existing replay predicate already defines equality, so no second comparison mechanism was added. The search found one residual suppression site. The regression is the only test written by B and carries a `Test-Change` trailer citing B-F1's operator/recheck source and criterion 3.
- **A-F1:** commit `e2f70d7e7fa8a2a69554a33266952941825b6a6a` fixes verify.md section 3. Before: the reference/new-finding rules had no replay exception. After: “When rerunning a halted verdict with unchanged `findings` and `bound_evidence_sha256`, each finding binds to its own index in the stored verdict snapshot before reference or new-finding routing.” The existing rules follow under “Otherwise, in a recheck”. This documents the locked behavior without changing a design decision. Before/after source is retained in `repair-B-context` and `repair-B-doc-edit` below.

### Verification

The F1 reproducer fails before the fix with acceptance exit 1 and `VERIFY_COPY_RESIDUAL`, then passes with acceptance exit 0, empty repairs, and the supplied acceptance reason. The exact command both times was `bun test --isolate -t 'a changed peer residual recheck' ./.claude/skills/write-satellite-content/test/verify-network.test.ts`.

On the final committed head, the planned command `bun test --isolate -t 'replay:' ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes all six cases, including the five original A-authored proofs of criteria 1–3. This accepts the product repair using planned proofs B did not write. The full verifier file passes 118/118. `bun run skills:typecheck` exits 0. All cited logs were read back with `akrogon log`.

```text
check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-F1-red-1793714583724-3994461.log
check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-F1-green-1793714602699-4002531.log
check repair-B-replay-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-replay-proofs-1793714641534-4018943.log
check repair-B-verifier-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-verifier-suite-1793714642783-4018944.log
check repair-B-skills-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-skills-typecheck-1793714644442-4018942.log
check repair-B-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-context-1793714549489-3978595.log
check repair-B-doc-edit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-repair-B-doc-edit-1793714623730-4011939.log
```

C4 remains unaccepted pending the two proof corrections below. Its hook fixture, helpers, and product lifecycle code were not changed by B. No new live action or machinery is needed. No configured full check set or merge checks were run in this `check.fix` handoff pass. No operator actions or reusable Nits are held by B.

### Handed to A

- **B-F2:** criterion 4 lacks the decision-bearing dispatch case and post-advance failed-history observation. Exception: a missing case the existing `phase-close.test.ts` hook fixtures, `completeDispatch`, `runVerifyOnce`, and state reader can exercise. Complete that scenario and retain current proof after the last test/helper edit.
- **B-F3:** the planned C4 filter matches zero tests. Exception: proof-command correction under plan-issue's `plan.synthesis` rule. Record old/new commands, reason, and equivalence evidence, then run the corrected command after B-F2, with a deliberate break still failing. Update implementation/report.md to reflect the final head and remaining/current evidence.

Requested destination: `check.fix` for A to finish B-F2 and B-F3. Both doable repairs above are committed, and the worktree is clean.

## Re-check after check.fix — 2026-11-03

Verdict: **ready**. Reviewed base `5d509bb677681e372fb0583872ce9639e665fedc`, head `447e6a27470c4c256c30fd58e43387dffb4e76f1`. Prior initial-review base/head: `77206757568c265027fca044f970fc0e40d700df` / `5463ae7d6b4823b495aac59883de42894733509d`. Prior B repair head: `e2f70d7e7fa8a2a69554a33266952941825b6a6a`.

### Scope and rebase

Computed the required `git range-diff 77206757568c265027fca044f970fc0e40d700df..5463ae7d6b4823b495aac59883de42894733509d 5d509bb677681e372fb0583872ce9639e665fedc..447e6a27470c4c256c30fd58e43387dffb4e76f1`. The three initial commits are unchanged patches. The six added commits are B's reproduction, product repair, and doc repair, followed by A's lifecycle proof, failed-attempt retention fix, and conflicting test-expectation correction. Also compared the complete old B-repaired range through `e2f70d7e7f` with the refreshed range through `2d2a697cc2`: all six commits compare equal. Main's commits were not reviewed as leaf repairs. No conflict-resolution change or omitted repair was found.

Reviewed the added/changed repair commits, their live consumers, current verify.md sections 3–5, hook retention code and phase-lifecycle documentation. No AREA.md or lesson file changed. The documented replay exception remains accurate. The newly repaired retention behavior fulfills criterion 4, and no additional claim in the inspected phase-lifecycle page requires correction. No code was changed or committed in this re-check.

### Finding disposition

- **B-F1 resolved:** unchanged-patch rebase preserves the exact-replay guard around residual suppression. The current `replay-rebased` proof passes the changed-peer acceptance regression along with the five original replay cases.
- **A-F1 resolved:** the rebased doc commit retains the halted-verdict exception before the ordinary reference/new-finding rules.
- **B-F2 resolved:** `f017d3311425f8870625889133e424699e31de37` carries the decisions file into the newly admitted completing dispatch, reads the completed record's handoff inputs, and checks the preserved failed attempt after advancement. The added observation exposed `deleteBlueprintPhaseRecords` deleting that history. `89cdbfa20196f82273e3c4ff717aa23157f6bce2` preserves attempts with failure evidence during the phase sweep. The existing clean-attempt and dispatch cleanup remains covered. `447e6a27470c4c256c30fd58e43387dffb4e76f1` corrects the old failed-attempt deletion expectation to the outcome brief criterion 4 explicitly requires, while retaining the clean-attempt deletion assertion. The criterion still checks unrelated-failure refusal.
- **B-F3 resolved:** report.md records the old zero-match command, replacement `bun test --isolate -t 'halted dispatch' ./.claude/skills/write-satellite-content/test/phase-close.test.ts`, reason, and equivalence evidence. Plan C4 now names that command. The filter runs the same single lifecycle case. Its added post-advance history observation fails on the unfixed product (`lifecycle-fixed`, expected preserved/received missing) and passes on the repaired/rebased product. This satisfies the proof-command guard without weakening the criterion.

### Verification evidence

Read every cited log with `akrogon log`. The current lifecycle case passes 1/1, the complete phase-close file passes 5/5, replay proofs pass 6/6, and the refreshed close-attempt/lifecycle-prune suite passes 26/26. The earlier broader adjacent suite passes 190/190 after the expectation correction. Current rebased runs postdate the latest test/helper edits. The cheap log binds base `5d509bb677681e372fb0583872ce9639e665fedc` and reviewed head `447e6a27470c4c256c30fd58e43387dffb4e76f1`; report.md records the whole `akrogon verify` receipt green on that head. Existing current proof was reused. No test or full check set was rerun without a missing result or specific concern.

```text
check lifecycle-fixed: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-lifecycle-fixed-1793714951284-45347.log
check lifecycle-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-lifecycle-rebased-1793715187673-245273.log
check replay-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-replay-rebased-1793715188420-245660.log
check phase-close-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-phase-close-rebased-1793715198452-246870.log
check sweep-adjacent-2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-sweep-adjacent-2-1793715161521-226239.log
check sweep-adjacent-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-sweep-adjacent-rebased-1793715198655-250952.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-cheap-1793715219273-251926.log
check recheck-B-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-recheck-B-range-1793715247780-277442.log
check recheck-B-repair-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-recheck-B-repair-source-1793715253237-278136.log
check recheck-B-final-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-recheck-B-final-audit-1793715306187-287290.log
```

### Repair Test-Change trailers

The unchanged initial trailers remain judged above. The repair trailers in the refreshed target range, matched by `src/test-files.ts`, are:

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review-B F1 traces a pending peer residual through a changed evidence-bound recheck and operator accept, which must still close under verify.md sections 3-5 and brief criterion 3
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts brief criterion 4 locks halt-then-new-decision-dispatch-then-advance with the halted attempt preserved as failed after advance-phase; the prior test omitted the decisions and the post-advance read (review-B F2)
Test-Change: .claude/hooks/tests/close-attempt-records.test.ts brief criterion 4 requires the halted attempt preserved as failed after advancement, contradicting the close-deletes-all expectation for the failed record
```

Accepted: the first two add the identified behavior/criterion checks. The third corrects an expectation contradicted by the explicit brief outcome, with the failed old assertion and subsequent green run retained. No test guarding clean cleanup or unrelated-failure refusal was removed.

No new blocking defect was introduced by the repairs. No Fix, operator action, or reusable Nit remains held by B. Worktree and index are clean. Requested destination: `merge`.

## Merge turn — 2026-11-03

Attempt `345b05e7-ded2-4be4-a27b-d56ff0ae1561`, handed over with `wake=red`, run `202b0e5d-72be-4420-9f99-54f520755e93`. Rebase target: `f158fd0b07246220dc5e7780d2f3db83c7854e25`. Applied/tested head: `95ebe7fd05ba3ca76f5fb6d8fd57ecb3c283e3cd`. Compared the prior reviewed range `5d509bb677681e372fb0583872ce9639e665fedc..447e6a27470c4c256c30fd58e43387dffb4e76f1` against the applied range: all nine patches compare equal. No code changed or commit was made in this turn.

The command's original `akrogon verify --attempt 345b05e7-ded2-4be4-a27b-d56ff0ae1561` failed its merge command on that head. The failing descendant was `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` (`test:variant-parity`, inside `framework:verify:rest-c`). Actual failure: `[FAIL] fixture scroll-reveal: expected pass, failures: native:scenario:hero/bar-fill`; the opacity end sample was `0.312745`, expected `1`. The package script, verifier, fixtures and browser dependencies have no changes in this leaf's six-file diff. The content suite passed 593/593 in the red run. This established no plausible cause in the leaf and triggered the one unchanged-head retry required by Shared endings.

Reran the exact `akrogon verify --attempt 345b05e7-ded2-4be4-a27b-d56ff0ae1561` command without changing the tree. Retry run `f5834684-a601-43e8-aa4e-98c3303b3ee7` completed with exit 0 and `verify merge 95ebe7fd05ba3ca76f5fb6d8fd57ecb3c283e3cd: green`. Outcome: **inconsistent**, original red then whole-green retry. No known-red claim or base-red filing is made. Both retained logs were read with `akrogon log`.

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-verify-1793717320579-1350535.log
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/implementation/check-verify-1793717679759-1548040.log
```

The completion owner has one leaf brief under `copy-bound-accept`; gathered that brief for completion. No live proof fixtures or paid operations were created by this seat. Proceeding to the final merge gates on the green tested head.
