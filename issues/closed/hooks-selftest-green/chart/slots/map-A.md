# Territory map (A)

## Facts inspected
- Root cause of both named failures: commit 485c6835e (2026-09-08) changed `info-gathering` in `.claude/workspaces/website/blueprints/local-business-website.md` from `actor: user` to `actor: system`. Tests in `test-phase-actor.ts` (lines 217, 303) read the real blueprint and still expect `user`. Learnings for that commit (L16-L19) do not mention the flip.
- Same cause breaks two more cases in `test-user-phase-gate.ts` ("detects user phase and would block Agent/Skill", "blocks /.spec/shared/business/ write during user phase"). The chain stops there. Status of the ~40 files after it is being measured.
- Motive for the flip: `issues/open/user-phase-agent-transcription.md` reports that `user-phase-write` (validate-orchestrator-work.ts) and `user-phase-gate` (rules/user-phase-gate.ts) blocked the orchestrator from transcribing operator-supplied notes into `/.spec/shared/business/` during info-gathering. Flipping the actor removes both gates for that phase, for every consumer project using the blueprint.
- 8 other blueprints still declare `actor: user` phases. The gate code is unchanged, so the semantics still exist; only local-business-website opted out.

## Material forks
F1. Where does the truth live: blueprint or tests?
  - Keep `actor: system` (deliberate operator change) and move test expectations: phase-actor test asserts `system` for the real blueprint, and the "user actor" cases move to the synthetic fixture blueprint already in the test file. Cheapest, but it ratifies an undocumented policy change and makes the tests no longer prove the real blueprint gates business data.
  - Revert to `actor: user` and fix the transcription problem the way the report recommends (operator-delegable writes). Bigger, touches gate semantics, and the report's mechanism is not specified.
  - Revert to `actor: user` now to get green, and file the transcription problem as its own issue. Restores the previous behaviour that blocked the operator on 2026-09-08.
F2. Should tests read the real blueprint at all? The synthetic fixture exists for exactly this. Pointing hook unit tests at a product blueprint couples the suite to content edits. Independent of F1.
F3. Is "green hooks:selftest" reachable in one leaf? Unknown until the tail of the chain is measured. If more files fail, the leaf either widens or the blocking move waits.
F4. Which legacy reports count as "about hooks"? Candidate set of 12 in intake. Two are self-marked Fixed (async-agent-declared-output-window, pending-log-path-mismatch) and should be imported as intake with that status, not re-opened as work.
F5. Charting the 12 imported reports: one chart per destination. Import now, but decisions for them are not sharp yet; most are Not Yet Specified until read in full. Draining them all in this pass is disproportionate to the operator note.

## Practitioner questions
- Did the operator intend info-gathering to stop being a user phase, or was it a session workaround?
- Does the test runner's `activateWorkspace(WEBSITE_WORKSPACE)` fixture copy the real blueprint or read from `.claude/workspaces/`? (It reads the real file.)
- When is `hooks:selftest` moved from advisory to checks: in the same leaf, or by the operator after merge? Config edits are `akrogon`-owned, not leaf-owned.

## Pitfalls
- Editing only test-phase-actor.ts leaves test-user-phase-gate.ts red; the chain still fails.
- Making the real-blueprint assertion `system` without also changing the fixture-based cases silently deletes coverage of the user-actor path.
- Reverting the blueprint re-introduces the block that stalled a live project; needs the transcription report resolved or accepted.
- Moving hooks:selftest to blocking adds ~25s+ to every leaf check run; acceptable but note it.

## Addendum: full chain measured (A)
Running every file in the hooks:selftest chain individually gives 6 failures across 4 files, not 2:
- test-phase-actor.ts (2) and test-user-phase-gate.ts (2): actor flip in 485c6835e.
- test-parallel-execution-mandate.ts (1): the same commit added `subroutines: [batch/batch-writer]` to `content-writing-execution` in local-business-website. The test dispatches each authored phase with empty handoff inputs and expects `allowed: true`; validate-parallel-execution now blocks with `batch-inputs-missing` (requires batch_id, manifest_path, batch_assignments_path). Learnings L18 says write-content requires that subroutine, so the blueprint change and the test contract conflict.
- test-input-manifest-vocabulary.ts (1): commit 9df4cffb8 (2026-09-09) changed the path class of `dev-build-astro/subroutines/phases/font-setup.md` input `project_path`; the test's reviewed semantic-sweep snapshot list was not updated. Pure snapshot refresh.
All other files pass. So F3 resolves: green is reachable in one leaf if all four files are in scope.

Extra fork F6: for content-writing-execution, either the test's "empty inputs dispatch must be allowed" contract changes (batch subroutine phases are exempt or given fixture inputs), or the blueprint drops the subroutine declaration and the handoff-subroutines check is satisfied another way. The L18 note says the handoff failed without it, so dropping it re-breaks live dispatch.
