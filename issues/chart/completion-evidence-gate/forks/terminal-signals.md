# Terminal signals

## Question

Q1 (#303): A record made before the lifecycle ledger existed replays only when its worker transcript has no background launch and ends on a successful handback. What, if anything, should let a background Bash launch count as closed in that replay, and what stays refused?

Q2 (#305): In auto mode the terminal-stop rule requires a recorded handback. Claude Code does not offer SubagentHandback to every auto-mode worker. What should decide whether a given worker owes a handback, and what happens when that cannot be read?

Q3: How does the work split into leaves, and how is each part proven given the recordings that exist?

### Carries

- Lock, dispatch-records [terminal-evidence](../../dispatch-records/forks/terminal-evidence.md) Taken (A's autopilot pick, 2026-10-17): one terminal-stop rule `evaluateAgentStopBefore` shared by the stop handler, the held-stop drain and the replay; legacy replay refuses any background launch (amendment R1, from probe p12 where a handback preceded a resumed Agent child's stop); no cascade from child to parent; elapsed time, log arrival and absence from `background_tasks` are never terminal authority.
- Lock, agent-latitude check-retirement 2a, operator 2026-10-16: "the operator decides every change to what blocks; nothing changes by itself". A confirmed block on valid work is a review trigger; protection checks are kept while a known-bad case is still refused.
- Effort mismatch stays refused.
- Opening map C4 and B rebuttal R2: [map-merged](../../satellite-audit-blockers/slots/map-merged.md), [map-rebuttal-B](../../satellite-audit-blockers/slots/map-rebuttal-B.md).
- Operator autopilot words, verbatim in [INTAKE.md](../INTAKE.md) `## Source: operator 2026-10-19 autopilot`.

## Findings

See [INTAKE.md](../INTAKE.md) `## Agent findings`. Peer exchange: [A](../slots/terminal-signals-A.md), [B](../slots/terminal-signals-B.md), [merged](../slots/terminal-signals-merged.md), [B rebuttal](../slots/terminal-signals-rebuttal-B.md).

- Research Q1: better-than-training, p10 fork transcript lines 16, 17, 26, 33-34 (recorded 2026-10-17, read 2026-10-19): host notice entry with `origin.kind: task-notification`, `producer: session-task`, matching tool-use id and `completed` before the handback call. Changed: made a narrow acceptance provable from a real recording.
- Research Q2: better-than-training, Claude Code 2.1.303 binary `CC`/`ro`, `dpt`, `YPs`, `eIs`, `XPs`, `JPs` and probes p6/p10/p12/p11 (read 2026-10-19): the host writes the offer reminder iff it offers, a countermand when an offer is withdrawn, and `[handback-send-enforce]` when an offered worker stops without handing back. Changed: the obligation became a question of host evidence, not mode.
- Research Q3: standing-design recorded-output rule; existing `.claude/hooks/tests/fork-terminal-stop.test.ts` (B F11). Changed: proof by committed recordings, no fresh call.

## Taken

2026-10-19, A's pick in autopilot (not an operator answer): `1a 2a 3a`, after the merge and B's rebuttal.

Q1 (1a): a pre-ledger replay counts a background Bash launch closed only when the worker's own transcript holds a host notice for it: a `user` entry with `isMeta: true`, `origin.kind: task-notification`, `origin.producer: session-task`, the selected worker's agentId and sessionId, `<tool-use-id>` equal to the launch's tool_use id (and task id equal when the launch result records one), `<status>completed</status>`, placed after the launch and before the worker's final SubagentHandback call, whose successful result still ends the attributed transcript. Any other status, a notice after the handback call, an uncorrelated or non-host notice, or any async Agent launch keeps the record unresolved (A,B; completed-only and call ordering from B X2, X3). Reason: p10 proves the evidence exists, and #303 otherwise needs a 284-page rerun. Rejected: failed/killed acceptance (1b, no recording; B), keep refusing (1c, a demonstrated false block), DONE log, elapsed time or worker text as closure. This amends terminal-evidence R1 for completed Bash notices only; the R1 Agent exclusion stands.

Q2 (2a): a worker owes a handback exactly when its transcript holds host offer evidence whose latest state is offered: an `isMeta` user entry beginning `<system-reminder>` + newline + `Your final report is delivered through SubagentHandback`, a `deferred_tools_delta` attachment adding SubagentHandback, an `isMeta` user entry beginning `[handback-send-enforce]`, or a SubagentHandback tool_use by the worker; a later `isMeta` entry beginning `<system-reminder>` + newline + `SubagentHandback is not available in this run` withdraws an earlier offer. Permission mode stops being an input to the obligation. A transcript that is missing, has an unparseable line, or fails attribution makes the obligation unknown: the stop stays suspended and the replay reports it unresolved. When not owed, the existing no-handback rule applies (own shells clear, own children terminal before the stop, no later start, transcript ending on the stop's last assistant message, which feeds HALT and failed checks). One resolution serves the stop handler, the held-stop drain and `replaySuspended`. Reason: the host itself records its offer in the transcript, so this removes the mode proxy that caused #305, and p11 proves the not-offered branch from a real recording. Rejected: three states with countermand-only negatives (2b, B; #305 stays blocked), drop the requirement (2c; p6 row 16), force the env flag, DONE-log acceptance, inferring absence from `api-request-shape`.
Standing dissent (B X1): a complete well-formed transcript does not prove a complete offer history, so absence should be unknown. Cost of 2a accepted by A: an offered run whose every offer signal was lost would complete at its first stop; four independent host signals and the unparseable-line rule bound it.

Q3 (3a): one issue `completion-evidence-gate` with parallel leaves `legacy-shell-notice` (#303) and `handback-offer-evidence` (#305), both identities in both leaves' `sources`. Proof uses committed recordings (p10, p12 for leaf 1; p6, p10, p11, p12 for leaf 2) through the real stop handler, drain and replay CLI and the existing fork-terminal-stop suite, with hand-written negatives labelled synthetic. No live run, no grant. Rejected: serial landing (3b; file overlap is not a dependency, the merge rebase and checks integrate the second landing, B X4 accepts this).
