# How should content-writing-execution satisfy both the batch subroutine requirement and the authored-dispatch test?

## Question
Commit 485c6835e added `subroutines: [batch/batch-writer]` to `content-writing-execution` in local-business-website.md because live dispatch of write-content failed `handoff-subroutines-without-phase-controller` without it (learnings L18). test-parallel-execution-mandate.ts ("five shipped blueprints preserve their authored no-evidence unit-skill phase shapes") dispatches every authored unit-skill phase with empty handoff inputs and expects `allowed: true`; validate-parallel-execution now blocks with `batch-inputs-missing` (requires batch_id, manifest_path, batch_assignments_path). Which contract changes?

### Carries
- Related: decisions/info-gathering-actor.md (same commit).

## Findings
- (A) Reproduced the block directly with the same inputs the test uses.
- (B, P4) A wholesale revert of the 485c6835e blueprint hunk would drop this declaration along with the actor line.
- (A) The test's premise is that a blueprint phase must be dispatchable with no handoff inputs. A batch subroutine by definition needs batch inputs, so that premise cannot hold for batch phases.
- (A, round 2) Two rules contradict for any batch dispatch in blueprint mode. validate-handoff-schema.ts:245-249 (April, 2b56b6cbe) requires handoff.subroutines to match the blueprint phase declaration exactly. The August mandate rework (d3271518e, test line 593 "authored no-evidence unit-skill phase shapes") requires blueprint phases to declare no batch/units evidence so the batch lane is chosen per dispatch. Declaring batch/batch-writer satisfies the first and breaks the second; omitting it does the reverse. validate-parallel-execution.ts:407-410 treats a declared batch/* entry as unit evidence, which is why the empty-input dispatch is then blocked at :449-455.
- (B, round 2) The Skill-lane rebuild removes both halves: rebuild-on-skill-lane.md A5 deletes batch/* subroutines, A8 splits parallelizable phases into prep/execution/finalize with batch inputs carried as prep outputs, D11 drops handoff.subroutines and so retires both mirror rules, F19 says batch phases declare no route, F20 records the same defect live on the mockups phase. forked-skill-worker-with-injected-libraries.md:78-79 shows the Skill-lane prototype had to drop the phase subroutine list, the opposite of 485c6835e.
- (both) Batch inputs (batch_id, manifest_path, batch_assignments_path) are prep outputs, so no authored phase can ever carry them at declaration time. The test premise is false by construction for batch routes.
- (B) Options: O1 exempt batch-route phases from the authored-dispatch test (test-only, nothing for the rebuild to unwind); O2 fixture batch inputs in the test (entrenches a shape that cannot occur live); O3 revert the declaration (re-breaks L18, broken middle state); O4 wait for the rebuild (seed only, selftest stays red).
- (A, second read of rebuild-on-skill-lane.md) Extra confirmations: F16 item 2 and A29/A33 name handoff-subroutines-without-phase-controller as a rule to narrow; F20/A45 records the mockups route as undispatchable for the same reason (batch inputs are prep outputs, rejected by required-path-exists); A58 drops the batch route from local-business blueprints for design-create-components; F19's later model keeps routes on the blueprint phase for catalog skills but says batch skills have no catalog and declare no route. The parallel-execution mandate and batch-inputs-missing are not mentioned anywhere in the rebuild reports; the connection is inferred. The rebuild is a seed with no leaf.

## Resolution
Operator 2026-09-12: "2a". Keep `subroutines: [batch/batch-writer]` on content-writing-execution; exempt batch-route phases from the authored-dispatch check in test-parallel-execution-mandate.ts. Reason: test-only change, live dispatch keeps working, and the Skill-lane rebuild deletes the declaration and the exemption together. Foreclosed: fixturing batch inputs in the test (asserts an impossible live shape); removing the declaration (re-breaks L18 while the April exact-match rule exists). Carry to the rebuild chart: delete both the blueprint declaration and this exemption when batch/* subroutines go.

### Operator direction, round 2 (verbatim)
"2 - look at all the issues that are in there about swapping from Agent to Skill system with subcommands that load dynamically the subroutines. See if it has anything to do with that."
