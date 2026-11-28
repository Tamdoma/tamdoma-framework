# Plan: per-batch-scratch

The brief agrees with the corrected design: completion owns cleanup, not `batch-lane.ts sync`. No `Open for the plan:` questions or credential requirements remain.

## Acceptance criteria

- C1. Create, rewrite and repair handoffs declare `.temp/batch-scratch/<handoff id>/` in `outputs.scratch_dir`. The handoff validator accepts this path and refuses paths outside the lane. Completion deletes nothing for a refused path.
- C2. Skill admission creates the folder before the worker starts. The Write and Bash hooks allow a fork to write inside it.
- C3. Shared batch context tells the worker to use that folder for every temporary file and not to delete anything outside it.
- C4. Terminal completion removes the completing handoff's scratch folder and preserves sibling batches' folders.

## Read first

- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`.
- `.claude/skills/_shared/scripts/batch-lane.ts` (`emitHandoffs`) and `batch-size-fit.ts` (`batchHandoffJson`).
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateOutputPaths`), `.claude/hooks/infrastructure/path-security.ts`, and `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`).
- `.claude/hooks/pretool/pretool-skill.ts` (admission mkdir loop), `pretool-bash-lease.ts`, `.claude/hooks/index.ts`, and the fork-scratch and orchestrator-work validators.
- `.claude/skills/_shared/scripts/context-build.ts` (`buildContext`, `buildSlotRender`).
- `.claude/hooks/posttool/skill-completion.ts` (`completeDispatchResult`, `finalizeDispatchRecord`) and `.claude/hooks/infrastructure/deliverable-verification.ts` (`runDeliverableVerification`).
- Existing fixture patterns in `.claude/hooks/tests/{batch-lane-fixtures,batch-lane-rewrite,batch-library-map,fork-scratch,pretool-skill,completion-result-notice}.test.ts`; reuse `createScratchRepo`, `createTempProjectRoot` and `resetHookState`. `learnings/LESSONS.md` informs isolated Bun runs, temp roots and the rule that a deliberate break must fail at the assertion it is meant to exercise.

## Decisions

- D1. Emit the folder from `batchHandoffJson` beside `log_path` and `deliverable_dir`. `batch-lane.ts` uses that constructor for create, rewrite and repair. Do not change manually written handoffs that omit the optional field.
- D2. Add `scratch_dir?: string` to `HandoffOutputs` and the validator's `HandoffObject.outputs` in `types/contracts.ts`. Run existing path-security and output-policy checks on the supplied value, then require a strict descendant of `.temp/batch-scratch/`. Check the normalized location, not only the raw prefix: `.temp/batch-scratch/./` names the root and is invalid. Only omission is optional. Put the shared lexical lane check beside the existing output path policy so validation and cleanup cannot disagree about path segments.
- D3. Create the admitted `scratch_dir` in the existing declared-directory mkdir loop. Do not grant a new Write window or change Write/Bash policies. `.temp/` is outside the session scratchpad and the `.spec/` skill-output lanes. The Bash lease hook does not block ordinary fork writes.
- D4. Render one shared instruction when a batch handoff declares `scratch_dir`. Name the supplied path and state both rules in C3. No per-skill prompt edits and no rule to enforce the wording of worker output.
- D5. Clean up in `completeDispatchResult` on terminal completion, including the no-log return. Do not run cleanup before the dispatch claim or before the relevant attempt evaluation. Apply D2's lexical rule at completion because completion parses its own handoff. Resolve the repository root and the existing target. Refuse cleanup if the canonical scratch root is redirected or if the canonical target is not strictly below `<canonical repo>/.temp/batch-scratch`. Comparing the target only to a *resolved scratch root* is insufficient because that root can point to a different tree. Missing scratch is already clean. An unexpected filesystem failure must be reported with the target and error. Do not recurse on a parent or follow a redirected path.
- D5a. Exclude `outputs.scratch_dir` from `runDeliverableVerification`'s path obligations. It is temporary storage, not a deliverable. Keep the log and deliverable obligations unchanged.
- D6. Commit the criterion tests before product code. Keep the satellite settled-run fixture check byte-exact. If a replay shows that the expected handoff bytes now lack the emitted `scratch_dir`, update only the two generated round-1 handoff snapshots and cite that replay in each exact-path `Test-Change:` trailer. Do not change the fixture runner or the unrelated seeded attempt.
- D7. Update `.claude/workflow/orchestrator/handoff-schema.md`'s Outputs table with the optional field, and `.claude/docs/validation.md` to distinguish scratch from verified outputs. No agent skill docs change because the shared render carries the instruction.

## Units and waves

| Wave | Unit | Owned paths | Prerequisite and test resources |
|---|---|---|---|
| 1 | U1, C1 emission and validation | `.claude/skills/_shared/scripts/batch-size-fit.ts`, `.claude/hooks/types/{index,contracts}.ts`, `.claude/hooks/{validation/validate-handoff-schema,infrastructure/path-security}.ts`, `.claude/workflow/orchestrator/handoff-schema.md` | None. Uses its own `createScratchRepo` root. The two satellite fixture snapshots under `.claude/skills/write-satellite-content/test/fixtures/content-run-baseline/` are A-owned under D6, not worker edits. |
| 1 | U3, C3 guidance | `.claude/skills/_shared/scripts/context-build.ts` | None. Renders its own temporary handoff. |
| 2 | U2, C2 admission | `.claude/hooks/pretool/pretool-skill.ts` | U1's typed and validated field. Uses its own temp repository and real hook processes. |
| 2 | U4, C1 refusal and C4 cleanup | `.claude/hooks/{posttool/skill-completion,infrastructure/deliverable-verification}.ts`, `.claude/docs/validation.md` | U1's shared path rule. Uses its own `createTempProjectRoot`. |

No shared test resource inside either wave. No new runtime dependencies or proof machinery. The tests use the existing Bun runner, the handoff validator CLI and the real hook/render entry points.

## Proofs and condition tracing

Run each listed command through `akrogon run-check --name <label> -- <command>`. All four are seconds-long deterministic proofs. Keep configured `checks` separate. No live session, model-compliance claim or paid run is needed.

| Criterion and command | Observation and failure caught | Rerun when |
|---|---|---|
| C1 · `bun test --isolate ./.claude/hooks/tests/batch-scratch.test.ts` | Real `batch-lane.ts` emits create, rewrite and repair handoffs. Read each emitted id and compare its path, then run `validate-handoff.ts` on the handoff. The same CLI must exit with a `scratch_dir` refusal for an empty path, the scratch root, its dot alias, `.temp/other/x/`, `src/` and `/`. D1 can lose or misname the field on any producer. D2 can refuse a good child or accept an invalid one. The completion proof below observes the no-delete half of C1. | Constructor, emitting calls, validator, paths or fixtures change. |
| C2 · `bun test --isolate ./.claude/hooks/tests/batch-scratch-admission.test.ts` | The directory is absent before real `pretool-skill.ts` admission and exists as a directory after it. The real Write hook and Bash lease hook each admit a fork payload targeting that path. After Bash admission, run the same command and read the written bytes. D3 can omit creation. The two write outcomes already pass on base because their policies do not consume the new output field. | Admission, write hooks, path helpers or hook fixtures change. |
| C3 · `bun test --isolate ./.claude/hooks/tests/batch-scratch-context.test.ts` | `buildSlotRender` renders a batch handoff. Seeing the path in the raw JSON is not enough: assert separate observations for the only-place rule with the supplied path and for the deletion boundary. D4 can omit either instruction. | Shared context render, handoff fixture or slots change. |
| C4 and C1 no-delete · `bun test --isolate ./.claude/hooks/tests/batch-scratch-completion.test.ts` | Seed a dispatch and put real files in its and its sibling's folders. After `completeDispatch`, the own directory disappears, the sibling file survives and normal completion passes. Verify own removal on a terminal no-log return too. Separate completion attempts carry `src/`, the scratch root, and a path whose scratch root resolves into `src/`. Check the sentinel's survival independently of the verdict. An omitted field leaves scratch untouched. D5 can omit cleanup, remove a parent or accept an escaped target. | Completion, verifier, path helpers or fixtures change. |

## Red evidence

Log paths below are relative to the leaf's `implementation/`. All exits were 1 for the named behavior. Temporary product edits were discarded before committing the tests.

- C1 · `check-pbs-plan-c1-emission-locked-1795641128193-952554.log`: `scratch_dir` was missing from all three emission forms. The six invalid paths returned `VALID`. The valid child passed on base because base ignored the field. `check-pbs-plan-break-valid-child-1795641038836-916472.log`: forcing the new rule to reject the valid child made that acceptance assertion fail at the validator boundary.
- C2 · `check-pbs-plan-c2-admission-final-1795641037876-915707.log`: admission exited 0 but the folder did not exist. The fork Write and Bash cases passed, including the Bash file read.
- C3 · `check-pbs-plan-c3-context-1795640985148-895029.log`: the raw JSON named the path but neither instruction was present. In `check-pbs-plan-break-delete-guidance-1795641038587-916339.log`, only the deletion rule was removed and that observation failed while the only-place rule remained true.
- C4 · `check-pbs-plan-c4-completion-1795640985404-895174.log`: normal and terminal no-log completions left their own folders present. In `check-pbs-plan-break-cleanup-scope-1795641038407-916154.log`, removing the path guard and broadening own cleanup to the parent failed directly on sibling, `src/`, root and resolved-outside sentinel survival. `check-pbs-plan-break-resolved-root-1795641038137-915968.log` isolates the resolved-root issue: the earlier candidate passed five completion cases and failed only the redirected-root sentinel.

## Open limits

- The rendered instruction does not enforce Bash deletion restrictions. Bash guards and non-batch forks are outside this leaf.
- Deterministic proofs verify the rendered rule, not whether a worker follows it.

## Planning handoff

An earlier pass implemented ahead of phase. That work is preserved at `per-batch-scratch-early-implementation` (`4b24547e05`) and is not on the leaf branch. The implement seat can reuse reviewed pieces, but must fix the redirected-root failure above and re-run the current proofs and configured checks. Earlier green runs on that candidate do not cover the final criterion suite.

## Implementation notes — 2026-11-25 check.fix

- D3 / A F2: Check scratch ancestors at admission before creating the directory. Refuse redirects and non-directories. Do not grant new Write or Bash authority.
- D5 / A F1, A F3, B F1: Persist the canonical scratch path with the existing admission-fixed work identity. A fresh terminal close uses only that recorded path, including when effort defers progression. No deletion authority comes from a reread handoff, a missing dispatch record, or replay of an already finalized attempt. Keep canonical containment and deferred progression checks. Existing in-process completion fixtures must seed the new admission fact to keep observing the same cleanup behavior.
- D1 / B F2: Scope the rendered-review producer's ID prefix to the network. Keep the per-ID path format and read existing rounds under both the previous and the scoped filename forms so a persisted request still resumes at the next free round.
- Repair wave: three disjoint worker units, admission filesystem check (A F2), admission identity and terminal cleanup (A F1 and the merged A F3/B F1), and rendered-review producer (B F2). Keep the four red-first diagnostic cases and existing suite expectations under slot A ownership.
