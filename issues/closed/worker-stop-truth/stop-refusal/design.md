# Design: stop-refusal

## Binding decisions, verbatim

### Signposts (issues/chart/worker-stop-truth/forks/signposts.md, copy of parked-needs), heading `## Taken`

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words.

1a 2a 3a 4a 5a 6a 7a 8a.

Reasons: the operator's words for this session and the last ("Simplicity, clarity, elegance. No stacking code on top of code ... Think about problems from the systems perspective."; N6 "you can always check if they need to be improved"; N7 "no test deploys, do your best") and the built-in values (removing over adding, function over form, systems thinking). 1a and 2a stop the session porting what main already holds. 3a and 6a remove the free choice and the dead path instead of adding guards. 4a and 5a keep every proof local and the one live call inside the approved grant. Dissent: C on 7a's order and on shipping fake-API-proven Cloudflare code (signposts-C.md 3a, 5a).

What the session prioritizes and gives up: it lands the Buffalo build-gate port and the client-data boundary first. It gives up a live proof of #855's edge behaviour and any retrofit of already-deployed networks.

### Refusal cap (issues/chart/worker-stop-truth/forks/refusal-cap.md), heading `## Taken`

A's pick under Full autopilot, 2026-12-03, after blind notes, merge, rebuttals and one final-shape check. Signposts that decided: 3a (remove the free choice at the step the framework owns: the worker's own exit act), 4a (local red-first proofs on recorded or synthetic input), 6a, and the operator's "No stacking code on top of code ... Think about problems from the systems perspective." Not operator words.

Q1 answered 1b, reshaped by the probes: one obligation rule, two exit points, one counter.
1. Obligations of a worker bound to a dispatch: the declared `outputs.log_path` absent or stale by completion's own rule (`resolveExistingSkillLogPath` plus `isStaleLog` against `opened_at`); and, at the handback gate only, each own background shell still open. One refusal names every unmet obligation.
2. Handback exit: a PreToolUse hook on `SubagentHandback` denies the call (`permissionDecision: deny` with the reason) while an obligation is unmet, naming the log path and each open shell with "stop it with TaskStop <id>". This is the #858 fix and the handed-back #848 case.
3. Plain-reply exit: SubagentStop blocks (`decision: block`, exit 0) a `terminal` stop of a worker that has not handed back, when its log obligation is unmet. A handed-back stop is never refused.
4. Binding: the dispatch bound to the agent id; else, when the worker's first prompt starts with the skill-fork header "Base directory for this skill", the one open, unbound, non-inline fork dispatch of the session whose declared log path equals the `log_path` inside the prompt's own `## Handoff` block. None or several: no refusal. A child `Agent` (prompt without the header) never binds.
5. Shell liveness at the gate: launches keyed on the launch result's task id (`launchResultTaskId`); a shell is closed by a `<task-notification>` for that id with status `completed`, `failed`, `killed` or `stopped`, or by any `TaskStop` result for that id. The task-notification parse is `effort-evidence.ts`'s reader, extended to that closed set, not a second parser.
6. Cap: at most two refusals per dispatch across both points, a counter on the dispatch record, test-and-set inside `mutateHookStateStrict`, refusing only on an unclaimed, uncompleted dispatch; a failed write refuses nothing; a retry record starts at zero. Source of the number: the only gate run complied after the second deny.
7. Not refused: a stop or handback with no binding; a dispatch whose context delivery already failed. Refused: a HALT reply without its log (the record keeps NO_LOG either way).
8. Hook hygiene: nothing on stdout before the JSON decision (warnings to stderr); a refused SubagentStop writes no ledger event and refreshes the lease; the 8 s timeout falls open to today's path.
9. Stated limit: a worker never offered a handback that ends with a plain reply while its own shell runs is `suspended`, not refused, and gets no stall notice (both notice calls require a handback). #858's report is the handed-back case, which item 2 fixes.

Rejected: 1a (skips the stop after the host nudge; not a per-dispatch cap); 1c (stacks); SubagentStop only (cannot act after a handback); PreToolUse only (most recorded forks end with a plain reply); matching any handoff path in the prompt (ambiguous in 24 forks, absent in others; B F1, C 1); `launched_shells` at the gate (append-only); a cap of one (fails the only observed gate run).
Standing dissent: none. C's earlier `run.md` line stays out (map M4b, conceded).


- Correction 2026-12-03 after the leaf review (A's pick, one batch; slots/leaves-review-B.md, -C.md):
  - Item 4 binding: the key is the single `"log_path":` value across every `## Handoff` heading of the first prompt; 36 to 45 recorded forks open with an empty `## Handoff` block before the real one (B L1, C 4). Several values, or none: no binding.
  - Item 5 shell liveness: `inspectWorkerTranscript` keeps closing a launch on `completed` only (its callers `absent-child-proof.ts` and `recheck-completion.ts`, and `phase-advance-replays.test.ts`'s failed and killed variants, rely on it). `effort-evidence.ts` gets one launch-and-notice reader that takes the closing statuses as a parameter; `inspectWorkerTranscript` passes `completed`, the gate passes `completed`, `failed`, `killed`, `stopped` and also closes on a `TaskStop` tool result for the id (B L2, C 2). TaskStop result shape, observed in the handback-deny probe: tool_result JSON `{"message":"Successfully stopped task: <id> (<command>)","task_id":"<id>","task_type":"local_bash","command":...}`.
  - Item 7 context delivery: the obligation check runs `checkContextDelivery` on the worker's first prompt itself; a fail or a throw drops only the log obligation, never the open-shell one (B L3, C 1).
  - Item 8 timing: the SubagentStop decision follows the handback-offer wait (the first `waitForForkComplete`) and precedes `recordAgentStop` and the post-stop wait (B L4, C 3).
  - Item 1 log obligation: the log is resolved exactly as completion resolves it, reply first: `last_assistant_message` at the stop, `tool_input.message` at the gate, then the declared path, then `isStaleLog` (B L5).

### Standing design

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here: every test is the proof of a done-criterion or a red-first reproduction, and every refused case is red on main. Inputs are recorded hook payloads and transcripts already under `.claude/hooks/tests/fixtures` (subagent-stop-completion, fork-terminal-stop p10, and a two-heading fork transcript for the `## Handoff` binding) or synthetic payloads in the shape the charting probes recorded (issues/chart/worker-stop-truth/direct/payloads: a SubagentStop and a PreToolUse `SubagentHandback` payload). No paid or live run: the host behaviour the rule relies on was observed at charting (readiness `proofs`), and whether a given model complies after a refusal is not tested (it is the model's behaviour; the cap bounds it). Tests whose expectations the change makes false are changed with the reason stated. No machinery is built.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/posttool/subagentstop-skill.ts`: the refusal runs before `recordAgentStop`. The header line "Always exits 0: a stop hook never blocks the worker shutdown" changes to say it blocks once or twice per dispatch for a missing log. Warnings move from `console.log` to stderr so stdout holds only the JSON decision.
- A new PreToolUse hook file for `SubagentHandback` (name and folder open for the plan, beside the other pretool hooks) and its `.claude/settings.json` registration (matcher `SubagentHandback`, timeout 8). The existing PostToolUse `SubagentHandback` registration (`lifecycle-posttool.ts`) is unchanged.
- One shared module holding the binding, the obligation check and the refusal text, imported by both hooks (location open for the plan). One rule definition, two callers.
- `SkillDispatch` (`hook-state-core.ts`): one optional refusal counter; a test-and-set helper in `hook-state-tracking.ts` that increments it inside `mutateHookStateStrict` only below two and only on an unclaimed, uncompleted dispatch, returning whether it incremented.
- `effort-evidence.ts`: one launch-and-notice reader takes the closing statuses as a parameter. `inspectWorkerTranscript` calls it with `completed` only, so its verdicts and its callers (`absent-child-proof.ts`, `recheck-completion.ts`) and `phase-advance-replays.test.ts`'s failed and killed variants do not change. The gate calls it with `completed`, `failed`, `killed`, `stopped`, and also closes a shell on a `TaskStop` tool result for its id (shape recorded in the fork's correction). (A,B,C)
- `skill-completion.ts`: the log resolution is shared with the obligation check, not copied, and runs as completion runs it: the reply's `Log:` line first (`resolveSkillLogPath`; `last_assistant_message` at the stop, `tool_input.message` at the gate), then the declared path, through `resolveExistingSkillLogPath` and `isStaleLog`. Its behaviour does not change. (A,B)
- `context-delivery.ts` `checkContextDelivery`: the obligation check runs it on the worker's first prompt; a fail or a throw drops the log obligation only, never the open-shell one. (A,B,C)

States and consumers the change touches:
- A refused SubagentStop writes no ledger stop event. Consumers: `evaluateAgentStopOnMap` and the re-judge read the ledger; the next real stop is judged as the first. The lease refresh that follows `recordAgentStop` today also runs on the refused path (#865 criterion 4).
- The counter lives on the dispatch record. Consumers that copy or rebuild records (`preserveAttemptRecord`, replay, prune, `bindDispatchAgentInState`, `openDeclaredOutputWindow`): a retry record starts at zero. Open for the plan: list each copy path and prove it.
- Binding of an unbound fork: candidate dispatches as `running-dispatches.ts` `runningDispatches` lists them (same session, open, unbound, not inline), narrowed to the one whose `log_path` equals the single `"log_path":` value found across every `## Handoff` heading of the worker's first prompt, read from `agent_transcript_path` (SubagentStop) or the derived transcript path (`deriveAgentTranscriptPath`, PreToolUse). Many recorded forks open with an empty `## Handoff` block before the real one (e.g. `context-delivery/recordings/batch-slot/transcript.jsonl`, `composition-spine/recordings/design-compose-batch/dispatch-1/transcript.jsonl`); several values or none: no binding. (A,B,C)
- Handed-back is read the way the stop hook reads it today (`recorded.handback` comes from the ledger entry's handback); the pre-judge reads the same entry before writing. Open for the plan: whether `evaluateAgentStop` returns the handback or the hook reads the ledger entry directly.
- Shell launches are keyed on the launch result's task id (`launchResultTaskId`), the same id the ledger records from `tool_response.backgroundTaskId`.
- Timing: the SubagentStop decision follows the handback-offer wait (the first `waitForForkComplete`, which an unflushed transcript needs to judge `terminal`) and precedes `recordAgentStop` and the post-stop wait. A timed-out hook (8 s) allows the exit (today's path). (A,B,C)

Exclusions:
- No `run.md` or other skill prose change (Off route).
- A not-offered worker that ends with a plain reply while its own shell runs is not refused and gets no stall notice (decision item 9).
- `queueShellStallNotice` and the suspension path are unchanged; they are what a capped exit reaches.
- Nothing under `issues/`.
