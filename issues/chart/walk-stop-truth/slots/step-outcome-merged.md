# step-outcome merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

Sources: slots/step-outcome-A.md, -B.md, -C.md, written blind. Tags name the slots whose own notes hold the line.

System frame: one stock runs through all five, obligations a step leaves open (a record, a finding, a shell, a file), each with inflow and no automatic outflow, so an observer later guesses the state (A,B,C).

## Q1 (#854, #848) outcome record

- Script steps write their log on every exit through `writeLogFacts` (`log-facts.ts:482`), and the hand-written writers go (A,B,C). C adds `prepare-rendered-review.ts` (written only on success, `:787-835`) to the same change (B cites the same line).
- Halt code in the log: a new fact beside `result: FAILED` (B `halt:`, C `halt_code`). A wrote `result: HALT`, but `OUTCOME_VALUES` is `DONE, PARTIAL, FAILED` (`log-facts.ts:29`), so A's form adds an outcome value; B and C's form adds one fact. Completion surfaces the code instead of `LOG_RESULT_FAILED` (`skill-completion.ts:329-330, 426`) (B,C).
- Model worker with no log (#848): the transcript shows no refusal, 55 Bash calls, `end_turn`, and the stop hook printing `killed-run-no-log` at exit 0 (A,B,C read it). The skill's log rule sits at the end of a 66 KB prompt while "Repair nothing" pulls the other way (B).
  - (A,B) the stop hook refuses the stop once when the declared log is absent, naming the path; the worker still holds its findings. B guards the loop with `stop_hook_active`; the refusal runs before `completeDispatch` claims the record and never on a suspended stop (B). Cost: a stop hook that blocks, a new mechanism; B and A call it a spend guard under 4a because it replaces a paid rerun.
  - (C) no hook: 4a, and retry-loop risk on halts. Wording only.
- Wording: "killed run" goes for a run that returned without its log, kept only for dead-session closes (`hook-state-tracking.ts:1661`) (A,B,C). `recheck-completion.ts:225` matches `startsWith('killed run:')` and must follow (C).
- Rejected by all: the completer writing the log from the reply; per-skill prose "write the log first" (#731, past mistake 4).

## Q2 (#862) halt order

- Collect, write the design requests, halt once with every class and its route; no `repairs.json` envelope on that halt (A,B,C).
- Evidence-validity halts (missing, stale, invalid review) stay fail-fast; only repair-required findings are collected (B).
- A photo-only failed site would trip `REVIEW_FINDINGS_MISSING` once photo is no longer the first throw: done-criterion fixture (B). A converged home photo may create an imagery-only `same_design` pair and write `homepage-design-blocked.json` or burn the design allowance: defer blocked-row writes for sites in a halting convergence group (C). A asked the same about `repairs_used` and left it open for the plan.
- 57872ac966 copied the earlier throw-before-merge order, not a downstream invariant (A,C). Two assertions pin the old order (`run-fixtures.ts:6660, 6742`) and go under 5a (C).
- Open: does `rewindChecked` keep `design-review-request.json` across a rewind to phase 9 (C)?

## Q3 (#859) admission fact

- Delete `currentPhaseDoneLogPath`, its branch and `hasDoneLog`; admission reads the saved phase that only completion advances (A,B,C). `checkedProgression` (`posttool-core.ts:401-420`) already refuses every dispatch that branch admits, so the branch only buys wasted runs (B,C).
- Keep the pre-entry refusal (`opened_at > phase_entered_at`) (B,C); no replay (A,B,C).
- `recheck-completion.ts:699` says "completion already passed" for a phase mismatch, which is false: say "phase <x> is not current (<y>)" (B,C). `processProgression` returns `refused` so a stale-refused run is never marked passed (C). The admission refusal names the open phase and its recheck command (B).
- Probes: does a recorded-skip forward jump rely on `hasDoneLog` (B); do fixture spines rely on the shortcut, `schema-spine/scripts/capture.ts:441` (C).
- Only `tests/validate-phase-sequence.test.ts` reads the branch; its allow tests go under 5a, keeping one proof that next-slot is refused despite a DONE log while same-slot, backward and skip admits still pass (B,C).

## Q4 (#858) worker shells

- The worker owns its shells; the hook kills nothing (no pid in `background_tasks`, `events-p10.jsonl`) (A,B,C).
- Refuse the return once when the worker has handed back and an own shell still runs, naming id and command (A,B; C's second branch). C prefers refusing at `PreToolUse:SubagentHandback` if it carries `background_tasks`, which stops the handback itself; else SubagentStop.
- A stop with no handback stays a silent suspension, since the harness re-invokes the worker when its shell exits (A,B,C; `p10` stays suspended mid-run as a done-criterion, C).
- The suspension notice today queues only for `child-not-terminal` (`subagentstop-skill.ts:142-154`), so a shell stall is silent: queue it for `shell-running` too (B,C).
- Fallback if blocking does not work: notice plus `posttool-taskstop-skill.ts` clearing a TaskStopped shell and re-evaluating (C).
- A `run.md` line "run `run-sites.ts` in the foreground, never a pgrep loop" (C); rejected as per-skill prose (A,B).
- Probes: does a SubagentStop block reach a forked skill worker (A,B,C); does `PreToolUse:SubagentHandback` carry `background_tasks`; can a forked worker with restricted `allowed-tools` call `TaskStop` (C).
- B asks why network-build needs a model worker at all.

## Q5 (#802) uncommitted files

Established causes (each slot's evidence, reconciled):
- C1 narrow outputs: a step commit takes only the dispatch's declared outputs; with `work.items` those are the item paths alone (`step-baseline.ts:64-87`). content-writing committed `pages/*.md`, never `bodies/`, `evidence/`, `weave-manifest.json`; homepage-design committed `site-design/manifest.json` and left about 34 sibling files per site (B,C; A saw the same split).
- C2 baseline absorption: a file left uncommitted is in the next step's baseline; changed means held, unchanged means dropped (`step-baseline.ts:310-335`), so no later step can commit it (B,C). Matches the "95 paths changed since baseline: untracked (step content-review)" notice.
- C3 `actor: system` phases never commit: `blueprintCommitPosition` returns null for `actor === 'user' || 'system'` (`skill-completion.ts:923-926`), and `foundation-init` is `actor: system` (`satellite-network-v2.md:13-17`). This is why no `foundation-init done` commit exists (C; A checked the lines).
- C4 the root hold: `deleteBlueprintPhaseRecords` stages a root hold for the halted r1 record; `commitStepOutputs` never reads `held_files`, so the hold is a record only (A,B,C).
- Not established: how the 410 split between C1 and C2, and the 4 `dirty-tracked` paths at network-review-verify (B,C).

Options:
- (B) phase close commits every changed path under the closing phase's declared deliverable root; delete `stageDeletedDispatchFiles`, root holds at close, `resolveRetryTransfers` and attempt terminal snapshots. Cost: operator edits under a walk root commit with the phase.
- (C) fix each leak at source: commit `actor: system` phases; skip staging for blocked or committed records; declare complete unit roots (`site-design/`, per-unit `bodies/` and `evidence/` paths), or let the phase commit its own helpers.
- (A) a step's commit covers changed paths under its own declared roots; a superseded attempt's hold is released when a later attempt passes; the blueprint refuses `completed` while a held entry of the walk remains.
- Points where slots differ: B and C both reject a dirty-tree completion refusal (A proposed it); B rejects widening each handoff's outputs (C's third part) as a second list of what each script writes; C rejects a blind root add (B's form) because it commits unrelated edits and failed residue; widening batch roots to `<site>/04-content` would trip `overlap_roots` holds (`hook-state-tracking.ts:386-399`) (C).
- B asks whether `held_files` needs to exist beside `git status` (1a).

## Leaves proposed

- Q1 scripts + Q2: one leaf (A), two leaves (B, C). Same file, no real dependency.
- Q1 worker + Q4: one leaf (A,B).
- Q3: one leaf (A,B,C). Q5: one leaf (A,B,C).
