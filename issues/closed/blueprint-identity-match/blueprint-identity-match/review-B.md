# Review B: blueprint-identity-match

Date: 2026-10-22
Phase: check.review
Base: `4a579e31bf1518e7e51631661a5745365ff64a89`
Reviewed head: `7c56ff0d03441111a2ffb6640fa895563a167344`
Verdict: **fix**

## F1 — Fix: handoff-to-workspace comparisons remain in dispatch lifecycle consumers

Brief criterion 4 requires every blueprint identity comparison in hooks to use the exported rule. Plan D11 and the report call the remaining comparisons “same-source record-keeping”, but the operands do not share a source:

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:649,671,947` reads `handoff.blueprint` from the dispatch's handoff file through `blueprintHandoffForRecord`. The other operand comes from the active workspace snapshot/effective phases. These are the same qualified-handoff/bare-state inputs this leaf fixes.
- `.claude/hooks/infrastructure/walk-receipt.ts:57` compares that same handoff field against the checkpoint gate's workspace-derived blueprint.

Realistic source and consequence today: batch-lane creates qualified handoffs while workspace state can remain bare, as documented by the brief and exercised by the new passing `completeDispatch` test. Once such a dispatch completes, `posttool-core.ts:475` calls `deleteBlueprintPhaseRecords(state, progression.blueprintName, departed.name)`. Its strict comparison at checkpoint line 671 misses the qualified dispatch, so advancement leaves the departed phase's record behind. For a checkpointed phase, a user approving that completion reaches `latestCompletedPhaseDispatch` from `userprompt-controls.ts:107` and `latestCompletedPhaseRecord` from checkpoint line 392. Both miss the completed handoff. The approval path consequently skips fresh deliverable verification for that dispatch, and the checkpoint transition obtains a null commit key and skips its step-commit tail despite completed dispatch evidence being present. The fresh-entry unfinished-record check at line 947 also misses equivalent-name dispatches.

Trace evidence (read back with `akrogon log`):

- `check review-b-traces: 0 implementation/check-review-b-traces-1792697207586-2935557.log`
- `check review-b-checkpoint-flow: 0 implementation/check-review-b-checkpoint-flow-1792697221677-2988963.log`

This is a criterion-4 gap with concrete lifecycle consequences, not a request to normalize workspace state or batch-lane output. Apply the shared identity rule to these handoff-versus-workspace comparisons and cover the completed qualified-handoff lifecycle at its existing boundary. State-versus-state snapshot/gate comparisons are a separate contract and need no change for this finding. If the locked architecture's five-file ownership prevents that repair, hand this finding to A to reconcile the scope with the brief rather than treating D11 as a waiver.

## Verification

Reviewed the complete eight-file diff, brief, design, plan, implementation report, reference index, hooks AREA/README, handoff schema, and validation documentation. No debate artifacts were present. No AREA file changed. No documented behavior changed beyond accepting equivalent blueprint references under the existing handoff blueprint field.

The helper moved verbatim. The three planned call sites use it and preserve mismatch text. No import cycle was introduced through `paths.ts`. New tests add assertions without deleting or weakening old expectations. The dispatch fixture's relative artifact paths and the route fixture's ambient-root binding are consistent with the actual path/root contracts. The report records the planned unfiltered commands on the final implementation, including a route rerun after its fixture correction. No planned runner was filtered or disabled. The failed exploratory filtered batch run does not replace the subsequent complete passing file run.

Read back the kept proof logs with `akrogon log`:

- DC1 red before product code: `check dc1-posttool-qualified-vs-bare: 1 implementation/check-dc1-posttool-qualified-vs-bare-1792696782577-2615220.log` (20 pass, 1 fail). Green: `check dc1-posttool-qualified-vs-bare: 0 implementation/check-dc1-posttool-qualified-vs-bare-1792696953391-2652760.log` (21 pass), including the new progression/unit-outcomes case.
- DC2 route: `check dc2-handoff-route-identity: 0 implementation/check-dc2-handoff-route-identity-1792697020141-2685549.log` (19 pass). Resolver: `check dc2-resolver-identity: 0 implementation/check-dc2-resolver-identity-1792696957456-2658270.log` (113 pass).
- DC3: `check dc3-validator-identity-guards: 0 implementation/check-dc3-validator-identity-guards-1792697029645-2688872.log` (289 pass), `check dc3-verification-gates: 0 implementation/check-dc3-verification-gates-1792697032821-2698961.log` (36 pass). Batch: `check dc3-batch-scripts: 0 implementation/check-dc3-batch-scripts-1792697072971-2735492.log` (45 pass).
- Required checks: implementation records `akrogon verify` green on the reviewed head. Read back `implementation/check-cheap-1792697122434-2760394.log`, covering the configured cheap checks including hook typechecking. No code changed during review and no check rerun was needed.

DC1–DC3 have passing evidence. DC4 fails source inspection for F1. No operator actions or Nits.

## Test-Change trailers

Checked against the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All three modified test files match that rule, and every commit modifying them carries the relevant trailer.

`84abe3eea`:

- `Test-Change: .claude/hooks/tests/dispatch-outcome.test.ts plan.synthesis blueprint-identity-match: new completeDispatch case proving qualified handoff vs bare state progression + resolved units`
- `Test-Change: .claude/hooks/tests/handoff-route.test.ts plan.synthesis blueprint-identity-match: new blueprint-identity describe with qualified/bare/repo-path equivalence and unresolvable mismatch`
- `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts plan.synthesis blueprint-identity-match: new draft cases for bare-state/qualified and qualified-state/repo-path equivalence plus unresolvable mismatch`

These additions map to brief criteria 1–3 and the reported batch-lane input source.

`7c56ff0d0`:

- `Test-Change: .claude/hooks/tests/dispatch-outcome.test.ts implement blueprint-identity-match: identity-batch fixture paths made repo-relative where the deliverable verifier and unit-outcomes path bases require them; no existing expectation changed`
- `Test-Change: .claude/hooks/tests/handoff-route.test.ts implement blueprint-identity-match: identity cases rebound to the ambient-root fixture blueprint because resolveBlueprint does not see the temp-root synthetic; no existing expectation changed`

Both corrections affect only newly added fixtures and preserve the intended outcomes. The cited path and root behavior is supported by the live implementation. Their green proof logs were recorded after the corrections.

## 2026-10-22 check.repair

Starting head: `7c56ff0d03441111a2ffb6640fa895563a167344`. Both initial reviews identify the same F1. No operator actions are open.

The brief's criterion 4 already covers the four stored-handoff versus workspace comparisons. Added the required dated implementation note to `plan.md` and changed no design decision or exclusion. The earlier implementation missed these because plan D11 treated stored handoffs as if they shared the workspace's textual representation. Source inspection confirms their origins differ. The source sweep finds the four affected filters in checkpoint and walk-receipt, now using `sameBlueprintIdentity`. Remaining checkpoint comparisons compare state/gate/tracker values. A's N1 concerns two handoff texts in residue-triage and is outside F1's handoff-versus-workspace scope.

Commits:

- `d032cf392`: one lifecycle reproduction test, with a `Test-Change` trailer citing batch-lane's qualified handoffs against bare workspace state. The test runs real admission/completion and checkpoint approval, reads the dispatch lookup and reconciliation result, and checks retirement.
- `05bfbd10f`: apply the exported rule to `latestCompletedPhaseRecord`, `deleteBlueprintPhaseRecords`, the unfinished-record filter in `reconcileChecked`, and `latestCompletedPhaseDispatch`. Preserve refusal of parsed blueprint-mode handoffs whose optional blueprint field is absent.

Evidence, read back with `akrogon log`:

- Before repair: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792697487098-3509233.log` (8 pass, 1 fail). The completed qualified handoff is absent from latest lookup, reconciliation incorrectly realigns instead of refusing, and checkpoint advancement leaves its dispatch record behind.
- After repair: `check repair-b-f1-green: 1 implementation/check-repair-b-f1-green-1792697510343-3620892.log` (8 pass, 1 fail). Those three observations now match. **The reproduction file is still red** because B incorrectly expected its `.spec` log to appear in Git. `step-baseline.ts` explicitly blocklists `.spec/` and `resolveStepOutputs` never includes `log_path`. The name “green” is only the attempted run's label, not a passing result.
- Independent planned proofs on the repaired product: `check repair-b-planned-proofs: 0 implementation/check-repair-b-planned-proofs-1792697578415-3778650.log`. Ran the exact planned commands, sequentially without filters: dispatch-outcome (21 pass), handoff-route (19 pass), handoff-resolver (113 pass), validate-handoff-schema (289 pass), verification-gates (36 pass). These rerun the affected DC1–DC3 proofs B did not write. The existing batch-script proof remains applicable because its runner and product inputs did not change in repair.
- Source sweep and diff check: `check repair-b-sweep: 0 implementation/check-repair-b-sweep-1792697516034-3663430.log`. No duplicate rule or strict handoff-versus-workspace comparison remains in the affected modules.

### Handed to A

- F1 proof: correct B's newly added test expectation in `checkpoint-skip.test.ts` under the skill's “any correction of a test expectation” exception. A `.spec` log must remain uncommitted. Use the existing checkpoint harness and step-baseline/frozen-output fixtures to prove that an eligible artifact outside `.spec` is committed at approval, or correct the false expectation with its cited blocklist contract. Preserve coverage of lookup, unfinished-record refusal and retirement. Rerun the complete checkpoint-skip file and record green evidence before treating F1 as closed. No missing runner or external machinery is involved.

The product comparisons are repaired, but F1 remains open for the corrected step-commit proof and a fully green reproduction run. No reusable Nit is held by B.

Final-head evidence supersedes the intermediate product runs above:

- The first `akrogon verify` failed typechecking because `ParsedHandoff.blueprint` is optional: `verify cheap: 2 implementation/check-cheap-1792697619923-3802544.log`. Read back the log and added explicit absent-blueprint branches, preserving the prior nonmatching behavior. Product commit amended from `86026ad52` to `05bfbd10f`.
- `check repair-b-planned-proofs-final: 0 implementation/check-repair-b-planned-proofs-final-1792697652753-4072619.log` repeats all five exact planned commands after that final product edit, with the same passing counts.
- `check repair-b-f1-final: 1 implementation/check-repair-b-f1-final-1792697653066-4113393.log` confirms the reproduction's only remaining failure is the false expectation about committing a `.spec` log. Lookup, reconciliation refusal, approval advancement and dispatch retirement all match their expected outcomes.
- Final `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1792697691395-4064466.log`; `verify leaf 05bfbd10feca57696f0307381f53525a2affdc11: green`. Read back the cheap log. This configured check receipt does not clear the separately failing reproduction. Worktree clean, no temporary helpers retained.

## 2026-10-22 check.review after check.fix

Prior reviewed base/head: `4a579e31bf1518e7e51631661a5745365ff64a89` / `7c56ff0d03441111a2ffb6640fa895563a167344`.
Handed-off base/reviewed head: `f3beea6df` / `2f2e6f025f144dc6cc5d139f3d3f23215ab0c22a`.

Computed the required range-diff independently. `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792697873455-795239.log` shows the original two commits unchanged by the rebase and three added repair commits: `c028e27df`, `5d5614612`, `2f2e6f025`. A second range-diff against B's repaired head `05bfbd10f` confirms A added only the test correction. Reviewed the added repair commits, not main's unrelated changes. No conflict resolution changed the original implementation.

F1 is resolved. All four stored-handoff versus workspace filters call the shared identity rule. The parsed handoff type permits a missing blueprint, and the explicit absence branches preserve the previous nonmatching behavior. The lifecycle test retains its assertions for completion, latest dispatch lookup, refusal of reconciliation over an unfinished record, checkpoint approval, phase advancement, and retirement. A corrected only the false assertion that a `.spec` log would be committed, citing the live `step-baseline.ts` blocklist and exclusion of `log_path`. This is a valid correction of an expectation contradicted by the existing product contract. No product behavior, runner, test scope, or existing regression assertion was weakened by A.

Repair test trailers (the original implementation's trailers remain evaluated above):

- `c028e27df`: `Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts F1: batch-lane qualified handoffs against bare workspace state must remain visible to checkpoint lookup, reconciliation, step commits and retirement`.
- `2f2e6f025`: `Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts check.fix blueprint-identity-match F1 repair: the 'committed: 0' expectation contradicted the step-baseline blocklist contract (.spec/ outputs are never committed); probe renamed to log_uncommitted asserting the log stays out of HEAD`.

Both match the installed `src/test-files.ts` rule and cite the actual input or contract. The product repair commit modifies no test file.

Read back the evidence with `akrogon log`:

- `check checkfix-f1-checkpoint-skip-final: 0 implementation/check-checkfix-f1-checkpoint-skip-final-1792697791317-502245.log`: 9 pass, including the corrected lifecycle test, after its latest edit on the reviewed head. Combined with B's recorded red-before results, this closes the reproduction handoff.
- `verify cheap: 0 implementation/check-cheap-1792697841295-507617.log`: configured checks green on `2f2e6f025f144dc6cc5d139f3d3f23215ab0c22a`, as recorded by A's final `akrogon verify`.
- B's independent planned proofs remain applicable to unchanged inputs except the schema test file changed by main during refresh. Checked the changed-path set in `check recheck-b-evidence-scope: 0 implementation/check-recheck-b-evidence-scope-1792697882205-811746.log` and reran that exact planned command below to supply current evidence.

No AREA file changed. Reopened the checkpoint documentation and live output-commit contract. No documented behavior changed in this repair. The report's check.fix section supersedes its stale earlier limitation about these four filters. No new defects, operator actions, or reusable Nits are held by B.

Current schema proof: **inconsistent**, following the required single-retry rule. `check recheck-b-current-schema: 1 implementation/check-recheck-b-current-schema-1792697901073-839939.log` recorded 288 pass and one failure in `wireframe-default-route-parity > outputs_written outside deliverable_dir and context family still mismatches`: expected `output-parity-mismatch`, received no errors. Read back the failing output. `check recheck-b-red-cause: 0 implementation/check-recheck-b-red-cause-1792697936300-1001542.log` confirms the leaf only relocates the unchanged identity rule in the validator, while this case injects its phase context and exercises unrelated output parity. Neither this assertion nor its parity code changed in the repair. Main's schema-test change removes two satellite-audit fixture rows, not this case. No plausible causal link to the leaf's repair was found.

Retried the identical complete command in the same directory: `check recheck-b-current-schema-retry: 0 implementation/check-recheck-b-current-schema-retry-1792697940158-1001725.log` (289 pass, 0 fail), including the previously failing named case. Read back the retry log. The retry is accepted under the skill's inconsistent-check rule. No code or test was edited between runs.

Final verdict: **ready**. F1 and its test-expectation handoff are closed. The configured checks are green on the reviewed head, and current proof covers the schema file changed during rebase. No additional reruns or changes are required in review.
