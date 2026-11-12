# Reconcile forward (#588)

## Question

Q1. When a network rerun finds a pending attempt that is active on the Worker but whose dist or build record changed (the operator rebuilt), what does reconcile do?
- a Reset (existing `resetPendingAttempt`: prior_state, one failed 09-deploy entry, delete the pending holder) and let the same run deploy the rebuilt dist through the normal path.
- b Supersede: write a fresh pending attempt naming the observed active version as predecessor before uploading, keep the old pending until the new preflight passes.
- c Adopt and finish the old attempt, then redeploy.
- d Keep the halt and add an operator reset command.

Q2. Which reconcile halts become a reset?
- a Only `DEPLOY_RECONCILE_DIST_CHANGED`, inside recorded authority; `DEPLOY_RECONCILE_UNRELATED_VERSION` and `DEPLOY_RECONCILE_UNRESOLVED` stay as refusals of a foreign active version, and a reset over a foreign version goes to the operator as an N4 late item.
- b All three, one rule: finish only a proven own attempt with unchanged inputs, else reset and redeploy. Removes two protection refusals, so it waits on an N4 answer.

Q3. Where does a new attempt on a live site take `previous_version_id`?
- a The live active deployment read at attempt start (outside fact wins, 7a).
- b The local `09-deploy/deploy_log.json` (today, `deploy-core.ts` `runSingleSiteDeploy` priorLog).

### Carries

- Signposts (forks/signposts.md Taken): 1a, 3a (same job = reported expected behavior; a test that encodes the defect changes with the fix), 4a (every change to what blocks is the operator's, N4; protection checks for identity, target, destructive effects are kept while a known-bad case is still refused, issues/chart/agent-latitude/forks/check-retirement.md Taken 2.3), 5a, 6a (fix forward, name the path to built networks), 7a.
- Precedent: commit 1a59be7c35 (#562 class) chose reset-and-redeploy over adopting for an unrecorded first publication.
- Operator instruction, whole session: do more with less; remove redundant parts without losing function.

## Findings

Merged map notes: slots/reconcile-forward-merged.md (from slots/map-{A,B,C,D}.md, written blind).

## Taken

A's pick, 2026-11-12, under full autopilot (operator words in INTAKE.md, Source: operator 2026-11-12). A's answer, not operator words. Merged notes slots/reconcile-forward-merged.md; rebuttals slots/rebuttal-{B,C,D}.md.

- Q1: 1a. Reset and redeploy in the same run, with two binding rules: (R1) every site whose pending attempt was reset in this run is deployed in this run, even when it is outside the affected set or its rebuilt dist equals the last completed deploy hash; (R2) the hash-identical shortcuts (`run-network.ts` `runNetworkDeploy` already_deployed and `deploy-core.ts` `maybeHashIdenticalUpdate`) apply only when the site's latest `09-deploy` phase-log entry is `completed`, so a crash between reset and redeploy cannot leave a superseded version skipped (`resetPendingAttempt` writes the failed entry in the same atomic ledger write as the state change). The reset entry names the superseded attempt so STATUS does not read as a plain failure. Decided by signposts 3a (fewer parts; the existing helper is the operator's proven workaround) and 7a (way forward in the same leaf). Rejected 1b: a second recovery path for the same state change (B F12 says it can share the attempt path; the reset still covers the reachable states with no new record). Rejected 1c: false deploy evidence (B,C,D). Rejected 1d: a second entry point and a human step (A,C,D). Standing dissent: B holds 1b (F11) for closed-cycle holders and preflight on live renderer sites without an open cycle; A's reading: the reset touches no snapshot or cycle, so the redeploy's update cycle stays open, and a closed-cycle holder needs a finish that already closed the cycle before the rebuild, which #588 does not reach; the leaf design carries both as `Open for the plan:` checks.
  Not a change to what blocks (A): the guarded case, finishing an attempt whose inputs changed, is still refused, and the rebuilt dist passes every existing preflight, liveness and URL-smoke check; issues/chart/agent-latitude/forks/check-retirement.md Taken 2.3 keeps protection checks while a known-bad case is still refused. B (map D1) counts it as one; recorded.
- Q2: 2a. Only DIST_CHANGED becomes a reset; UNRELATED_VERSION and recorded-first-id UNRESOLVED stay. Decided by 4a (every change to what blocks is the operator's; these two refuse a foreign active version, a target protection). Rejected 2b now: it waits on N4; recorded as an N4 late item whose yes becomes new intake (D R3: then `previous_version_id`, `readVersionTag` and its `versions view` call can go). C and D hold 2b as the end state.
- Q3: 3a. A redeploy on a live site takes `previous_version_id` from the active deployment read at attempt start (`readActiveDeployment`, recorded `p1-deployments-status-deployed` and `-absent`), not from the local deploy log. First publication keeps its existing identity (`uploaded_version_id`, the tested #562 path, C). Decided by 7a (outside fact wins). Rejected 3b: after a reset the log names an older version, so a second pre-activation halt reconciles to UNRELATED_VERSION forever (C F2, D M3, B M2).

Correction, A, 2026-11-12, after the focused final check (slots/final-check-{B,C,D}.md); binding where it changes the answer above:

- R1 and R2 are replaced by one ledger rule (B F20, D F1, D F3): a site owes a replacement deploy while its ledger holds a reset entry (written by `resetPendingAttempt`) after its last `completed` `09-deploy` entry. `runNetworkDeploy` deploys every site that owes one, including sites outside `affectedSites`, and neither hash-identical shortcut (`run-network.ts` already_deployed, `deploy-core.ts` `maybeHashIdenticalUpdate`) applies to it. The rule reads the ledger, so it holds across a crash after the reset. The reset entry is distinguishable from a reconcile-halt or deploy-failure entry and names the superseded attempt. A failed snapshot republish or a pre-upload halt after the reset does not clear the debt and does not create one (D F1).
- R3 (D F2): when the site's deploy log already records the active version as this attempt (the `recorded` test in `finishActivatedDeploy`), reconcile finishes and removes the pending holder without reset, whatever the current dist; a changed dist is then an ordinary update that needs its own cycle.
- Q3 placement (C FC1): the live predecessor read sits inside the pending-write gate in `runSingleSiteDeploy` (network mode, not dry run, prior state live), so the per-site route gains no wrangler call. A live site whose Worker has no deployment gets `previous_version_id: null` and reconciles under the first-publication identity, which is safe (D F4); the offline wrangler fake answers `deployments status` on that path.

Correction 2, A, 2026-11-12, after the second focused check (slots/final-check2-{B,C,D}.md); binding where it changes the answers above:

- Debt scope (D G2): only a reset over an activated attempt (the former DIST_CHANGED branch) writes the debt entry. Resets of attempts that never activated (no deployment, active equals predecessor, unrecorded first publication) keep today's entry, because the Worker still serves the last completed deploy.
- Debt marker (D G3, C FC2a): the debt entry is told apart by its `error` string, a new value naming the superseded attempt id, with no ledger schema change (`phase_log_item` has `additionalProperties: false` and a closed `event_type` enum). The legacy `DEPLOY_PENDING_RECONCILIATION` value never counts as debt, so a built network's old entries do not start owing a deploy.
- Debt adds candidates only (C FC2b): a site that owes a deploy still passes the existing loop guards in `runNetworkDeploy` (`domainReadyForDeploy`, `DEPLOYABLE_STATES`).
- Discard (D G1): `admin-satellite-discard` `discard-update.ts` refuses a site that owes a deploy with the same `DEPLOY_PENDING_RECONCILIATION` refusal and remedy it gives while a pending file exists. A's reading: the existing refusal now covers the state that replaces the pending file, not a new block.
- R3 narrowed (B F21, C FC1, D G4): a pending holder whose deploy log already records the active version as this attempt and whose site has no open cycle is removed with no other step, so no snapshot, cycle close or debt. Every other activated attempt with changed inputs (including a crash after the log write, before the snapshot or cycle close, and then a rebuild) takes the reset with debt, and the redeploy writes the new log, snapshot and cycle close from the rebuilt dist. No snapshot is ever published from changed sources under the pending attempt's hashes.

Correction 3, A, 2026-11-12, after the leaf review (slots/leaf-review-{B,C,D}.md); binding where it changes the answers above:

- R3 narrowed again (B F22, C, D H1): cleanup only applies when inputs changed, the site is already `live` and no cycle is open. Unchanged inputs always take the normal finish. Changed inputs on a site still `deploying` (a first publication that died after the log write and before `transitionToLive`) take the reset with debt.
- Missing snapshot after cleanup (D H2): a `live` site with no snapshot then gets `SNAPSHOT_SOURCE_CHANGED` from `run-network.ts` `republishMissingSnapshot`, today's rule for sources changed outside the update loop. Expected, not repaired. B F22's condition that the snapshot be present is not taken: a reset there would put a `live` renderer site without an open cycle into `runPreflight` (`LEDGER_STATE_CONTRACT_VIOLATION`), while the existing halt has a remedy.

No further peer check: every line adopts a peer's own fix except B F22's snapshot condition, declined above with its reason.
