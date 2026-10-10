# Plan: excluded-worker-stop (synthesis A, debate off)

Direct synthesis from brief.md and design.md. No positions or rebuttals exist
(`debate: no`). Both blockers are merged: selection-active-set and
unit-outcome-evaluator, so the selection record, active set reader, and
`unit-outcomes.ts` disposition API are live and imported, never reimplemented.

Brief versus design: no conflict. Both name the same stop path (recorded task
id through the framework lookup), the same keep rule (complete evaluator
disposition at the current revision), and the same spine stage. No review note
needed.

Credentials: the design names no variable and declares no auth surface.
`akrogon status excluded-worker-stop` shows no `Missing:` lines. No blocker.

## Decisions

- D1: retirement is recorded, not derived. `select-mockup.ts admitSelected`
  writes a `retired_designs` frontmatter list (`{path, retired_at}`) in the
  same `withProgression` write as the three selection fields. Excluded means
  listed there. The active set reader stays the selected-artifact source; a
  small retired-set reader next to it is the exclusion source.
- D2: dispatch admission refuses retired work in `pretool-skill.ts`
  `runAdmission`, after the resume-dispatch check and before window opening,
  so a refusal leaves no window or record. The message names the retired
  design and the word retirement. A handoff names a retired design when any
  unit artifact path or `deliverable_dir` it writes matches the retired set.
- D3: stop goes through the recorded lookup. A new script resolves the worker
  by task id with `resolveDispatchByTaskId`, the agent issues TaskStop for
  that id, and the script confirms termination (no worker process, tick log
  still) before writing the record. No stop by path scan or process-name
  guess.
- D4: the confirmed-termination record lives in hook state as
  `{dispatch_id, task_id, stopped_at, confirmed: true}`, one entry per
  stopped dispatch. Close and colliding-write guards read it. `confirmed` is
  never true before the D3 confirmation passes.
- D5: HALT and verification writers carry optional origin
  `{dispatch_id, unit_id}` passed from the completing dispatch and its
  handoff manifest units. Missing origin keeps blocking. Retirement is
  checked inside the same `mutateHookStateStrict` callback that writes the
  signal, so a concurrent selection ends retired or blocking, never lost.
- D6: a mixed batch stops whole, then splits by the live evaluator:
  selected units with `complete` disposition at the current revision are
  kept, every other selected unit retries alone through the existing retry
  helper. The selection record never proves a unit.
- D7: retired obligations read as `retired` in state and in every report.
  No writer maps retirement onto accepted residue or a pass disposition.
- D8: spine stage 7 replays the recorded harness termination from the U2
  criterion-2 run and runs retirement plus the termination record for real.
  Only the stage-7 `test.todo` stand-in is deleted; stages 5, 6, 8 stand-ins
  stay.

Open limitation, preserved: the stop path covers a worker in the local
harness stopped by TaskStop. A worker running under another harness is out
of scope, same as the door proof.

## Read first

- `docs/reference-index.md`, `.claude/hooks/AREA.md`,
  `.claude/workflow/AREA.md`, `learnings/LESSONS.md`
- `.claude/workflow/scripts/select-mockup.ts` (admit tail)
- `.claude/skills/_shared/scripts/active-set.ts` (selection + plan read)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (dispositions, retry)
- `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission` order)
- `.claude/hooks/pretool/declared-output-window.ts` (window opening)
- `.claude/hooks/infrastructure/hook-state-core.ts` (state shape, mutation)
- `.claude/hooks/infrastructure/hook-state-gates.ts` (`setPendingHalt`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (dispatches,
  verification gate, `resolveDispatchByTaskId`)
- `.claude/hooks/posttool/skill-completion.ts` (`recordSkillHalt`, evidence
  classes), `.claude/hooks/posttool/posttool-taskstop-skill.ts`
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (failure + deferred
  writes), `.claude/hooks/validation/validate-orchestrator-work.ts`
- `.claude/workflow/scripts/advance-phase.ts` (`pendingRefusals`)
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (stages 1-4 real, 5-8
  stand-ins), `.claude/workflow/scripts/lib/session-trace.ts`
  (`launchSkillSession`, `skipPermissions: false` for the recording)

## Needed interfaces

- `SelectionRecord` and plan entries from `active-set.ts`; state.md
  frontmatter `selected_artifact_path`, `selected_artifact_hash`,
  `selection_log` plus new `retired_designs`.
- `SkillDispatch.task_id`, `resolveDispatchByTaskId`,
  `resolveDispatchByWindowKey` from `hook-state-tracking.ts`.
- `withProgression`, `mutateHookStateStrict` for locked writes.
- `readOutcomes`, `unitStatus`, `unfinishedUnits`, `evaluateAttempt` from
  `unit-outcomes.ts`; the stage-4 retry helper for the narrowed retry.
- `launchSkillSession` with the `.temp/proof-34b/consumer` consumer and a
  Sonnet 5.5 child for the stage-7 recording, carrying source, revision,
  date, and capture command.

## Units

Shared rule: hook-tree edits update `checksums.json` surgically for touched
pinned files only, after the final edit. Test paths use the `./` prefix.
`bun run hooks:selftest` (`--isolate`) is the authoritative signal.

### Wave 1

U1: retirement record and excluded-dispatch block (criteria 1, 7).
Owned paths: `.claude/workflow/scripts/select-mockup.ts`,
`.claude/skills/_shared/scripts/active-set.ts`,
`.claude/hooks/pretool/pretool-skill.ts`,
`.claude/hooks/tests/retirement-dispatch.test.ts` (new),
fixtures under `.claude/hooks/tests/fixtures/retirement/`.
Shared test resource: none. Prereqs: none.
Acceptance: select B from A, B, C, then a new dispatch for A is refused
with a message naming the retirement; seed the three-design plan and drive
the real `admitSelected` tail plus `runAdmission`, not a model of either;
retired rows read as retired in state output.

U2: stop by task id with confirmed termination (criteria 2, 3, 7).
Owned paths: `.claude/workflow/scripts/stop-excluded-worker.ts` (new),
`.claude/hooks/infrastructure/hook-state-core.ts`,
`.claude/hooks/infrastructure/hook-state-tracking.ts`,
`.claude/hooks/validation/validate-orchestrator-work.ts`,
`.claude/workflow/scripts/advance-phase.ts`,
`.claude/hooks/tests/stop-excluded-worker.test.ts` (new),
recording capture under `.temp/proof-34b/` (moved into fixtures by U5).
Shared test resource: the local harness for one live proof run.
Prereqs: none; contract D1/D4 shapes are fixed here in the plan.
Acceptance: a real disposable forked worker appending a timestamp to a
scratch file on a 4-second cadence, with a Bash call in flight at stop
time, is stopped by its recorded task id through `resolveDispatchByTaskId`;
termination is confirmed (tick count still, no worker process left); no
file under its output window changes after confirmation; close and a
colliding write stay refused until confirmation; scratch cleaned up; the
run is captured with source, revision, date, and command for U5 replay.

### Wave 2

U3: signal origin and in-mutation retirement checks (criteria 5, 6, 7).
Owned paths: `.claude/hooks/infrastructure/hook-state-gates.ts`,
`.claude/hooks/posttool/skill-completion.ts`,
`.claude/hooks/scripts/effort-evidence-reconcile.ts`, follow-up edits to `.claude/hooks/infrastructure/hook-state-core.ts`,
`.claude/hooks/infrastructure/hook-state-tracking.ts`,
`.claude/workflow/scripts/advance-phase.ts` (all landed by U2 first),
`.claude/hooks/tests/retirement-signals.test.ts` (new),
`.claude/workflow/orchestrator/halt.md` (one retirement sentence).
Shared test resource: none. Prereqs: U1, U2.
Acceptance: a pending HALT from only C retires while HALTs from B, from
shared work, and with no recorded origin keep blocking; a signal written
concurrently with the selection ends retired or blocking, never lost,
proven through the real state mutation functions; advance-phase honors
retirement in `pendingRefusals`; retired obligations never read as
accepted or passed.

U4: mixed-batch stop, keep, and retry-alone (criteria 4, 7).
Owned paths: `.claude/skills/_shared/scripts/retirement-retry.ts` (new),
`.claude/skills/_shared/scripts/retirement-retry.test.ts` (new).
Shared test resource: none. Prereqs: U1, U2; imports the merged
`unit-outcomes.ts` and the U2 stop script without editing either.
Acceptance: a mixed batch holding B and C units stops; B units with a
complete disposition at the current revision are kept and B's other units
retry alone through the existing retry helper; a retry-alone dispatch for
B passes U1 admission while a C dispatch still refuses.

### Wave 3

U5: outcome spine stage 7 (criterion 8).
Owned paths: `.claude/hooks/tests/unit-outcome-spine.test.ts` (add stage
7, delete only the stage-7 `test.todo`),
`.claude/hooks/tests/fixtures/outcome-spine/stage-7/` (new, holds the U2
recording with source, revision, date, capture command; never
hand-patched).
Shared test resource: none. Prereqs: U1, U2, U3, U4.
Acceptance: `bun run hooks:selftest` runs stage 7 with harness
termination replayed from the recorded criterion-2 run and retirement
plus the termination record running real.

## Docs

- `.claude/workflow/orchestrator/halt.md`: the pending-halt gate sentence
  gains the retirement case (U3).
- No other agent or human doc carries a claim this leaf changes; U1 and U3
  grep `.claude/skills/design-variant-batch/`,
  `.claude/workflow/orchestrator/`, and `.claude/docs/validation.md` for
  dispatch, HALT, and verification-gate claims and report a hit as a
  finding if the one-line scope above misses one.

## Verification

Each row maps one done-criterion to its proof. Not a slow-run leaf: every
proof is one command, seconds except the live stop run in minutes, so no
restart boundaries.

1. Excluded dispatch refused naming retirement. Proof:
   `bun test --isolate ./.claude/hooks/tests/retirement-dispatch.test.ts`.
   Catches a selection that records without blocking. Size: seconds.
   Rerun when U1 paths change.
2. Real worker stopped by task id, termination confirmed, window still.
   Proof: the U2 live run procedure plus
   `bun test --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts`.
   Catches a mocked stop and post-confirmation writes. Size: minutes.
   Rerun when U2 paths change; the recording is captured once.
3. Close and colliding writes refused until confirmation. Proof: same U2
   test file. Catches an unguarded close or write lane. Size: seconds.
   Rerun when U2 paths change.
4. Mixed batch stopped, proven kept, rest retried alone. Proof:
   `bun test ./.claude/skills/_shared/scripts/retirement-retry.test.ts`.
   Catches kept-unproven units and lost retries. Size: seconds. Rerun
   when U4 paths or `unit-outcomes.ts` change.
5. Excluded-only HALT retires, others block. Proof:
   `bun test --isolate ./.claude/hooks/tests/retirement-signals.test.ts`.
   Catches a silently retired unrelated failure. Size: seconds. Rerun
   when U3 paths change.
6. Concurrent signal ends retired or blocking. Proof: same U3 test file.
   Catches a lost HALT. Size: seconds. Rerun when U3 paths change.
7. Retired reads as retired, never accepted or passed. Proof: assertions
   inside the U1, U3, and U4 test files plus
   `bun run contracts:verify`. Catches residue/pass mis-mapping. Size:
   seconds to minutes. Rerun when any writer path changes.
8. Spine stage 7 in selftest, stand-in deleted. Proof:
   `bun run hooks:selftest`. Catches a missing stage or a leftover
   stand-in. Size: minutes. Rerun when U5 paths change.
9. Type and parity gates. Proof: `bun run hooks:typecheck`,
   `bun run hooks:parity`. Catches type drift and enforcement
   divergence. Size: minutes. Rerun after any source edit.

## Implementation notes (2026-10-08)

- Delegated mode unavailable in this session: spawned workers sa-1, sa-2,
  sa-3 ran with zero tool calls and returned without reading their briefs,
  so no worker worktrees or commits exist. A implements all five units
  inline in plan wave order (U1, U2, then U3, U4, then U5), committing one
  unit at a time on the lane. Refines no plan decision; wave grouping and
  owned paths are unchanged.

## Implementation notes (2026-10-08, check.fix)

- D3 refined (B-F1 repair): confirmation is harness attestation plus
  full-window stillness. Attestation precedence: a taskstop/subagentstop
  hook capture for the task/agent id when captures exist, else hook
  failure evidence naming TaskStop or a killed run, else a DONE success
  log. Stillness covers every file under the dispatch's declared output
  authority (exact paths plus full directory-root walks), not just the
  log and item paths. `--force` bypasses attestation only, never the
  completed dispatch or the stillness gate. Refines D3; brief criterion
  2 and the design's stop path are unchanged.
- D3/D4 refined (A-F1 repair): unbound-worker recovery binds real
  identities, never invents them. posttool stamps every Skill dispatch
  `forked: true|false` from its response receipt and stashes
  unbound receipt ids when a bind is refused or lost; the stop CLI
  resolves and promotes those real ids before the normal confirm flow,
  so D3/D4's task_id is always harness-issued. A dispatch that is
  provably never forked (`forked: false`, no ids: the harness response
  itself reported no fork) is exempt from the termination barrier
  because no worker exists to confirm. Unknown (no stamp) still blocks.
  Refines D3/D4; no brief or design scope changed.
