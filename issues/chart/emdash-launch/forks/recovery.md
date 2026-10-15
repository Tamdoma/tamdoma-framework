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
