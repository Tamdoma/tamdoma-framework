# Design: launch-recovery

## Binding decisions, verbatim

### Recovery
Verbatim from [recovery](../../../../chart/emdash-launch/forks/recovery.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Option: the locked D6 sequence (B; A agreed in the merge). Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R2, R4.

- Recovery after a bring-up that did not reach a verified import is: deploy a checked-in inert placeholder Worker under the same name, prove it is the serving version and that no setup or admin-creating route answers, prove no queued, in-flight or enabled automatic build can replace it, then close the gate through the existing recorded-ID `closeGate`, then rerun. An unproven step keeps Access in place. (A,B)
- `bringup` in launch.json stays as evidence. It is no longer the only sensor for closing: the decision reads the serving Worker and the build state. (A,B)
- Provider resources (D1, KV, R2, connection, trigger) are kept and reused on rerun. Rerun reconciles a claim that happened without its record (setup no longer at `start`) instead of halting. (B)
- Proof before handoff: P4 on a disposable Worker under a recorded grant. Pending.

Rejected:
- Marker after upload (A,C earlier): a crash between upload and the write hides a live unclaimed Worker (B R2 earlier, merged O1).
- Account-read fast path, close when the script is absent (A): a queued build can still publish the Worker after close, and launch requires an existing Worker before the gate, so the case is not the common one (B R2).
- Keep Access and resume in place: changes D6 and needs a persisted gate credential contract (B).

### Trigger at recovery (A, operator Q7 ok 2026-10-18)
Taken keeps the trigger. An enabled trigger cannot be proven unable to build after close, and no trigger disable call is recorded or known in `cf-rest.ts`. The brief deletes the trigger (proven, emdash-cms S10) and the rerun recreates it after the gate proof. Operator 2026-10-18 Q7 "ok" accepted deleting the trigger. Reviewer may still name a proven disable call.

### Other emdash-launch decisions
Excluded: owned by the sibling leaves launch-inputs, admin-csp, d1-location, fresh-bringup.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: launch-core recovery and the placeholder. Stubbed Cloudflare and fetch for criteria 1-4. One real failure, recovery and rerun on tamdoma-primary under widened G4 for criteria 5-6.
- The live run creates a private throwaway GitHub repo, which G4 did not name: granted as G4c/G1c by the operator 2026-10-18 (Q5 yes).
- Deliberate breaks: close before the placeholder read (criterion 1 red), skip the builds read (criterion 2 red).
- Session estimate: two launches plus recovery and cleanup, about 20 to 40 minutes. Estimate, not a timeout.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-emdash/scripts/launch-core.ts` recovery (`:795-842`), a checked-in placeholder Worker under `.claude/skills/dev-build-emdash/kit/`, Builds list helpers in `cf-rest.ts` (`GET /builds/workers/<tag>/builds` and `/triggers`), tests, a live proof script.

Order at recovery: trigger DELETE, empty trigger read, bounded complete builds read to terminal outcomes, `/deployments` re-read, then `closeGate`. Pending or unknown keeps Access. (A; B F2)

Literal interfaces: `GET /workers/scripts/<name>/deployments`, `GET /builds/workers/<tag>/builds`, `GET /builds/workers/<tag>/triggers`, `DELETE /builds/triggers/<uuid>`, `closeGate`.

States and their consumers: launch.json `bringup` kept as evidence, a recovery record with placeholder version and build reads, consumed by the rerun.

Exclusions: moving or deleting D1, KV, R2 or the connection.

Dependencies: fresh-bringup (the wiring that recreates the trigger on rerun).

Open for the plan: none.
