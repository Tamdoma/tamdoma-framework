# Design: batch-lane-trace

## Binding decisions, verbatim

### Chart destination (batch-and-bash-lane CHART.md)
The batch lane runs one same-HEAD trace in a fixture consumer at the pinned slot tier: prep, 5 slots, finalize, a failing gate, a one-unit repair, a passing gate.

### Q17 helper-language
Operator 2026-09-26: "17a". Taken: port the three helpers to one TypeScript module under bun, contract kept, sidecar kept in the port, fixtures cover write-batch, dev-extract-batch and design-variant-batch.

### Q18 completion-authority
Operator 2026-09-26: "18a". Taken: three signals; every repairs_with gate writes the existing repairs envelope at its terminal verdict, bound to its run, empty only on acceptance; orchestrator and finalize instructions rewritten.

### Operator constraints
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing." The trace runs on the subscription through `claude -p`. It never calls the paid API.
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- Q19 "19a", Q20 "20a": no guard change.
- Satellite content and the combined C1/C2/C3 rollout acceptance: satellite-network-simplify and phase-completion.
- Phase-advance correlation under concurrency: phase-completion.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. This leaf exercises a flow end to end with a real invocation and leaves an artifact (the receipt), judged by the checker's exit code. No mocked sessions: the receipt comes from real subscription sessions. The checker's negative cases use fixture receipts.

## Leaf architecture
- Owned: `run-batch-lane-trace.ts`, `check-batch-lane-trace.ts`, their fixtures and tests, a package.json script to run the checker on a receipt, and (B) the session trace module (section Session trace module) extracted from `run-slot-scratch.ts` (:14-18 hardcode slot 1 and a handoff, :58 is a private main) with `run-slot-scratch.ts` and `check-slot-scratch-run.ts` updated to use it.
- Reuse (B): the transcript identity checks in check-slot-scratch-run.ts:75-107 are the model for criterion 4. Import through the helper, do not copy.
- Fault (B): a deterministic mutation of one generated artifact after a clean gate baseline, not a seeded input, because a writer may correct a seeded flaw.
- Revision (A): the trace refuses a dirty tree, so the committed HEAD is the source identity. No tree hashing.
- The trace is not added to framework:verify:core, because it needs live sessions. The checker's fixture tests are.
- Dependencies: blocked by batch-lane-module and gate-repairs.

## Session trace module
Added 2026-09-26 from satellite-network-simplify (B check), operator "Approved".

```ts
// .claude/workflow/scripts/lib/session-trace.ts
export interface SkillLaunch { consumer: string; prompt: string; model: string; effort: string }
export interface SkillDispatchRecord {
  session_id: string; skill: string; handoff_path: string; tool_use_id: string; agent_id: string;
  child_transcript_path: string; dispatched_at: string; stopped_at: string;
}
export interface SessionRecord { argv: string[]; cwd: string; session_id: string; dispatches: SkillDispatchRecord[] }
export async function launchSkillSession(launch: SkillLaunch): Promise<SessionRecord>;
// one `claude -p` session with hook capture on; one record per captured Skill dispatch (run-slot-scratch.ts:70-120 generalized)
export interface TierCheck { pass: boolean; failure: string | null }
export function checkChildTier(record: SkillDispatchRecord, transcriptPath: string, expected: { model: string; effort: string }): TierCheck;
// moved from check-slot-scratch-run.ts:75-107: transcript belongs to the record's session and agent, every assistant entry at the expected model and effort
export interface GateRecord { gate_handoff_id: string; repairs_path: string; repairs_sha256: string; repair_unit_ids: string[]; accepted: boolean }
export interface TraceReceipt<E> {
  label: 'live' | 'fixture';
  source_revision: string;
  sessions: SessionRecord[];
  gates: GateRecord[];
  extension: E;          // the consuming trace's own records; batch-lane-trace uses its slot-overlap events here
}
```

- run-slot-scratch.ts, check-slot-scratch-run.ts, the batch-lane trace and the C1 satellite live replay all launch and check through this module. A consumer adds records only through `extension`.
