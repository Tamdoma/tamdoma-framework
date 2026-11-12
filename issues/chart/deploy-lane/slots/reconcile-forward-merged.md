# Merged notes: reconcile-forward (#588)

Sources: map-A.md, map-B.md, map-C.md, map-D.md, each written blind. Tags name the slots whose own lines support the point.

## Verified

- `reconcilePendingSite` `activated()` halts DEPLOY_RECONCILE_DIST_CHANGED on changed dist or build record; `recordReconcileHalt` keeps the pending holder and `deploying`, so every rerun repeats it; `run-network.ts` captures it per site and ends NETWORK_INCOMPLETE (A,B,C,D).
- `redeploy-reconcile.test.ts` "dist change while pending halts DEPLOY_RECONCILE_DIST_CHANGED" encodes the dead end; it came from one design line with no stated reason (B,C,D).
- Adopt is wrong: URL smoke reads today's dist while the log and snapshot stamp the attempt's hashes (B,C,D).
- UNRELATED_VERSION and UNRESOLVED also keep the holder and repeat forever (A,C,D).
- No consumer artifact for the #588 run exists on this machine; the operator's workaround (reset semantics, all 10 sites live) is reported, not replayed (B,C,D).
- Real wrangler 4.54.0 recordings cover every operation reconcile and reset use (`data/recordings/wrangler-4.54.0/`, `test/_helpers/wrangler-replay.ts`); N7 not needed (B,C,D).

## Q1 behavior on activated + changed inputs

- a Reset and redeploy in the same run (A,C,D). Reason: existing helper, the operator's working workaround, #562 precedent, one branch changed. Cost: between reset and the redeploy the ledger says prior_state while the Worker serves the superseded attempt.
- b Supersede with a fresh attempt naming the observed active version as predecessor, old pending kept until the new preflight passes (B). Reason: reset loses the real predecessor, can enter the wrong first-publication path, and lets a hash-identical shortcut skip a needed redeploy. Cost: a new write-ahead path beside reset.
- c Adopt (none). d Operator command (none).

## Q2 scope

- a DIST_CHANGED only; UNRELATED_VERSION and recorded-first-id UNRESOLVED stay as refusals of a foreign active state (B).
- b All three become reset (A,C,D). Reason: the normal no-pending path already deploys over whatever is active without looking (D); the pending record proves the skill owns the Worker name (C). Cost: overwrites a deliberate manual rollback; changes a protection refusal, so it is an N4 item (B,C,D).

## Q3 predecessor source

- a Live active deployment read at attempt start (C; D under scope a; B "use the observed predecessor"). Reason: after a reset the deploy log names an older version, so a second pre-activation halt hits UNRELATED_VERSION forever (C F2, D M3, B M2). Cost: one `deployments status` call per live redeploy, already recorded.
- b Keep the local deploy log (D under scope b only).

## Pitfalls and what removes them

- Hash-identical shortcut: a site reset to `live` whose rebuilt dist equals the last completed deploy hash is skipped as already_deployed while the Worker serves the superseded attempt (B R5/R7; A on ledger legality). Removed by a done-criterion: such a site is redeployed.
- Ledger legality: deploying -> domain_ready and deploying -> live are legal, live -> domain_ready is not (B,C).
- Reset phase-log entry should read as superseded, not a plain failure, so STATUS is not misleading (D P10).
- Other readers of deploy_pending.json: discard-update refusal and snapshots (D P11) must be checked against the reset.
- Interruption during recovery: another halt between upload and activation must still reconcile (B R4; C F2 via Q3a).
- Built networks: the fix reaches a built network through `framework:update` of the skill; a site already stuck needs only a rerun (6a; A).

## Points where slots differ

- Q1: B alone prefers a fresh supersede attempt over reset.
- Q2: B keeps the two foreign-version halts; A, C, D remove them (all agree that needs N4).
