# Recovery

## Question
Q1: When a first bring-up fails after `bringup.startedAt` is recorded, which recovery does launch use?
- Record the upload only after the real upload succeeds, so recoverGateClose can close the gate (A,C).
- Restore the locked D6 sequence: redeploy a proven placeholder, close the gate, rerun (B).

### Carries
- Lock: [emdash-cms](../../emdash-cms/CHART.md) line 75, D6 "recovery is placeholder redeploy, gate close, rerun".
- Related: [database-location](database-location.md), since a failed database create also lands in recovery.

## Findings
- `launch-core.ts:634` records `bringup.startedAt` before runBringUp. recoverGateClose (`:804-810`) refuses when bringup exists without a claim or verified import, so a failed first bring-up cannot close the gate (A,B,C).
- openGate halts ACCESS_GATE_ALREADY_OPEN on an open record (`access-gate.ts:181-185`), so a retry halts instead of leaking a second Access app (A spot-check, correcting C).
- Moving the marker after the upload leaves a crash window between the upload (`deploy-core.ts:2489`) and the marker. A crash there leaves a live unseeded Worker with no record, and closing the gate would expose setup (B rebuttal R2).
- Never close Access only because the local build failed. Record provider IDs and reuse them on rerun (B).

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Option: the locked D6 sequence (B; A agreed in the merge). Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R2, R4.

- Recovery after a bring-up that did not reach a verified import is: deploy a checked-in inert placeholder Worker under the same name, prove it is the serving version and that no setup or admin-creating route answers, prove no queued, in-flight or enabled automatic build can replace it, then close the gate through the existing recorded-ID `closeGate`, then rerun. An unproven step keeps Access in place. (A,B)
- `bringup` in launch.json stays as evidence. It is no longer the only sensor for closing: the decision reads the serving Worker and the build state. (A,B)
- Provider resources (D1, KV, R2, connection, trigger) are kept and reused on rerun. Rerun reconciles a claim that happened without its record (setup no longer at `start`) instead of halting. (B)
- Proof before handoff: P4 on a disposable Worker under a recorded grant. Pending.

- Operator 2026-10-18 Q7 "ok": the production trigger is deleted before Access closes, then the rerun recreates it after the gate proof. No proven trigger disable call exists, and delete is proven (emdash-cms S10). This replaces "connection, trigger ... kept" for the trigger only. (A; B live-leaves F2)

Rejected:
- Marker after upload (A,C earlier): a crash between upload and the write hides a live unclaimed Worker (B R2 earlier, merged O1).
- Account-read fast path, close when the script is absent (A): a queued build can still publish the Worker after close, and launch requires an existing Worker before the gate, so the case is not the common one (B R2).
- Keep Access and resume in place: changes D6 and needs a persisted gate credential contract (B).
