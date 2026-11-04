# Plan: receipt-one-write

One strict hook-state write per forked Skill receipt in `posttool-skill`: slot release (slot skills, every outcome), then bind or unbound-id stamp, then the `forked` stamp, then the held-stop drain only when the bind succeeded — inside one `mutateHookStateStrict`. The bind rule becomes one exported in-memory helper shared by `bindDispatchAgent`, the receipt write, and later leaf `lost-receipt-replay`.

Note for review (brief vs design): none — design matches brief. Open design question resolved at D3.

## Decisions

D1 — One exported writer `persistForkedSkillReceipt(windowKey, input, now)` in `.claude/hooks/infrastructure/hook-state-tracking.ts` runs one `mutateHookStateStrict` that does, in order: slot release when `input.slot` is set (`isSlotSkillName` + session + tool_use_id), bind attempt or unbound-id stamp, `forked: true` stamp (same monotonic rule as `stampDispatchForked`), held-stop drain keyed `hookSessionId ?? boundRecord.session_id` only when the bind bound. Returns `{ bind: BindResult | null, held: PendingSkillStop | null }`; `bind === null` is the never-attempted case (lease refused without admission proof, or no receipt session). On `rejected` it emits the same `dispatch-bind-rejected` WARN `bindDispatchAgent` emits today, after the mutation returns.

D2 — The bind rule is extracted verbatim into an exported pure-state helper `bindDispatchAgentInState(state, windowKey, binding, now): BindResult` holding today's `bindDispatchAgent` mutation body (prune, blueprint-mode record checks with `missing|claimed|identity-mismatch`, claimed-record replacement, in-place bind, record creation). `bindDispatchAgent` keeps its signature and contract as a thin `mutateHookStateStrict` wrapper plus its WARN. `posttool-skill` calls only `persistForkedSkillReceipt`; leaf `lost-receipt-replay` consumes `bindDispatchAgentInState` directly.

D3 — Resolves the design's open lease question. The lease check stays outside the hook-state write so lock order stays lease → hook-state: `main` computes `bindPermitted` before calling `persistForkedSkillReceipt` — non-lease-scoped: `true`; lease-scoped with session: `withLeaseOwner` runs `persistForkedSkillReceipt` inside the owner branch (bind attempted inside the one write, lease lock outermost), and on refusal the admission proof (`record.session_id === receiptSession && record.tool_use_id === toolUseId`, read once) chooses bind vs unbound; lease-scoped without session: `false`. No change to which session may bind.

D4 — `releaseSlotDispatch`, `stampDispatchForked`, `drainPendingStop` keep their signatures for all other callers. Their mutation bodies are extracted to state-mutation helpers `releaseSlotDispatchInState`, `stampDispatchForkedInState`, `drainPendingStopInState`; the public functions become one-write wrappers and the receipt writer composes the helpers. No behavior change inside any step (same prunes, same guard clauses, same `unbound` fields).

D5 — In `posttool-skill.ts` `main`: `asForkedReceipt` is computed before the release; the top-level release runs when `!(forkedReceipt && skill)` so non-fork replies, forked receipts of unknown skills, and every other path keep today's release coverage. The receipt branch passes `{ session_id: hookData.sessionId, tool_use_id: toolUseId, slot: isSlotSkillName(skillName) ? skillName : undefined, agent_id, task_id, skill: skillName, expected_pin, bind_permitted }`. The drain outcome handling after the write (ledger read, `noStartAfterStop`, `waitForForkComplete`, `completeDispatch`, `recordSuspendedStop`) is unchanged code, reading `result.held` instead of the `drainPendingStop` return.

D6 — A bound receipt drains the held stop inside the same mutation; the `recordSuspendedStop` write stays a second acquisition afterward, outside the write, unchanged. The drain's `sessionId` keeps today's `hookData.sessionId ?? bind.record.session_id ?? null` resolution.

D7 — Proof of the acquisition count instruments the real lock primitive, not timing: a fixture preload under `.claude/hooks/tests/harness/` wraps `require('node:fs').writeFileSync` and appends to a count file only when a `flag: 'wx'` create on the `.hook-state.json.lock` path succeeds (the O_EXCL acquisition in `acquireLock`). The spawned hook runs with `bun --preload <fixture>`. Verified locally: a CJS `require('node:fs')` patch is visible inside ESM `import * as fs from 'fs'` under bun 1.4.4. Reads (`readHookState`) take no lock, so reads inside the receipt path do not count.

## Read-first paths

- `.claude/hooks/posttool/posttool-skill.ts` — forked-receipt branch being folded.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindDispatchAgent` (:746), `releaseSlotDispatch` (:712), `stampDispatchForked` (:1240), `drainPendingStop` (:1687), `holdPendingStop` (:1644), `recordSuspendedStop` (:1636), `noStartAfterStop` (:1626).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `acquireLock` (:746, the `flag:'wx'` create the count instruments), `mutateHookStateStrict` (:1017), `PendingSkillStop` (:556).
- `.claude/hooks/infrastructure/session-lease.ts` — `withLeaseOwner`, `isLeaseScoped`, lock-order note (lease → hook-state).
- `.claude/hooks/infrastructure/hook-state.ts` — export surface; add `persistForkedSkillReceipt`, `bindDispatchAgentInState`.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — receipt/spawn harness shape, `runPosttoolReceipt`, seed/lease patterns.
- `.claude/hooks/tests/stop-excluded-worker.test.ts` — lease-refused + unbound-id outcome precedent.
- `.claude/hooks/tests/slot-dispatch.test.ts` — slot claim/release spawned coverage.
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — drain/suspended-stop coverage.

## Interfaces

```ts
export function bindDispatchAgentInState(
  state: HookStateData, windowKey: string,
  binding: { agent_id: string; task_id?: string; session_id?: string; skill?: string; tool_use_id?: string; expected_pin?: ExpectedPin },
  now: number
): BindResult;

export function persistForkedSkillReceipt(
  windowKey: string,
  input: {
    agent_id: string; task_id?: string;
    session_id?: string;         // receipt session
    skill?: string;              // invoked skill name
    tool_use_id?: string;
    expected_pin?: ExpectedPin;
    slot?: string;               // set when invoked skill is a slot skill
    bind_permitted: boolean;     // D3
  },
  now?: number
): { bind: BindResult | null; held: PendingSkillStop | null };
```

Existing test files keep importing `bindDispatchAgent`, `stampDispatchForked`, `drainPendingStop`, `releaseSlotDispatch` — signatures unchanged.

## Waves

Serial-solo: every wave holds one unit.

### Wave 1 — U1: shared bind helper and one-write receipt function

Owns:
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — extract `bindDispatchAgentInState`; add `releaseSlotDispatchInState`, `stampDispatchForkedInState`, `drainPendingStopInState`; re-point `bindDispatchAgent`, `releaseSlotDispatch`, `stampDispatchForked`, `drainPendingStop` to the helpers; add `persistForkedSkillReceipt`.
- `.claude/hooks/infrastructure/hook-state.ts` — export the two new functions.

Shared test resource: none.
Must land first: none.

### Wave 2 — U2: posttool receipt branch fold

Owns:
- `.claude/hooks/posttool/posttool-skill.ts` — D5 restructure of the forked-receipt branch.

Shared test resource: none.
Must land first: U1 (imports the new function).

## Criterion proofs

Runner rule for all new cases: `bun test --isolate ./.claude/hooks/tests/receipt-one-write.test.ts` (also exercises `harness/receipt-lock-count-preload.ts`). Baseline: `bun run framework:verify:cheap`. New fixture preload counts only successful O_EXCL lock creates inside the spawned hook, so the count is the number of `mutateHookStateStrict` acquisitions.

### Criterion 1 — one lock acquisition per receipt, before any held-stop completion

Proof: new file `.claude/hooks/tests/receipt-one-write.test.ts` drives the real hook via `spawnSync('bun', ['--preload', PRELOAD, HOOK_PATH])` and asserts the acquisition count per case. All write coverage: new file `.claude/hooks/tests/receipt-one-write.test.ts` plus fixture `.claude/hooks/tests/harness/receipt-lock-count-preload.ts`.

| Case | Seed | Receipt | Acquisitions today | After |
|---|---|---|---|---|
| S1 slot bound | slot claim + direct-mode record; lease owned by session | `forked` | release+bind+stamp+drain = 4 | 1 |
| S2 slot refused bind | slot claim + claimed blueprint-mode record; lease owned | `forked` | release+bind+stamp = 3 | 1 |
| S3 slot lease-refused, admission proof | slot claim + record with matching session+tool_use_id; lease owned by other | `forked` | release+read+bind+stamp+drain = 4 | 1 |
| S4 slot lease-refused, no proof | slot claim + record with mismatched tool_use_id; lease owned by other | `forked` | release+read+stamp = 2 | 1 |
| N1 non-slot bound | unclaimed blueprint record; lease owned by session | `forked` | bind+stamp+drain = 3 | 1 |
| N2 non-slot refused bind | claimed blueprint record; lease owned | `forked` | bind+stamp = 2 | 1 |
| N3 non-slot lease-refused, admission proof | record with matching session+tool_use_id; lease owned by other | `forked` | read+bind+stamp+drain = 3 | 1 |
| N4 non-slot lease-refused, no proof | record with mismatched tool_use_id; lease owned by other | `forked` | read+stamp = 1 | 1 |
| N5 non-slot non-lease bound | positional-arg skill, no handoff | `forked` | bind+stamp+drain = 3 | 1 |
| D6 drain-inside-write | non-slot bound + held suspended stop | `forked` | bind+stamp+drain+suspended = 4 | 2 (receipt + `recordSuspendedStop`) |

Observation: count file written by the preload (state before = today's per-case count, after = 1; D6 = 2 proves the drain folded in — a separate drain write would read 3). Command: `akrogon run-check --name receipt-one-write -- bun test --isolate ./.claude/hooks/tests/receipt-one-write.test.ts`. Size: seconds. Rerun trigger: any edit to `posttool-skill.ts`, `hook-state-tracking.ts` receipt/bind/release/drain code, or `session-lease.ts`. Red at base, recorded run `check-receipt-one-write-1793649372508-4126396.log`: every count assertion fails with Received 4/3/4/2/3/2/3/3/4 against Expected 1 (D6 Expected 2); N4 passes (already one write, outcome parity guard).

Condition trace for D1/D5 decisions (per plan rule) — each violating edit applied to today's code, run, and reverted:
- D1 releases the slot on every bind outcome — violating edit: top-level `releaseSlotDispatch` skipped when a forked receipt is present → red: `slot released even unbound` in S4 (claim survives the refusal).
- D1 stamps `unbound_agent_id`/`unbound_task_id` on a rejected bind — violating edit: `stampDispatchForked` called without ids in the rejected branch → red: `real ids kept for a later stop` in S2, `unbound_agent_id` in N2.
- D1 stamps unbound ids on lease refusal without proof — violating edit: ids dropped in the lease-refused branch → red: `unbound_agent_id` assertions in S4 and N4.
- D1 drains only when bound — violating edit: drain keyed on `bind !== null` → red: `refused bind never drains` in N2 (held stop consumed).
- D3 lease fold — violating edit: `bind_permitted` ignored on lease refusal → N4's `agent_id` absent assertion goes red (a bind would write it). The fold itself is an ordering decision: `withLeaseOwner` wraps the write so lease lock stays outermost; wrong order is unreachable because the receipt function only acquires the hook-state lock inside the callback it is handed.
- Atomicity (release must precede bind inside the write; no prune between them) — not observable through the lock; ordering lives inside one mutation callback and intermediates never persist. Traced, not tested.
- `forked:false` non-fork path untouched — D5 keeps it in `main`, not the receipt function; covered by existing `stop-excluded-worker` test.

### Criterion 2 — end-state parity per outcome

- Bound (slot + non-slot): `agent_id`, `forked: true`, `task_id` when supplied, `expected_pin`/`session_id`/`tool_use_id` kept — covered by `subagent-stop-completion.test.ts` 2a (bound) and by S1/N1 record assertions (new).
- Refused bind / lease-refused-no-proof: `unbound_agent_id`, `unbound_task_id`, `forked: true`, no `agent_id` — new S2/S4/N2/N4 record assertions; unbound-id precedent already green in `stop-excluded-worker.test.ts` `lease-refused receipt stashes real unbound ids`.
- Slot released on every outcome: `slot_dispatches[sess:SLOT]` absent — new S1–S4 assertions; existing `slot-dispatch.test.ts` `posttool releases the call's claim on the forked-receipt path` guards the no-record shape.
- Held stop drained only when bound: new S4-held/N2-held assertions (`pending_skill_stops` entry survives); bound drain covered by existing `subagent-stop-completion.test.ts` 2c and `fork-terminal-stop.test.ts` drain cases.

Command: `bun test --isolate ./.claude/hooks/tests/receipt-one-write.test.ts` plus `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts ./.claude/hooks/tests/stop-excluded-worker.test.ts`. Size: minutes. Rerun: same touched files.

### Criterion 3 — behavior around the write unchanged

- Held terminal stop not superseded → completes bound dispatch: `subagent-stop-completion.test.ts` 2c; `fork-terminal-stop.test.ts` `drain: a held terminal stop completes with the same handback report`.
- Held suspended/superseded stop → `suspended_stop` recorded: `fork-terminal-stop.test.ts` `drain: a held waiting stop leaves the record open`, `drain: a resumed worker stays open`.
- Non-fork reply → `forked: false`, no drain: `stop-excluded-worker.test.ts` `posttool stamps forked on receipt and false on plain results`.
- Cheap gate: `akrogon run-check --name cheap -- sh -c 'flock ... bun run framework:verify:cheap'` (the configured `cheap` check).

Command: the three test files above plus `checks.cheap`. Size: minutes. Rerun: touched files.

## Docs

No agent or human doc is affected: `parallel.md` documents operator-facing slot behavior only; `run-excluded-worker-proof.ts` calls `bindDispatchAgent`, whose contract is unchanged; no doc describes the internal write count.

## Env

`state.yaml env_names` is empty; `akrogon status` shows no `Missing:` lines. No credential blockers.

## Commits

1. Test commit (before product code): `.claude/hooks/tests/receipt-one-write.test.ts`, `.claude/hooks/tests/harness/receipt-lock-count-preload.ts` — trailer lines: `Test-Change: .claude/hooks/tests/receipt-one-write.test.ts` and `Test-Change: .claude/hooks/tests/harness/receipt-lock-count-preload.ts`.
2. Product commits: U1 then U2.

## Implementation notes

- 2026-11-02 check.repair F1: keep pruning outside the shared in-memory bind helper and run caller pruning after binding, preserving expired-record selection, as required by design's leaf architecture line “No prune runs before the bind writes the agent id.”
