# Design: pruned-child-terminal

## Binding decisions, verbatim

### Progression (issues/chart/progression-evidence/forks/progression.md, `## Taken`; A's autopilot picks, not operator words)

**Q1 (A's pick, A,B agree).** The replay recovers the child's stop from its own transcript, then applies the live stop obligations. Terminal shape: the last attributed entry is the correlated successful SubagentHandback result, or an assistant entry with `stop_reason: end_turn`, non-empty text and no `tool_use` block; anything else (tool-pending, killed, missing `end_turn`) refuses. Obligations as `evaluateAgentStopBefore`: offer evidence known (unknown refuses); offered requires a successful handback anywhere in the child's run before the terminal entry; not offered requires none; no open launch, with background Bash notices closing against the selected terminal entry; terminal stamp strictly before the worker stop; transcript hash kept. `RecoveredChildProof.handback_timestamp` keeps its key and means the accepted terminal entry's stamp; a new `terminal: 'handback' | 'final-reply'` key records the shape. Live `lastEntryClosesRun` and worker-level `legacyTerminalEvidence` unchanged. Rejected: handback-only replay (rejects valid runs); any last assistant text or an earlier end_turn (accepts killed or resumed runs); end_turn overriding an offered handback (contradicts live rule); inventing a stop or editing the ledger (forges evidence).

- Supersedes, by new intake #424, the handback-only clause of issues/closed/pruned-child-recovery/pruned-child-replay/design.md Q1 1a ("Cost: children with nested background Agents or no handback are not recovered"). Its other decisions stay: the replay never writes `agent_lifecycle` and never rewrites the suspended stop (Q3 3a), retained ledger entries stay authoritative (Q2 2a), every line must parse, untimed metadata records do not refuse, and test `C2e: a missing child still reads child-not-terminal (locked exclusion)` stays unchanged.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q2-Q5 (owned by verify-fail-blocks, worker-identity-replace, unrun-checkpoint-skip, analytics-record-update).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: proof is the hooks suite's own tests at the real boundary, `recheck-completion.ts` driven in-process or through the existing sandbox harness (`.claude/hooks/tests/harness/spec-sandbox-preload.ts`), as `.claude/hooks/tests/pruned-child-replay.test.ts` does today. Child transcripts are hand-written JSONL in the shape of the committed `.claude/hooks/tests/fixtures/fork-terminal-stop/` transcripts; each criterion-3 refusal is a consequential negative written at charting. The bug fix shows the criterion-1 test failing before the change. A deliberate break (accepting a final reply that carries a `tool_use` block) must turn a criterion-3 test red. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/hooks/infrastructure/effort-evidence.ts` (`inspectWorkerTranscript` terminal detection), `.claude/hooks/scripts/recheck-completion.ts` (`proveAbsentChildTerminal`), `.claude/hooks/infrastructure/hook-state-core.ts` (`RecoveredChildProof` gains `terminal: 'handback' | 'final-reply'`; `handback_timestamp` keeps its key and means the accepted terminal entry's stamp), their tests.

- `inspectWorkerTranscript` returns the accepted terminal entry (shape, index, timestamp) instead of only `handbackMessage`; background Bash notices close when placed after the launch and before that terminal entry. Its other consumer, `legacyTerminalEvidence` in `recheck-completion.ts`, still requires the worker's own handback because it returns the handback report; it reads the handback shape only and its behavior is unchanged.
- Offer obligation: `resolveHandbackOffer` on the child transcript; offered requires a successful SubagentHandback result (`isSuccessfulHandbackResult` correlated to its call by `isHandbackResult`) that is the terminal entry itself or sits at any earlier index before a final-reply terminal entry; `end_turn` is required only of the final-reply shape, since the handback call carries `stop_reason: null` (as in `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p6-child.jsonl`) (B leaf review F1), mirroring `recordHandback`'s ledger receipt read by `evaluateAgentStopBefore`.
- Consumers of the proof: the effort-evidence record the replay writes (`recovered_children`). Open for the plan: whether any reader of `recovered_children` interprets `handback_timestamp` as a handback call specifically.
- Unchanged: live `lastEntryClosesRun` and `buildForkEvidence`, `evaluateAgentStopBefore`, the retained-ledger path.
