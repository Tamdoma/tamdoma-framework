# Slot B review

Base `43ce708ff362d9063d6fb79e9d78c70df095467e`. Reviewed head `058121ea446cedc3c14323c5e71c34aeb6d8b891`. Verdict `fix`.

## Fixes

- **F1 — Finalize's HALT can drop the finding lines needed for repair.** [#750](https://github.com/Tamdoma/tamdoma-framework/issues/750) records a Buffalo finalize run with multiple composition findings. The current checker emits one physical line per finding. Step 4 in `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:63` says to return the finding lines verbatim in a single HALT and provides no way to recover any lines that follow it. `.claude/hooks/infrastructure/halt-signal.ts:11` returns only the physical line starting with `HALT:`. The completion notice and dispatch failure evidence both use that line (`.claude/hooks/posttool/skill-completion.ts:381`, `:415`). The local probe took three real checker outputs from the existing producer-routing fixture, inserted them verbatim into the prescribed HALT, and passed it through the live matcher and notice formatter. Only the `props-misfit` line survived. The `binding-invalid` and `binding-missing` lines were missing from the notice the orchestrator uses to re-dispatch the producer. Criterion 1 and D2 require the producing operation and finding lines to reach repair. Make their delivery explicit through the existing single-line HALT and dispatch log contract.
- **F2 — The proof test gates rewording of an instruction.** The added assertion at `.claude/hooks/tests/repair-rule-text.test.ts:212` requires `rerun this coverage operation`. An author can replace that phrase with an equivalent instruction to repeat coverage before saving and make the planned proof fail, while the present test passes with the missing finding lines in F1. The phrase and the placeholder `producer <producer>` have no literal runtime consumer. Criterion 1 assigns the instruction reading to review, and the review rules permit automated pins for text with a literal contract. Remove the wording assertions and correct the proof mapping. The `HALT:` marker does have a runtime consumer, and `BLOCKING_ERROR` is an existing protocol code.

## Contract read

Step 4 routes data findings to data repair, distinguishes the component-build operation from the halted finalize operation under the same skill name, reuses `BLOCKING_ERROR`, and calls for the unfinished coverage operation to rerun before `approved-page-data.js save`. These directions agree with the HALT Protocol and the orchestrator runbook's repair and re-dispatch sequence, subject to F1. The local-business blueprint declares distinct component-build and data-extraction-finalize routes, and phase-sequence validation admits a dispatch to the earlier phase. The checklist, orchestrator links, and downstream approved-data reference resolve. No other documented behavior changes. No checker-command, repair-owner or fidelity-gate change is in the diff. No matching coverage instruction recording was found under the hook fixtures.

## Test-Change trailers

- `7c3b73d3c50cf19391e30eb551fa006feef238cc` — `Test-Change: .claude/hooks/tests/repair-rule-text.test.ts added criterion 11 pinning Step 4 routing literals; no existing expectation changed, citing plan.md decisions D2 D3 D5`. The path matches `src/test-files.ts` and the trailer accurately cites the added case and its plan. The plan cites the prose assertions and F2 applies to their substance.

## Verification

- The planned `bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts` ran. `implementation/check-coverage-producer-routing-red-1795232500213-2650015.log` shows 18 pass and the added case red before the coverage change. `implementation/check-coverage-producer-routing-1795232531385-2664714.log` shows 19 pass on the reviewed head, with the test and inputs current. Runner configuration is unchanged.
- The configured `cheap` check exited 0 in `implementation/check-cheap-1795232567673-2666679.log`. Verify receipt `33492dd6-adaa-48c5-af7b-54dac8c2e5bd` records the reviewed SHA and tree `31f19491fe45af1d0a1ecc502855dfa5ee2b8f11`.
- `check review-b-halt-finding-lines: 1` in `implementation/check-review-b-halt-finding-lines-1795232730743-2748606.log` confirms F1 with checker stdout, the actual HALT matcher, and the completion notice formatter. This is a local consumer probe. It does not record a model dispatch.
- Readiness has no grants. The kept check runs and timing entries show local setup, tests, verification, and the local probe. No live or paid activity.

## 2026-11-21 check.repair

**F1 repaired in `63c45f509f39a2f7cf03c1ee94cc568ec29308f2`.** Step 4 previously put the checker rows in the HALT detail. It now writes every non-data finding verbatim to the failed dispatch's existing log and returns a single-line `HALT: BLOCKING_ERROR` with the producer and log path. It puts that signal in the log body too, so a completion notice that reports a failed log still leads to the producer and the rows. The producer repair handoff reads its rows from that log. The coverage rerun still precedes the approved save.

- `check repair-b-halt-previous: 1` — `implementation/check-repair-b-halt-previous-1795232950995-2796547.log`. Driving the real completion reader with the old multiline return and checker fixture stdout recovered one of three composition findings for a partial log and zero for a failed log.
- `check repair-b-halt-linked: 0` — `implementation/check-repair-b-halt-linked-1795232960485-2798157.log`. The same checker and completion reader recovered all three findings verbatim from the log path in each blocked result. The probe exercised transport using handbacks following the two instruction versions. Applying the instructions in a model run remains outside this proof.
- `check repair-b-coverage-producer-routing: 0` — `implementation/check-repair-b-coverage-producer-routing-1795232964239-2798641.log`. A's planned `bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts` passed all 19 cases on the repaired head.

## Handed to A

- **F2** needs a test expectation correction and updated proof mapping. Remove the prose pins identified in F2 from criterion 11, preserve checks only for actual literal contracts, and rerun the planned proof on the updated head.

## 2026-11-21 re-check after check.fix

Base `43ce708ff362d9063d6fb79e9d78c70df095467e`. Reviewed head `58a958583d3d4baf4b6a2a6be9e2421d76080cee`. Reviewed the repair diff since `058121ea446cedc3c14323c5e71c34aeb6d8b891` on the same base. Verdict `ready`.

- **F1 closed.** Step 4 writes each non-data finding verbatim to the existing dispatch log and returns a single-line HALT with the producer and log path. The runbook already opens that log and re-dispatches the producer with the finding. Coverage reruns before the approved-data save. The kept completion probe recovered all three checker findings for both partial and failed logs. Slot A's test-only commit leaves the probe's inputs intact. The model's execution of those directions remains outside the local proof.
- **F2 closed.** The repair removes the producer-placeholder and rerun-phrase assertions. The remaining case checks the emitted data producer label and the existing HALT marker and code. The updated criterion proof assigns the routing, finding delivery and rerun order to the review reading. The earlier D2/D3 condition note still refers to the old placeholder pin. The updated proof mapping and test both remove it.
- **Trailer.** `58a958583d` carries `Test-Change: .claude/hooks/tests/repair-rule-text.test.ts removed non-literal wording pins 'producer <producer>' and 'rerun this coverage operation' per review-B F2; kept literal contracts dev-extract-batch and HALT: BLOCKING_ERROR`. The path matches `src/test-files.ts`, the cited finding applies to both deletions, and the runner command and test set are intact.
- **Proof.** `check recheck-b-coverage-producer-routing: 0` in `implementation/check-recheck-b-coverage-producer-routing-1795233082199-2862881.log` records 19 pass, zero fail for the planned command on the committed head. The original red failed on the retained producer-label assertion. Configured `cheap` exited 0 in `implementation/check-cheap-1795233032378-2807859.log`, receipt `2c672a04-554e-4b62-9109-05f04169c201` for tree `d96ecdad8909abe053dcc469dd81d321468b96fe`. The readiness file and check logs show only local checks.

The repair introduces no blocking defect or new unresolved review item. No other documented behavior changed.

## 2026-11-21 merge attempt ab30d0de-d60c-4a2f-af40-679034776240

Rebase target `485fb20875ad76bb35002d299238322c1b251d73`, tested top `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`. The range-diff matches all four reviewed commits. The rebased leaf changes only the coverage instructions and their literal-contract test.

The land run `b34627a2-672e-4b87-97c2-9ec1af04ca8c` ran `bun run framework:verify` via `akrogon verify --attempt ab30d0de-d60c-4a2f-af40-679034776240`. The configured check exited 1. In `implementation/check-verify-1795238603666-1067131.log`, the runner reports one red test in `test:form-delivery`: `c2: a dist with no _headers runs with no policy and the report says so`. At `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:261` the fixture CLI returned 1 where the test expects 0. That test spawns the form-delivery checker on a temporary HTML fixture, with no input from finalize coverage. The leaf's criterion 11 test passed in `hooks:selftest`. Retrying the configured merge check on the unchanged top under run `d26a1e27-a1a0-46e5-a573-8b313867d9d4`.

The unchanged-top retry, `d26a1e27-a1a0-46e5-a573-8b313867d9d4`, passed. `verify verify: 0` in `implementation/check-verify-1795239441520-1468325.log` records the configured full check. All 20 form-delivery tests passed, including the previously red case, and the coverage test passed again. The original failure is inconsistent. Proceeding with the merge gate using the green receipt for the rebased top.
