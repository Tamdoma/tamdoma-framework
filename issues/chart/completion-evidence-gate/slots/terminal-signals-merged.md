# Fork notes merged: terminal-signals (A, B), 2026-10-19, framework c71f316ec

Sources: [A](terminal-signals-A.md), [B](terminal-signals-B.md).

## Q1 legacy background Bash (#303)

- 1a (A,B): a legacy background Bash launch counts closed when a host notice entry for it is in the worker's own transcript: `type: user`, `isMeta: true`, `origin.kind: task-notification`, `origin.producer: session-task`, same agentId and sessionId, `<tool-use-id>` equal to the launch's tool_use id (task id matched too when the receipt has one, B), placed after the launch and before the successful handback result. The transcript must still end on the worker's own successful handback (A,B). Agent launches stay refused (A,B, p12). Cost: one more host-internal format read.
- Differ, statuses: A accepts `completed`, `failed` and `killed` (shell no longer running; same as the live rule, which only refuses a shell listed `running`); B accepts `completed` only and asks whether failed/killed support is wanted (B Q4). Both: `blocked` never counts.
- Rejected (A,B): keep refusing every legacy launch (p10 shows the evidence exists; #303 would need a 284-page rerun); DONE log, elapsed time, task absence or worker text as closure.
- Evidence: p10 fork lines 16, 17, 26, 33-34 (A,B, recorded 2026-10-17); binary notice template `completed|failed|killed|blocked` (A); terminal-evidence R1 and p12 (A,B); `inspectWorkerTranscript`, `legacyTerminalEvidence` (A,B).
- Pitfalls: quoted or model-written XML clears a launch, removed by host-entry provenance plus exact id correlation (A,B); notice after the handback repairs an earlier ending, removed by order through the handback (A,B); shell closure read as skill success, removed by keeping every completer gate (B).
- Refusal hint (A only): a legacy record that can never replay (an Agent launch) should say replay cannot resolve it, so the printed command is not a dead end.

## Q2 handback obligation (#305)

- Agreed (A,B): mode plus env do not decide the offer; the binary computes the offer `ro` from opt-in, not useExactTools, no structured output, a handback tool present, `YPs` (auto plus flag) and auto mode, and writes the reminder when `ro` holds or a countermand when an earlier reminder no longer holds (B F6, A `eIs`). A missing call or plain end_turn alone never proves no offer (A,B). An unreadable or incomplete transcript is unknown and keeps the stop suspended (A,B).
- 2a (A): the obligation is the latest host marker in the worker's transcript: offer reminder (or, B, an exposed SubagentHandback definition in a `deferred_tools_delta`) means owed; countermand or neither means not owed; mode is no longer an input, since the host offers only in auto mode. Cost: depends on the host keeping the reminder in the transcript.
- 2b (B): three states, required / not required / unknown, where "not required" needs a host countermand or a proven complete reconstruction of the exposed tool surface; absence of any marker is unknown. Cost: the #305 attempts likely stay unresolved, since they carry no marker (intake).
- Both: when not owed, use the existing no-handback rule (own shells clear, own children terminal before the stop, no later start, complete transcript ending on the stop's last assistant message, which feeds HALT and failed checks) (A,B). One resolved decision for live stop, held drain and replay (A,B).
- Rejected (A,B): require handback for every auto worker or force the env flag; let unknown pass on a DONE log; infer absence from `api-request-shape` tool lists (B F7). Rejected (A): drop the handback requirement entirely, because p6 row 16 shows an offered worker stopping before its handback and being re-prompted.
- Evidence: binary `CC`/`ro`, `dpt`, `YPs`, `eIs`, `XPs`, `JPs` (A,B); p6/p10/p12 reminder and delta rows (A,B); p11 default mode, no marker (A,B); `evaluateAgentStopBefore`, `replaySuspended`, `recordHandback` (A,B).
- Pitfalls: offer state from a later resume applied to an earlier stop, removed because only a latest stop with no later start is ever judged terminal (A) or by judging at the stop boundary (B); host stops writing the reminder, so every run reads as not offered (A, cost of 2a).
- Open (B Q5, Q6): the #305 consumer transcripts were not readable here (A: auto-mode classifier refused the folder); should acceptance recover those two attempts or establish behavior for future workers.

## Q3 split and proof

- Agreed (A,B): two leaves, one per report, sharing the one terminal rule; proof replays committed recordings through the real replay CLI and the existing fork-terminal-stop suite, no new runner (B F11); synthetic negatives labelled (A,B).
- Differ: B lands them serially because both touch transcript inspection and replay; A runs them in parallel (file overlap does not order work).
- Differ: proof of the auto not-offered case. A first proposed one fresh Haiku auto-mode fork under an operator grant; B requires a real auto no-handback recording (incident or fresh under grant) for a claim that #305 is fixed, and p11 plus synthetic otherwise.
- B negatives for leaf 1: wrong worker, session or tool id, missing notice, notice after handback, spoofed notice, a second open shell, failed handback, later worker activity, repeated replay completing once, p12 Agent refusal kept.
