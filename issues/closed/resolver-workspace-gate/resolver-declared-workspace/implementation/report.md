# Implementation report: resolver-declared-workspace

Slot A, implement pass, 2026-12-01. Serial-solo run (one unit in the plan's single wave, implement: subagents config — serial-solo rule applies, no workers, no sub-briefs). Amended by the 2026-12-01 check.fix pass recorded at the end.

- Base: `01b06a57e2e2637d84465fdfa3e1c21bffc66176` (unchanged through the pass; fetch showed no main movement, no rebase needed)
- Committed head after implement: `bb4c753f47019ccb96349ceb1d8b1320ddfdb088` (the head B reviewed)
- Committed head after check.fix: `4bb272f802b1af241412fdc155b6c933ce1b1bb0`
- Branch commits: `cc26dee2e6` (criterion tests, plan.synthesis), `bb4c753f47` (product + doc), `58539e0a0c` (F1 reproduction test, check.fix), `4bb272f802` (F1 repair, worker U1 cherry-pick)

## Changed files and reasons

- `.claude/hooks/infrastructure/handoff-resolver.ts` — the leaf's whole product change per plan D1-D5: deleted the unconditional `inputs.workspace` pre-merge write in `createDraftHandoff` and the pre-pass `cli_arg` provenance push (which keyed on the all-variant census map); added `receiverDeclaresWorkspace` (active required entries of the SKILL.md manifest and of every resolved route entry's manifest, evaluated against the post-resolution draft) and `applyWorkspaceBinding` at the post-`applyRemainingOverlayInputs` call site: agreement whenever a value is present, write plus `cli_arg` provenance plus missing/next-step reconciliation only when the key is absent and the receiver declares it. Imports: `loadSubroutineInputs` (subroutine-registry), `getSkillByName` (skill-registry), both existing exports composed per the design.
- `.claude/workflow/orchestrator/handoff-drafting.md` — the precedence-table workspace sentence now states the declared-input rule (plan U1).
- `.claude/hooks/tests/handoff-resolver.test.ts` — committed at plan.synthesis in `cc26dee2e6` with the `Test-Change:` trailer (four cases added in the `resolver-declared-workspace gate` describe; no existing expectation changed). Not touched in this pass.

No existing test, gate or check was removed or edited in this pass.

## Commands run and results

All commands in the leaf worktree. Every proof ran in seconds; nothing sized minutes or larger, no paid calls, no budget applies.

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name c1-go-live-schema -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'go-live draft with deploy_action'` | bb4c753f47 | exit 0, 1 pass (log `implementation/check-c1-go-live-schema-1796120103578-2754302.log`) — criterion 1 |
| `akrogon run-check --name c2-lens-direct -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'direct dev-lens-connector'` | bb4c753f47 | exit 0, 1 pass (log `implementation/check-c2-lens-direct-1796120107941-2755462.log`) — criterion 2 |
| `akrogon run-check --name c3-prep-write -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'dev-cf-workers-deploy prep draft'` | bb4c753f47 | exit 0, 1 pass (log `implementation/check-c3-prep-write-1796120108302-2755640.log`) — criterion 3 second half |
| `akrogon run-check --name c4-conflict -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'non-declaring receiver'` | bb4c753f47 | exit 0, 1 pass (log `implementation/check-c4-conflict-1796120108624-2755834.log`) — criterion 4 new coverage |
| `akrogon run-check --name resolver-file-green -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` | bb4c753f47 | exit 0, 147 pass / 0 fail (log `implementation/check-resolver-file-green-*.log`) — criterion 3 first half via unmodified T4, criterion 4 declaring-receiver cases via unmodified T5 and the overlay-conflict test |
| `akrogon run-check --name implement-typecheck -- bun run hooks:typecheck` | pre-commit working tree of bb4c753f47 | exit 0 (log `implementation/check-implement-typecheck-1796120134013-2758065.log`) |
| `akrogon verify` | bb4c753f47019ccb96349ceb1d8b1320ddfdb088 | `verify setup: 0`, `verify cheap: 0`, `verify leaf bb4c753f47...: green` (logs `implementation/check-setup-1796120151273-2761423.log`, `implementation/check-cheap-1796120175761-2761423.log`) |

No `merge_checks` run by this seat; the land run owns them.

## Done-criterion mapping

1. Go-live draft carries no `inputs.workspace` and passes `deploy-handoff.schema.json` through `validateForHalt` with no hand edit — T-C1 green (c1 log above); red on base recorded at planning.
2. Direct-mode `dev-lens-connector` draft carries no `inputs.workspace` — T-C2 green (c2 log).
3. `page-assembly-prep` keeps `inputs.workspace` and the forms-provision obligation resolves — unmodified T4 green inside the 147-pass file run; prep draft carries `inputs.workspace: website` — T-C3b green (c3 log).
4. Conflicting existing/overlay value refused for declaring and non-declaring receivers — unmodified T5 + overlay-conflict test green inside the file run (declaring), T-C4 green (non-declaring, both sources, both values named; agreeing overlay passes through). No-`--workspace` writes nothing and keeps existing values — unmodified T5 assertions green.

## Refresh record

- Opening refresh: fetch, `origin/main` unchanged at 01b06a57e2; base equals merge-base, nothing to rebase. End-of-implement refresh: same, no movement. Prior/new head therefore identical to the committed head above.

## Known limitations and unverified criteria

- None unverified. The conditional design surface (a skill or subroutine reading `inputs.workspace` without declaring it) was re-scanned at planning: none exists, so no frontmatter additions (plan D8).
- The `deployment-bringup`/`review_deploy` variants declare no `workspace` either, so they take the same no-write path as `go_live`; they are not separately tested because the brief's criteria name only `go_live` and `prep`, and the mechanism is the same active-variant evaluation.

## Grant reuse / paid sessions

None. No credential input is used by any proof; `akrogon status` showed no `Missing:` lines at plan time and no credential is needed by this leaf (signpost 7a: no live calls).

## check.fix pass, 2026-12-01 — F1 repair

Input: `review-B.md` `Handed to A` — exactly one item, F1 (an agreeing overlay masks a conflicting saved `inputs.workspace`; the base refused `WORKSPACE_BINDING_CONFLICT`, the reviewed head returned exit 0). No operator actions open.

- Plan revised first: one dated `## Implementation notes` line in `plan.md` (the pre-pass agreement covers pre-overlay merged inputs; the post-pass agreement covers overlay-originated values; neither weakens the gate).
- Reproduction test written by A before delegating (the implement-issue exception for a proven product bug): `non-declaring receiver refuses a conflicting saved workspace even when the retry overlay agrees`, shown red on the pre-repair head — `check f1-repro-red: 1 implementation/check-f1-repro-red-1796120815029-2974716.log` — committed in `58539e0a0c` with a `Test-Change:` trailer citing review-B F1's CLI reproduction (`implementation/check-review-b-workspace-conflict-retry-1796120364941-2791667.log`, the realistic source: a retry of a resolver-generated Lens draft with `--workspace website` and an agreeing overlay).
- Delegated per check.fix's worker-wave rule (implement: subagents): one worker (U1) in worktree `resolver-declared-workspace-u1` created at `58539e0a0c`, brief `implementation/brief-1.md`. Worker returned commit `3d514454ef` (cherry-picked as `4bb272f802`): exactly the 3-line agreement-guard restoration in `createDraftHandoff`, assignment line not restored, no test edits, no `Test-Change` trailer needed on its commit. Worker evidence: `check w1-repro: 0 implementation/check-w1-repro-1796121010242-3004280.log` (reproduction passes), `check w1-resolver-file: 0 implementation/check-w1-resolver-file-1796121015260-3007269.log` (148 pass / 0 fail). Worktree removed after the cherry-pick.
- A validated the worker return before cherry-picking: one commit, only `handoff-resolver.ts`, the guard matching the plan note.

### Post-repair proof (all on head `4bb272f802b1af241412fdc155b6c933ce1b1bb0`)

Refresh: fetch showed `origin/main` unchanged at 01b06a57e2; no rebase. Prior reviewed base/head: 01b06a57e2 / bb4c753f47; handed-off base/head: 01b06a57e2 / 4bb272f802.

| Command | Result |
|---|---|
| `akrogon run-check --name fix-resolver-file -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` | exit 0, 148 pass / 0 fail (log `implementation/check-fix-resolver-file-*.log`) — includes the reproduction, T4, T5, overlay-conflict, all gate tests |
| `akrogon run-check --name c1-go-live-schema -- ... -t 'go-live draft with deploy_action'` | exit 0 (`implementation/check-c1-go-live-schema-1796121071172-3013734.log`) — criterion 1 |
| `akrogon run-check --name c2-lens-direct -- ... -t 'direct dev-lens-connector'` | exit 0 (`implementation/check-c2-lens-direct-1796121071461-3013821.log`) — criterion 2 |
| `akrogon run-check --name c3-prep-write -- ... -t 'dev-cf-workers-deploy prep draft'` | exit 0 (`implementation/check-c3-prep-write-1796121071759-3013907.log`) — criterion 3 second half |
| `akrogon run-check --name c4-conflict -- ... -t 'non-declaring receiver'` | exit 0, 2 tests (`implementation/check-c4-conflict-1796121072048-3013993.log`) — criterion 4 including the F1 reproduction |
| `akrogon verify` | `verify setup: 0`, `verify cheap: 0`, `verify leaf 4bb272f802...: green` (`implementation/check-setup-1796121077571-3014330.log`, `implementation/check-cheap-1796121099730-3014330.log`) |

No `merge_checks` run by this seat. All commands ran in seconds. Known limitations: unchanged from the implement section — none unverified. The F1 repair adds no new limitation: overlay-originated conflicts were already covered and stay covered by the post-pass agreement in `applyWorkspaceBinding`.

## check.fix pass 2, 2026-12-01 — red merge ending, no leaf repair needed

Input: red merge exit recorded in `review-B.md` (`## 2026-12-01 — check.repair after red merge`).

- Recorded reproducing command (narrowest failing, from review-B.md): `bun test --timeout=30000 --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts -t '^session-ended close refuses when a new file lands under a declared directory mid-window$'`. Recorded failing output: exit 1, the test refused `STOP_EXCLUDED_WORKER_UNRESOLVED` (missing worker lifecycle ledger) before the expected `STOP_EXCLUDED_STILL_WRITING` check (receipt `implementation/check-review-b-land-stop-window-1796121782110-3495510.log`; land's full-verify logs `implementation/check-verify-1796121722034-3035492.log`, `implementation/check-verify-1796121727636-3035492.log`).
- Rejected run: `188588c5-e380-4515-86ff-b9d8ad851ce1`, merge attempt `4a886f9b-37eb-44e0-9435-69f3d866aea8`; rejected run's base `01b06a57e2e2637d84465fdfa3e1c21bffc66176`, rejected head `4bb272f802b1af241412fdc155b6c933ce1b1bb0`.
- Opening refresh: `origin/main` had moved to `18b8df3f7c` (`test(stop-excluded-worker): synchronize the mid-window write`, the upstream repair of the main-caused red B diagnosed). Rebased the leaf onto it with no conflicts; resolved rebased head `3221bf37affe669b2af758315a76a9d81c9b6dfc` (base now `18b8df3f7c`).
- Rerun of the reproducing command on the rebased head: `akrogon run-check --name fix-stop-window-repro -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts -t '^session-ended close refuses when a new file lands under a declared directory mid-window$'` — exit 0, 1 pass (`implementation/check-fix-stop-window-repro-1796125415102-1210736.log`). Green, so no leaf repair was needed and nothing was committed for it (a failure with no cause in the leaf's diff gets no commit).
- Post-repair proof on the rebased head `3221bf37af`: resolver file 148 pass / 0 fail (`implementation/check-fix2-resolver-file-*.log`); criterion proofs c1/c2/c3/c4 rerun in their exact planned form, all exit 0 (`implementation/check-c1-go-live-schema-1796125443888-1217359.log`, `check-c2-lens-direct-1796125444240-1217474.log`, `check-c3-prep-write-1796125444575-1217593.log`, `check-c4-conflict-1796125444927-1217687.log`); `akrogon verify` green — `verify setup` and `verify cheap` exit 0, `verify leaf 3221bf37affe669b2af758315a76a9d81c9b6dfc: green` (`implementation/check-cheap-1796125475230-1217983.log`).
- One formulation note: the first c1-c4 rerun attempt wrapped the planned commands in `sh -c`; those exits were also 0, but the receipts above are the exact planned invocations, rerun directly afterward.
- No `merge_checks` run by this seat; the land run owns them.
