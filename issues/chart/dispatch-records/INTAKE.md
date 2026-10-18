# Intake: dispatch-records

## Scope
Every skill dispatch has one record that opens when the host starts the skill and closes on evidence that holds. A typed slash command is registered or refused before any work, a call the host denied leaves no live record, finished work completes without `stop_reason: end_turn`, a fork waiting on background children is not recorded as killed, and a verified retry owns the pages its blocked predecessor wrote. Phase close then never needs a hand edit of `.hook-state.json`.

Autopilot split 2026-10-17T18:04:35Z from [walk-resume](../walk-resume/CHART.md), A's pick (not an operator answer). #241 came from the operator's 2026-10-15 grouping "1a | 2a |" into walk-resume. #290, #291, #293 and #295 came from the 2026-10-17 autopilot split recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md). Reason for the move: all five act on the skill dispatch record (opening, terminal verdict, retirement, output ownership), and #241 and #295 need host checks before a fork can be taken.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#241
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#290
- GitHub: Tamdoma/tamdoma-framework#291
- GitHub: Tamdoma/tamdoma-framework#293
- GitHub: Tamdoma/tamdoma-framework#295
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#241
# Skills started as user slash commands are never registered as dispatches, so their logs are refused and their dispatches never complete

Source: Tamdoma/tamdoma-framework#241
URL: https://github.com/Tamdoma/tamdoma-framework/issues/241

Unverified intake.

## Observation
Observed 2026-10-13 on archival-aesthetics, blueprint local-business-website, release 02d7fcb8.

The operator ran `/test-verify .spec/workspaces/website/orchestrator/handoffs/2026-10-13T17-30-00Z__render-verify.json` as a typed slash command. The skill ran its gates, but every write of its declared log was refused by `validate-log-route.ts` with `log-facts-context-missing: log_path is not the declared output of a dispatched handoff`. `.hook-state.json` `skill_dispatches` holds no entry for that handoff.

`/dev-build-astro .../2026-10-13T17-00-00Z__forms-declaration.json`, run the same way, wrote its log only because an earlier agent Skill call for the same handoff had registered the dispatch (pretool allowed it, then the permission layer denied the call). That dispatch still shows `completed_at: null`. A later agent Skill call for the same handoff is refused with `log-collision: Declared log path already holds a DONE log`, so the rerun needed a new handoff id and log path.

## Location
`.claude/hooks/pretool/pretool-skill.ts` (dispatch registration), `.claude/hooks/validation/validate-log-route.ts` (`log-facts-context-missing`), user-invoked forked skills `test-verify` and `dev-build-astro`.

## Reproduction
1. Prepare a valid blueprint handoff for any skill.
2. Type `/<skill> <handoff path>` in the prompt instead of having the agent call the Skill tool.
3. The skill runs. Its log write is blocked, or, if a prior agent call registered the handoff, the dispatch stays open.

## Expected behavior
A user-typed skill invocation that names a handoff is registered and completed like an agent Skill call, or it is refused up front with a message saying to dispatch through the agent.

## Urgency
Blueprint progress stalls whenever the agent's Skill calls are blocked by the permission mode and the operator runs the skill directly. Workaround: allow the Skill tool for the agent and re-dispatch with a fresh handoff id and log path.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: Tamdoma/tamdoma-framework#290
# Phase close blocked by deferred_progressions when worker transcript lacks end_turn; reconcile and rerun cannot clear it

Source: Tamdoma/tamdoma-framework#290
URL: https://github.com/Tamdoma/tamdoma-framework/issues/290

Unverified intake.

## Observation
On a `satellite-network-v2` run (network `apollo-house-nyc-2026-q4`), `advance-phase.ts --from content-writing` refused even though all 247 units were complete:

> phase content-writing close refused: deferred_progressions 3883e147-…:toolu_01RBgB79fmwRVfyCzQavQPNz for phase content-writing (units: site-5/…)

The deferred entry comes from the r3-b11 `write-satellite-batch` dispatch. That batch finished with a DONE log, and every unit reached `ASSEMBLY_OK`. Its effort evidence is `unverified`, reason `incomplete-transcript`.

The subagent transcript has 46 assistant entries. All of them show the expected model and effort, and the last one is the worker's final DONE text. But no entry carries `stop_reason: "end_turn"`, and every `stop_reason` is null. `effort-evidence.ts` (around lines 286-294) treats a missing `end_turn` on the last assistant entry as incomplete.

The host does not reliably write `end_turn`. In the same session, 15 of 65 subagent transcripts had a null `stop_reason` on the final assistant entry, and 14 of those had no `end_turn` entry at all.

None of the supported paths clear the deferral:
- `effort-evidence-reconcile.ts` re-reads the same transcript and returns `still-unverified`.
- A rerun of the handoff, which would clear the deferral through `takeDeferredProgressionsForRerun`, is refused by `[BLOCK][log-collision] Declared log path already holds a DONE log`.
- `residue-triage.md` treats an effort veto as a hard break, so it cannot be accepted.

The only way out is to hand-edit `.hook-state.json` and delete the `deferred_progressions` entry.

Related: #86 (closed) covered `incomplete-transcript` flags that blocked dispatch. This case blocks phase close, and it has no recovery path.

## Location
`.claude/hooks/infrastructure/effort-evidence.ts` (completeness check), `.claude/hooks/posttool/skill-completion.ts:297` (deferral), `.claude/hooks/scripts/effort-evidence-reconcile.ts`, plus the log-collision guard. Framework release 25048091e6a1cf237acd91baa88b9d5c2293351b.

## Reproduction
1. Run a bounded-batch content-writing phase with many slot dispatches.
2. Any worker whose transcript ends without `stop_reason: "end_turn"` (about 1 in 4 here) leaves a `deferred_progressions` entry.
3. Run `advance-phase.ts --from content-writing`. It refuses, and neither reconcile nor a rerun clears it.

## Expected behavior
A dispatch with a DONE log, checked outputs, and transcript entries that all match the expected model and effort should not block phase close because the final `stop_reason` is null. If it stays unverified, a supported command should clear or re-verify it without a hand edit of hook state.

## Urgency
Blocks phase close with no supported workaround. The workaround is a manual `.hook-state.json` edit.

## Source: Tamdoma/tamdoma-framework#291
# Host-denied slot dispatch leaves an unfinished dispatch record that blocks phase close; no supported way to retire it

Source: Tamdoma/tamdoma-framework#291
URL: https://github.com/Tamdoma/tamdoma-framework/issues/291

Unverified intake.

## Observation
On a `satellite-network-v2` run (Linux, network `apollo-house-nyc-2026-q4`), three `meta-batch-slot-N` Skill calls for round-3 handoffs `r3-b1`, `r3-b2` and `r3-b4` were denied by the host permission layer (Claude Code auto mode). No worker ever started.

The pretool hook had already written a `skill_dispatches` record and an `active_declared_output_windows` entry for each handoff (`hook-state-tracking.ts:95-129`). These records carry `tool_use_id` and `baseline` but no `forked`, `task_id`, `agent_id` or `completed_at`. Nothing removes or completes them after the denial.

Effects:
- For 60 minutes (`DECLARED_OUTPUT_WINDOW_TTL_MS`), the slot reads as occupied, the handoff refuses re-dispatch ("unfinished dispatch record"), and the claims count toward the session claim cap.
- After the TTL, `advance-phase.ts` still refuses to close the phase: `unfinished dispatch records for phase content-writing: …/round-3/content-apollo-house-nyc-2026-q4-r3-b1.json (unproven units: …)`. This holds even though a later round wrote every one of those units and `batch-lane.ts sync` reports all 247 units complete.

The proof excusal added after #125 (`recordExcusedByProof`, `advance-phase.ts:320-328`) does not apply. A record is excused only when it is `isNeverForked` (requires `forked === false`), completed, or has a termination record. `stop-excluded-worker.ts <tool_use_id>` refuses with `STOP_EXCLUDED_UNKNOWN_TASK: no dispatch recorded for task id`, so no termination record can be written. The only way out is a hand edit of `.hook-state.json`.

## Location
`.claude/hooks/infrastructure/hook-state-tracking.ts` (record written before the permission decision), `.claude/workflow/scripts/advance-phase.ts` (`recordExcusedByProof`, `isNeverForked`), `.claude/workflow/scripts/stop-excluded-worker.ts`. Framework release 25048091e6a1cf237acd91baa88b9d5c2293351b.

## Reproduction
1. In a parallelizable blueprint phase, dispatch a `meta-batch-slot-N` Skill call that the host denies (auto-mode classifier, or the operator rejects the permission prompt).
2. Complete the same units through a later round's handoffs.
3. Run `advance-phase.ts --from <phase> --manifest <manifest>`. It refuses on the denied handoff's record.

Seen 3 of 3 times in one session.

## Expected behavior
A dispatch the host denied, with no worker start, should not hold the slot, block re-dispatch, or block phase close. For example, treat it as never forked, or let a supported command retire it.

## Urgency
Blocks phase close with no supported workaround. The workaround is a manual `.hook-state.json` edit.

## Source: Tamdoma/tamdoma-framework#293
# Step commit permanently holds pages written by a failed attempt, so a successful retry never commits them

Source: Tamdoma/tamdoma-framework#293
URL: https://github.com/Tamdoma/tamdoma-framework/issues/293

Unverified intake.

## Observation
After a satellite-network-v2 content-writing run, 44 of 284 assembled pages (`seo/satellite-network/<network>/site-N/04-content/pages/*.md`) were never committed by any step commit. Per-batch commits held them with `held: changed since baseline: untracked`, and the phase-close commit in `advance-phase.ts` printed `held: outputs never frozen` for 36 of them, then `36 held, nothing committed`.

All held pages come from batches whose first attempt finished blocked (for example, unverified effort evidence or a failed run) and were then dispatched again:

- Blocked completions still get `completed_at` (`finalizeDispatch` in `hook-state-tracking.ts`), but `freezeStepOutputs` only runs on non-blocked completions (`commitVerifiedStepOutputs` in `skill-completion.ts`). At phase close, `commitSourcesFor` (`step-baseline.ts`) turns those records into unproven holds with the reason "outputs never frozen".
- The retry's admission baseline sees the first attempt's pages as `untracked`. `classifyFrozen` then either drops them as unmoved when the retry leaves the bytes the same, or holds them as "changed since baseline: untracked" when it rewrites them.

So the pages never become commit candidates in any record. Nothing documents how an operator should release held paths. The only way out is a manual commit outside the framework.

## Location
`.claude/hooks/infrastructure/step-baseline.ts` (`classifyFrozen`, `commitSourcesFor`), `.claude/hooks/infrastructure/step-commit.ts`, `.claude/hooks/posttool/skill-completion.ts` (`commitVerifiedStepOutputs`), `.claude/workflow/scripts/advance-phase.ts` (phase-close commit). Seen in the satellite-network-v2 content-writing phase (`write-satellite-batch` workers).

## Reproduction
1. Dispatch a blueprint batch worker that writes its declared page outputs, but whose completion ends blocked (for example, effort evidence unverified).
2. Re-dispatch the same handoff, which completes verified, with or without changing the page bytes.
3. Close the phase with `advance-phase.ts --from <phase> --manifest <manifest>`.
4. The pages stay untracked. The output shows `outputs never frozen` / `changed since baseline: untracked` holds.

Frequency: every batch that needed a retry. In this run that was 6 of 40 batches.

## Expected behavior
A verified retry of the same handoff should own the outputs its blocked predecessor wrote, and they should commit. Failing that, the hold output should state how the operator releases held paths.

## Urgency
Medium. Finished deliverables silently stay out of git across phases and can be lost if a later phase overwrites them. Workaround: commit the held paths manually.

## Source: Tamdoma/tamdoma-framework#295
# Forked skill that waits on background Agent children is recorded as a killed run on its first SubagentStop, blocking phase close

Source: Tamdoma/tamdoma-framework#295
URL: https://github.com/Tamdoma/tamdoma-framework/issues/295

## Problem

`subagentstop-skill.ts` completes a forked Skill dispatch on the fork's first `SubagentStop`. A forked worker that launches background `Agent` children ends its turn to wait for them, so the hook fires while the run is still in progress. No log exists yet, so `completeDispatch` records `failure_evidence: "killed run: no log on disk"`, `completion_outcome: blocked`, and an `execution-failure` hard-break triage problem marked "never acceptable".

The fork then resumes when its children report back, writes its log and finishes normally. Nothing re-evaluates the record, so the phase never auto-advances.

## Observed

- Skill `write-review-copy`, route `satellite`, `context: fork`, release 03b75dcc.
- Dispatch opened 22:32:04Z. The fork launched 10 background `Agent` children and stopped with `end_turn` at 22:34:24Z. The record was completed as a killed run 0.1 s later.
- The fork resumed on child messages, wrote the log and called `SubagentHandback` at 22:46:34Z. The result was DONE and the exit check passed.
- `advance-phase.ts --from content-review` refused: `failed record …/2026-10-17-content-review.json for phase content-review is neither superseded nor accepted`.
- `bun .claude/hooks/scripts/recheck-completion.ts --step content-review` replayed the record and the phase advanced. Neither the refusal nor the triage problem points to this command.

## Expected

A stop while the fork still has live background children is not terminal. Either completion waits for the fork's final stop or handback, or a log that lands after a "killed run" record re-triggers completion. Separately, `write-review-copy` declares `tools: Read, Write, Edit, Glob, Grep, Bash`, and the fork still used `Agent`.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Moved from walk-resume INTAKE.md on 2026-10-17 (opening map 2026-10-15 at 176e96f2d and systems map 2026-10-17 at ef896529d, linked from there):
- #241 (A,B,C): only `pretool-skill.ts:375-381` opens the declared-output window (openDeclaredOutputAuthority, `declared-output-window.ts:16`). Typed slash commands bypass the Skill pretool, and `validate-log-route.ts:92-99` blocks the log write later. A real host probe is needed before choosing a hook (B). Keep skill-fork-lifecycle's per-worker completion lock (B).
- #290 (A,B): completion requires end_turn (`effort-evidence.ts:286-294`, `skill-completion.ts:328-330`), so finished work without it stays deferred and blocks close, and a rerun is refused by the DONE-log collision guard (`pretool-skill.ts:344-372`).
- #295 (A,B): the SubagentStop handler waits 5 s for the fork (`effort-evidence.ts:384-412`) and then calls completeDispatch at every correlated SubagentStop (`subagentstop-skill.ts:65-75`), so a forked skill waiting on background children is recorded as killed. Completion claims the dispatch and closes its output window first (`skill-completion.ts:185-205`) (B).
- #291 (A): a host-denied slot dispatch leaves an unfinished record (`hook-state-tracking.ts:87-130`) that blocks close (`advance-phase.ts:320-330`, `:376-412`), and no supported command retires it, so operators edit `.hook-state.json` by hand.
- #293 (A,B): a failed attempt's pages enter the step baseline (`step-baseline.ts:100-114`) and the retry treats them as held (`:281-307`, `skill-completion.ts:402-418`), so they never commit.
- #241 is an entry and admission parity defect, not a stop-token defect (B, rebuttal R5).
- Stuck-state loop (A,B): terminal evidence by stop token fails in both directions (#290 rejects finished work, #295 kills waiting work). Leaning: separate predicates for accepted outputs and for terminal execution, with the host signal chosen after a suspended-parent and final-handback probe. Never a stop token alone, and never DONE plus files as the sole terminal authority (B, A agreed in rebuttal R6). Retry ownership: same-work inheritance with hash evidence after the predecessor is terminal (B).
- Dependency (A,B after rebuttal R1): new-rules-pilot makes a failed step block completion and phase close until a later dispatch of the same skill supersedes it or the operator accepts it (`issues/open/agent-latitude/new-rules-pilot/brief.md:21`), and keeps resume and retired dispatch, the DONE-log collision and the output window unchanged (`design.md:14`). Only a leaf that consumes that failed-step rule is blocked-by new-rules-pilot. Compare the pilot's delivered supersession before writing a second retire path.

Re-grounding at origin/main `e5c0d452d` (new-rules-pilot merged), 2026-10-17, door Explore, cited lines spot-checked by A where a decision depends on them:
- new-rules-pilot added `recordSuperseded` (`advance-phase.ts:231-`): a failed record is superseded by a later completed record of the same skill in the same blueprint phase, opened after the failed one closed, with no `failure_evidence`. Phase close refuses a failed record "neither superseded nor accepted" (`:770-775`). The pending-halt state and rule are gone (`hook-state-gates.ts`, `hook-state-core.ts`, `engine.ts`).
- Completion: completeness needs `stop_reason === 'end_turn'` (`effort-evidence.ts:288-292`). Unverified effort defers progression (`skill-completion.ts:355` EFFORT_UNVERIFIED). The killed-run verdict "killed run: no log on disk" (`skill-completion.ts:254-273`). SubagentStop waits on `waitForForkComplete` (`subagentstop-skill.ts:65-71`, `effort-evidence.ts:405-422`) and then calls `completeDispatch` (`:74-87`) with no check for live background children.
- Rerun outflow: the DONE-log collision guard refuses a rerun whose declared log already holds DONE (`pretool-skill.ts:344-372`). `takeDeferredProgressionsForRerun` is reached only through a rerun.
- Re-evaluation outflow: `bun .claude/hooks/scripts/recheck-completion.ts --step <phase>` replays a record (`recheck-completion.ts:81`, `:122`). No refusal or triage problem names it (#295).
- Never-started records: admission refuses a handoff with an unfinished record (`hook-state-tracking.ts:106-109`). `recordExcusedByProof` (`advance-phase.ts:336-344`) excuses only through `isNeverForked` (`hook-state-tracking.ts:633-637`, needs `forked === false` and no task or agent id), completion, or a termination record. `stop-excluded-worker.ts` refuses an unknown task id and writes only `recordTermination` (`:258`). `abandonDeclaredOutputWindow` (`hook-state-tracking.ts:1027-1042`) deletes the window and the dispatch entry, and its only caller is the pretool error path (`pretool-skill.ts:461-463`). `posttool-failure-skill.ts:87-97` completes a dispatch with no `agent_id` on PostToolUseFailure. No command retires a never-started record.
- Outputs: blocked completions never freeze (`skill-completion.ts:909-914`, `:948`, guarded by `disposition !== 'blocked'`). `commitSourcesFor` holds "outputs never frozen" (`step-baseline.ts:100-114`). `captureStepBaseline` (`:231-249`) and `classifyFrozen` (`:281-307`) treat the predecessor's pages as untracked baseline.
- Host documentation, raw quotes read 2026-10-17 by a door agent from code.claude.com/docs/en/hooks and /sub-agents:
  - UserPromptExpansion: "typing `/skillname` directly bypasses `PreToolUse`. `UserPromptExpansion` fires on that direct path." Input `expansion_type`, `command_name`, `command_args`, `command_source`, `prompt`. `decision: "block"` prevents the command from expanding. No rewrite is documented, and UserPromptSubmit "can't replace the prompt".
  - PermissionDenied "only fires in auto mode: it doesn't run when you manually deny a permission dialog, when a `PreToolUse` hook blocks a call, or when a `deny` rule matches." Its input has `tool_use_id`.
  - PostToolUseFailure "doesn't fire for tool calls rejected before execution: ... a permission denial." "Permission denials fire `PreToolUse` but not this event." PermissionRequest runs before the prompt and has no `tool_use_id`. No documented event fires when the operator rejects a permission prompt.
  - SubagentStop "Runs when a Claude Code subagent has finished responding." Input `stop_hook_active`, `agent_id`, `agent_type`, `agent_transcript_path`, `last_assistant_message`, plus `background_tasks` and `session_crons`, which are "scoped to the parent session, not the subagent". No stop reason field. The docs do not say whether it fires before a subagent's background work ends.
  - Sub-agents: in an interactive session "a subagent that launches background subagents waits for their results before it finishes". "In non-interactive mode and the Agent SDK, the launching subagent doesn't wait."
  - No end_turn guarantee is documented.

Stock and flow (A, 2026-10-17):
- Stock: skill dispatch records in `.hook-state.json`. Inflow: pretool opens a record and an output window before the host's permission decision, and a typed slash command enters with none. Outflows: completion on PostToolUse, SubagentStop or PostToolUseFailure, supersession, acceptance, proof excusal, a termination record, and abandon on a pretool error.
- Balancing loop: phase close refuses while a record is unfinished, failed and not superseded, or deferred. Its sensors read proxies with the wrong target: a stop token for "finished" (#290, false negative in 15 of 65 transcripts), the first SubagentStop for "terminal" (#295, false positive), `forked === false` for "never started" (#291, a denied call never gets that stamp), and a baseline that counts the predecessor's own pages as foreign (#293).
- Blocked outflows: the rerun that would supersede is refused by the DONE-log guard (#290), the termination command refuses an unknown task (#291), the replay command exists but nothing points to it (#295), and blocked completions never freeze (#293).
- Reinforcing loop: each stuck record ends in a hand edit of `.hook-state.json`, which leaves state no record explains, so later refusals get harder to read.
