# Brief: outcome-delivery

## What
Every skill completion tells the orchestrator what happened, and then the log-read enforcement goes:
- The completion result the orchestrator receives states the outcome. For every outcome other than success it also states the failure code, the file and field where the failure names one, and the log path. This holds for success, ordinary FAILED with residue, PARTIAL with residue, HALT, a gate failure, a deliverable verification failure, and a run that ended without writing its log. Today the background notice builder in `.claude/hooks/posttool/skill-completion.ts` prints "complete" for all of these except a deliverable verification failure, and foreground dispatches get only a "read the log" notice.
- Once that is shown, the `pending-log-read` rule goes: the five-call block, the three-call warning, the per-log counter and its increments in the read and write hooks, the pending-log state, and the read acknowledgment whose only effect is to suppress re-registration. The replay scripts' calls that delete pending-log state before each stage go with it.
- The orchestrator documents that describe the log-read gate describe the result notice instead.
new-rules-pilot depends on this leaf: its one failure path reports the code, file, field and log path this leaf delivers.

## Why
The orchestrator is warned after three tool calls and blocked after five unless it reads the run log, because the notice does not carry the result. Agents spend calls reading logs to learn what the notice could have said, and a blocked or failed run is announced as "complete". Check retirement 4.1 removes the block, warning and counter once full delivery is proven on every failure kind.

## Done-criteria
1. For each completion kind (success, ordinary FAILED with residue, PARTIAL with residue, HALT, gate failure, deliverable verification failure, and a run that ended without its log), on both background and foreground dispatches, the orchestrator receives one result stating the outcome. For every kind other than success it also states the failure code, the file and field where the failure names them, and the log path, or that no log exists. No failure kind is reported as complete.
2. After a completion, the orchestrator can make any number of tool calls, including another Skill call, without reading the log, and is neither warned nor refused for not reading it. Every other check keeps its behavior. (B) No pending-log entry, counter or read acknowledgment is written to hook state.
3. Hook state written before this change, holding pending-log entries or read acknowledgments, loads without error and those keys have no effect.
4. No code reads or writes the removed state, including the replay and stage-recording scripts that clear it before each stage today.
5. The orchestrator documents name the result notice as the way a completion is reported, and none still requires a log read before the next Skill call.
