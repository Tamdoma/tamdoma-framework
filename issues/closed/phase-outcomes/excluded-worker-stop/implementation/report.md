# Implementation report: excluded-worker-stop (A)

Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`. Head: `c2066852e`.
Five unit commits on lane `excluded-worker-stop`, in plan wave order.
Delegated mode was unavailable (spawned workers sa-1/sa-2/sa-3 ran with
zero tool calls and returned without reading their briefs), so A
implemented all units inline; see the dated note in plan.md. No worker
worktrees or commits exist.

## Changed files and reasons

U1 (`c2b0921c3`, criterion 1):
- `.claude/workflow/scripts/select-mockup.ts`: `admitSelected` records
  `retired_designs` in the same locked write; plan-file lookup factored
  into `findPlanFile`/`parsePlanVariantPaths`.
- `.claude/skills/_shared/scripts/active-set.ts`: `readRetiredSet`
  exclusion reader.
- `.claude/hooks/pretool/pretool-skill.ts`: `runAdmission` refuses
  retired dispatches after the resume check, before window opening.
- `.claude/hooks/validation/validate-orchestrator-work.ts`:
  `validateRetiredDispatch` (matches batch work-item paths only;
  `deliverable_dir` names the shared mockups dir, so it cannot identify
  one design — D2 refined accordingly).
- `.claude/hooks/validation/validate-selection-fields.ts`:
  `retired_designs` joins the guarded keys (same ownership as S5; a
  worker must not un-retire itself). One-line addition outside the
  plan's file list, flagged for review; no locked decision changed.
- `.claude/hooks/tests/retirement-dispatch.test.ts` (new), checksums.

U2 (`987fe6752`, criteria 2-3):
- `.claude/workflow/scripts/stop-excluded-worker.ts` (new): resolve by
  task id, TaskStop instruction (exit 3), stillness confirm, record.
- `hook-state-core.ts`: `ConfirmedTermination`, `termination_records`.
- `hook-state-tracking.ts`: `handoffWritePaths`, `dispatchWritesRetired`,
  `recordTermination`, `terminationBlocking`, `terminationBlockForPath`.
- `hook-state.ts`: facade exports.
- `advance-phase.ts`: close refused while unconfirmed; `pendingRefusals`
  exported for tests.
- `validate-orchestrator-work.ts`: forked-write guard (refactored onto
  the shared `handoffWritePaths`).
- `.claude/hooks/tests/stop-excluded-worker.test.ts` (new), checksums.

U3 (`c3e146a9f`, criteria 5-7):
- Core/tracking/gates: `SignalOrigin`, `RetiredSignal`,
  `retired_signals`, `signalOriginRetired`, `buildSignalOrigin`,
  `handoffUnitIds`, `SignalWriteOptions` with the in-mutation
  `isRetired` callback on all four writers.
- `skill-completion.ts`: origin threaded from the completing dispatch
  (scoped context only for the verification cluster).
- `pretool-skill.ts`, `effort-evidence-reconcile.ts`: mismatch writes
  carry origin; reconcile main guarded by `import.meta.main` and
  `writeFailure` exported for tests.
- `select-mockup.ts`: selection migrates pre-existing excluded-only
  signals; `advance-phase.ts`: close-time backstop.
- `active-set.ts`: `readRetiredPathSet` (U1/U2 call sites refactored
  onto it); `.claude/workflow/orchestrator/halt.md`: retirement sentence.
- `.claude/hooks/tests/retirement-signals.test.ts` (new), checksums.

U4 (`d2fe34e1f`, criterion 4):
- `.claude/skills/_shared/scripts/retirement-retry.ts` (new):
  `splitStoppedBatch` keeps live-`complete` selected units, builds the
  retry-alone items through `createBatchItems`, drops excluded units,
  and refuses until the U2 termination record confirms the stop.
- `.claude/skills/_shared/scripts/retirement-retry.test.ts` (new).

U5 (`c2066852e`, criterion 8):
- `.claude/hooks/tests/unit-outcome-spine.test.ts`: stage-7 block added,
  stage-7 todo deleted (5/6/8 todos stay, stages 1-4 untouched).
- `.claude/hooks/tests/fixtures/outcome-spine/stage-7/` (new): the
  criterion-2 recording placed verbatim (cmp-verified per file).
- Carries `Test-Change:` trailer for the spine test edit.

## Commands and results

- `bun test --isolate ./.claude/hooks/tests/retirement-dispatch.test.ts`:
  4 pass. Proves criterion 1. Deliberate break (disable refusal) red.
- `bun test --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts`:
  7 pass. Proves criteria 2 (logic) and 3. Break red.
- Live proof `proofwork/proof-c2-driver.sh` (saved as
  `implementation/proof-criterion-2/capture.sh`, artifacts in
  `implementation/proof-criterion-2/`): real dispatch (exit 0), 3 ticks
  with a Bash call in flight, real select-mockup mid-run, stop CLI
  exit 3 with TaskStop instruction, kill, real taskstop-hook completion
  (`completed_at` set, killed-run evidence), stop CLI exit 0 with
  confirmed record, 12 s watch with 0 new writes (sha unchanged).
  Proves criterion 2. Wall time ~1 min.
- `bun test --isolate ./.claude/hooks/tests/retirement-signals.test.ts`:
  7 pass, incl. 6-iteration concurrent select+setter race landing exactly
  once. Proves criteria 5-7. Break red.
- `bun test ./.claude/skills/_shared/scripts/retirement-retry.test.ts`:
  3 pass against real `evaluateAttempt` dispositions. Proves criterion 4.
  Break red.
- `bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts`:
  18 pass, 3 todo. Proves criterion 8.
- `bun run hooks:selftest`: 2556 pass, 5 todo, 0 fail, 181 files.
  Wall time 108 s.
- `bun run hooks:parity`: 23 pass. `bun run contracts:verify`: ok (two
  pre-existing warnings in untouched `test-audit-backlink-portfolio`
  fixtures). `bun run hooks:typecheck`: clean. `bun run
  skills:typecheck`: clean. Resolved `test_changed` with
  `AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911`: pass.
- Consumers re-run green after each unit: pretool-skill (35),
  selection-fields, selection-import, phase-advance-replays (51),
  effort-evidence-reconcile, dispatch-outcome, subagent-stop-completion,
  effort-failures.

## Limitations and unverified criteria

- Open limitation preserved from the plan: the stop path covers a worker
  in the local harness; a worker under another harness is out of scope.
- The live proof's writer is a real disposable background worker process
  (Bash timer loop), not an LLM agent; the TaskStop-hook completion,
  recorded-task lookup, and CLI confirm/record paths it exercises are the
  real framework paths.
- No unverified criteria. No in-branch source fixes came out of the slow
  run (driver-only iterations: dispatch-before-select order, structured
  `tool_response` id shape).

## Review notes

- Mismatch risk none: plan followed; two judgment calls above (D2
  deliverable_dir exclusion, selection-fields guard addition) are
  recorded here, not in plan decisions.
- Doc grep (design-variant-batch, orchestrator runbooks, validation.md):
  no stale claims beyond the halt.md sentence added.

## check.fix repair (2026-10-08, A)

B repaired B-F2 (collision guard survives completion/expiry) and B-F3
(imported selection retirement) and handed B-F1 and A-F1 to A. This
section records A's repair. Correction to the implement report above:
criteria 2 and 8 were NOT verified then; the Bash-loop recording was
invalid evidence, as B-F1 found. They are verified by the new live proof
below.

### B-F1: real harness worker, TaskStop, recording, spine

Empirical findings that shaped the repair (each verified by probe before
building on it): Skill children block their `-p` parent until completion,
so a parent-driven mid-run stop needs Task children; TaskStop is
permission-exempt and works cross-call; children ignore the parent
allowlist for file tools; standalone `sleep` is harness-blocked but
`until`-loops and background compounds are allowed; Task children inherit
the parent pin (sonnet-5-5/low verified); TaskStop reaps grandchildren
(tripwire never fired, corroborated twice).

- `.claude/workflow/scripts/lib/session-trace.ts`: `SkillLaunch` gains
  optional `allowedTools` (default `['Skill']`, no behavior change for
  existing callers).
- `.claude/workflow/scripts/stop-excluded-worker.ts`: confirmation is now
  harness attestation (taskstop/subagentstop capture scan, else stop
  evidence, else DONE log; `--force` bypasses attestation only) plus
  stillness over the full declared output authority (exact paths plus
  recursive directory-root walks). Shared logic extracted to exported
  `confirmDispatchTermination`, `windowTargets`, `findAttestation`.
- `.claude/workflow/scripts/run-excluded-worker-proof.ts` (new): the
  committed live-proof driver. Real parent (sonnet-5-5/low,
  skipPermissions:false, explicit Task,TaskStop) forks a real background
  Task worker (ticks, background tripwire, until-loop), opens the
  worker dispatch through the real admission function, binds its real
  receipt ids, selects mid-run, shows exit 3 live, fires the parent's
  blocking timer at 3 ticks so the parent TaskStops by the recorded id,
  confirms through the real stop CLI, watches 90 s, proves cleanup.
- Stage-7 recording replaced verbatim from the passing run (session,
  worker record, taskstop capture, both transcripts, ticks, c.html,
  handoff, hook state, state, markers, meta). Failure iterations
  (transcript slug, effort inheritance, fake session id) are kept as
  live-v2..v4 logs beside the passing driver.log; each taught one fix.
- Spine stage 7 now replays tier/TaskStop/ticks from the recording and
  confirms through the real `confirmDispatchTermination` on replayed
  bytes plus the recorded taskstop capture.

### A-F1: unbound-worker recovery (plan decision in plan.md notes)

- `posttool-skill.ts` stamps every Skill dispatch `forked: true|false`
  from its response receipt and stashes real unbound receipt ids when a
  bind is refused or lost (monotonic: never downgrades true).
- `resolveDispatchByTaskId` matches unbound ids, so the stop CLI and the
  taskstop hook address recovered workers by their real ids; D3/D4's
  task_id is always harness-issued, never invented.
- `terminationBlocking`/`terminationBlockForPath` exempt provably
  never-forked dispatches (`forked: false`, no ids: the harness response
  itself reported no fork). Unknown still blocks by design.
- Regression tests run the real posttool hook (receipt bind, plain
  result, lease-refused stash with a real held lease), the real stop CLI
  for unbound recovery, and the exemption. The live run's real
  fork-then-stop flow validates the bound path end to end; the
  never-forked exemption is validated by the real-hook tests, not a live
  failed fork, which cannot be forced on demand.

### Verification

- Stop test: 16 pass (incl. attestation, capture, unbound, window,
  stamp, lease, exemption cases). Spine file: 18 pass, 3 todo.
- Full `hooks:selftest`, `hooks:parity`, `contracts:verify`,
  `hooks:typecheck`, `skills:typecheck`, configured `test_changed`, and
  the skills retry test rerun green after the repair (see commands
  below); the invalid-recording claim is superseded by this section.
- Known limitation: an id-less dispatch with no stamp and no capture
  (session died before any response) still blocks while prune-exempt;
  that is conservative by design since a live orphaned worker cannot be
  ruled out, and no supported recovery exists for it.

### check.fix gate evidence

- `bun run hooks:selftest`: exit 0, 2567 pass, 5 todo, 0 fail, 181
  files, 122 s (`$TMPDIR/proofwork/selftest-fix.log`).
- `bun run hooks:parity`: exit 0, 23 pass.
- `bun run contracts:verify`: exit 0, ok.
- `bun run hooks:typecheck`: exit 0. `bun run skills:typecheck`: exit 0.
- Configured `test_changed` at base
  `af72f4f4e746dfa52c9b81c1da2358737ad86911`: exit 0.
- `bun test ./skills retirement-retry.test.ts`: exit 0, 3 pass.
- Live proof `driver.log` in `implementation/proof-criterion-2/`: exit 0,
  all markers present; consumer removed and absence verified.
- Before/after commits for this repair: `8d3a8b816` (B repair head) to
  the check.fix head (code repair `1b942ce9a`, live+spine repair `125d2431f`).
