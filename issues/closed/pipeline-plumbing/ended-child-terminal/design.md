# Design: ended-child-terminal

## Binding decisions, verbatim

### plumbing-rules (issues/chart/pipeline-plumbing/forks/plumbing-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q5 (#466): when does a harness-ended background child count as terminal?
- Q5 5a: in recovery replay (recheck-completion), a child whose ledger cannot prove terminal, retained or absent, is judged from its transcript; besides today's handback and end_turn endings, a final attributed assistant entry with no tool_use, stamped before the worker stop, with a non-null stop_reason other than end_turn, tool_use or pause_turn is failed-terminal and owes no handback; end_turn keeps the existing offered-child handback rule; live SubagentStop unchanged. Reason: the reported case is retained-branch and stop_sequence; structural exclusion covers any harness kill. Rejected 5b (wait for a real record): none exists and producing one is not agent-controllable. B dissent stands (broad stop-reason set).

- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Ownership here: Q5. Excluded: every other Taken item, owned by its own leaf in issue pipeline-plumbing.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 red on the base through the existing pruned-child replay and fork-terminal-stop tests that run recheck-completion against seeded hook state and transcripts.
- The child transcript fixture is hand-written in the reported shape (intake-tier: `stop_sequence` plus the thrash text); no raw child record exists on this machine. The leaf states that the exact host entry is unproven beyond the report.
- No model call.

## Leaf architecture

Owned surfaces: `.claude/hooks/scripts/recheck-completion.ts` (proveAbsentChildTerminal and the re-judge it feeds), `.claude/hooks/infrastructure/effort-evidence.ts` (inspectWorkerTranscript terminal shapes), `.claude/hooks/infrastructure/hook-state-tracking.ts` (evaluateAgentStopBefore: the retained-child branch consults the child judge when the ledger lacks a terminal stop, when a judge is supplied), `.claude/hooks/infrastructure/hook-state-core.ts` limited to extending `RecoveredChildProof.terminal` with a distinct failed-terminal value (A,B,C), and their tests.

State relied on: live SubagentStop calls evaluateAgentStopBefore without a child judge and must keep suspending; only replay supplies the judge. Open for the plan: whether the ended shape belongs in inspectWorkerTranscript (shared with worker effort evidence, where it must not count as a successful worker ending) or only in the child judge; the plan must keep worker terminal evidence unchanged. The recovered-child proof record must name the ended shape so residue reports show a failed child, not a success. The ended shape places no requirement on the entry's text; the non-empty-text requirement stays specific to the end_turn final-reply shape. (A,C) For retained children, reconcile the candidate transcript ending with the recorded child event order: a later start invalidates an earlier ending as recovery proof; the existing open-descendant and strictly-before-worker-stop checks stay. (A,B)

Exclusions: no text matching on harness messages; no age-based staleness; no TaskStop integration; no change to slot claims (slot-claim-liveness owns `hook-state-tracking.ts` slot functions; this leaf touches only evaluateAgentStopBefore). B's dissent (broad stop-reason set) stays recorded in the fork.
