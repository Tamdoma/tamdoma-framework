# Design: legacy-shell-notice

## Binding decisions, verbatim

### terminal-signals (forks/terminal-signals.md), A's autopilot pick 2026-10-19, not an operator answer

Q1 (1a): a pre-ledger replay counts a background Bash launch closed only when the worker's own transcript holds a host notice for it: a `user` entry with `isMeta: true`, `origin.kind: task-notification`, `origin.producer: session-task`, the selected worker's agentId and sessionId, `<tool-use-id>` equal to the launch's tool_use id (and task id equal when the launch result records one), `<status>completed</status>`, placed after the launch and before the worker's final SubagentHandback call, whose successful result still ends the attributed transcript. Any other status, a notice after the handback call, an uncorrelated or non-host notice, or any async Agent launch keeps the record unresolved (A,B; completed-only and call ordering from B X2, X3). Reason: p10 proves the evidence exists, and #303 otherwise needs a 284-page rerun. Rejected: failed/killed acceptance (1b, no recording; B), keep refusing (1c, a demonstrated false block), DONE log, elapsed time or worker text as closure. This amends terminal-evidence R1 for completed Bash notices only; the R1 Agent exclusion stands.

Q3 (3a): one issue `completion-evidence-gate` with parallel leaves `legacy-shell-notice` (#303) and `handback-offer-evidence` (#305), both identities in both leaves' `sources`. Proof uses committed recordings (p10, p12 for leaf 1; p6, p10, p11, p12 for leaf 2) through the real stop handler, drain and replay CLI and the existing fork-terminal-stop suite, with hand-written negatives labelled synthetic. No live run, no grant. Rejected: serial landing (3b; file overlap is not a dependency, the merge rebase and checks integrate the second landing, B X4 accepts this).

Excluded here: Q2 (handback obligation), owned by `handback-offer-evidence`.

Carried lock, dispatch-records terminal-evidence Taken and amendment R1 (A's autopilot pick 2026-10-17): one terminal-stop rule shared by the stop handler, held-stop drain and replay; elapsed time, log arrival and absence from `background_tasks` are never terminal authority; the legacy Agent-launch refusal stands.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: the model and host stage is replayed from the recordings already committed under `.claude/hooks/tests/fixtures/fork-terminal-stop/`, unchanged; the replay CLI, completer and checks run real on the current head. Hand-written negatives are allowed and labelled synthetic, kept apart from recordings. The bug fix shows criterion 1 failing on the base commit and passing after. No new runner: the existing `.claude/hooks/tests/fork-terminal-stop.test.ts` fixtures and test runner carry the cases. No live model run.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/effort-evidence.ts` `inspectWorkerTranscript` and `.claude/hooks/scripts/recheck-completion.ts` `legacyTerminalEvidence`, plus their tests.

- `inspectWorkerTranscript` today returns every background Agent and Bash launch and the first successful handback message. After this leaf a background Bash launch is omitted from `launches` only when the closing notice in Q1 exists. Consumer relying on it: `legacyTerminalEvidence` (only caller; check with a search at plan time).
- Host notice shape, from p10 line 26: `type: user`, `isMeta: true`, `origin: {kind: task-notification, producer: session-task}`, `agentId`, `sessionId`, string `message.content` containing `<task-notification>`, `<task-id>`, `<tool-use-id>`, `<status>`.
- Ordering is by transcript line position: launch, then notice, then the worker's final SubagentHandback tool_use, then its successful result.
- Excluded: the ledger path (`ledgerRefusal`, `replaySuspended`, `evaluateAgentStopBefore`), owned by `handback-offer-evidence` for the handback obligation and otherwise unchanged; `advance-phase.ts` hint wording (chart Off route).
- The task id the launch's tool result records (p10 line 17) must equal the notice's `<task-id>` when present (binding, Q1) (A,B). Open for the plan: how that task id is read from the result.
