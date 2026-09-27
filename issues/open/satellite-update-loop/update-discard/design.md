# Design: update-discard

## Binding decisions, verbatim

### Chart destination (satellite-update-loop)
"An operator can turn an approved maintenance suggestion for a live satellite site into a new or refreshed page, rebuild that site with its pinned renderer version, pass the final-byte audit and the operator gate, and redeploy, without touching the other sites or hand-editing the ledger."

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Accepted rebuttal points (slots/update-loop-merged.md "Rebuttal disposition")
- D5: a failure after possible activation leaves the attempt pending reconciliation. Retry checks the real deployment.
- D6: one scripted discard command restores that site's artifacts from the recorded deployed revision, reconciles only that site's ledger entry and invalidates candidate gate evidence.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-26 Q37: "37a - but this has to be automated, dont ask the operator to do anything".

### Excluded here
- Writing the deployed snapshot and the `deploy_pending.json` reconciliation: blueprint-route.
- The cycle record, `gate_intent`, the snapshot layout and their functions: plan-script.
- Blueprint bindings and `--at` entry: phase-advance.
- No git revert, commit or checkout. The recorded deployed revision is the snapshot blueprint-route writes after each successful deploy.
- No rollback of a live deployment. A pending deploy is reconciled by the deploy route first (D5).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, no secret and no user-visible web flow. The command changes local files and the ledger only. Tests run the real script as a subprocess on temp fixture trees and judge exit codes and bytes. Negative cases are criterion 8.

## Leaf architecture
Evidence at HEAD e12399723.

**Owned:**
- `.claude/skills/admin-satellite-discard/` (new): `SKILL.md`, `scripts/discard-update.ts` and `test/`.
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` and its SKILL.md text for the 0.4.0 branch.
- The `--from-recorded-intent` flag of `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (SKILL.md:35) and its SKILL.md text.
- The `halted -> live` edge in `.claude/workspaces/seo/satellite-network/lib/site-state.ts:28`.

**Interface:**

```ts
// .claude/skills/admin-satellite-discard/scripts/discard-update.ts
export type DiscardRefusal = 'NO_OPEN_UPDATE' | 'DEPLOY_PENDING_RECONCILIATION' | 'UPDATE_BASELINE_MISSING' | 'UPDATE_BASELINE_MISMATCH' | 'UPDATE_RUN_IN_PROGRESS';
export async function discardUpdate(networkId: string, siteId: string, reason: string): Promise<{ cycle_id: string; restored_dist_tree_hash: string }>;
// throws a typed halt naming the refusal, network, site and path; CLI: bun discard-update.ts <network_id> <site_id> <reason>

// .claude/skills/admin-satellite-reject/scripts/resolve-gate.ts
export interface RejectReceipt { network_id: string; cycle_id: string; discarded: string[]; halted: string[]; reenter: 'review-prep' | null }
export async function rejectSatelliteGate(networkId: string, siteIds: string[], reason: string): Promise<RejectReceipt>;
// CLI args unchanged: networkId, reason, ...siteIds; prints the receipt as one JSON line
```

**Refusal checks.** Brief criterion 1, all read-only. `UPDATE_RUN_IN_PROGRESS` reads the state.md tuple that phase-advance writes. It refuses when `blueprint` is `satellite-network-v2`, `blueprint_bindings.network_id` is this network, and `current_phase_index` is below the index of `network-human-gate` (blueprint-route design.md phase 12). The reject branch runs at that phase, so it passes. After the gate a discarded site simply leaves `affectedSites`, and a deploy already in flight is caught by `DEPLOY_PENDING_RECONCILIATION`.

**Restore.** Paths: `S` = the site artifact root, `T` = `S.discard-<cycle_id>` (staged), `O` = `S.discard-old-<cycle_id>` (old root). Steps:
1. Copy the snapshot's `tree/` (plan-script `currentSnapshot`) to `T`, then copy `S/09-maintenance/` into `T`. Hash `T` without `09-maintenance/` with `treeHash` (satellite-build criterion 1). A mismatch with `meta.tree_hash` deletes `T` and halts `SNAPSHOT_INVALID`.
2. Rename `S` to `O`.
3. Rename `T` to `S`.
4. Remove `O`.
Restart rule, checked first on every run:
- `T` present and `O` absent: `T` may be partial. Delete it and start at step 1.
- `O` present and `S` absent: `T` was validated before step 2. Continue at step 3.
- `O` present and `S` present: the swap is done. Check `S` against `meta.tree_hash`, then continue at step 4.
Snapshot metadata is outside `tree/` (plan-script), so nothing from it lands in `S`.

**Order.** Each step is idempotent, so a rerun after a crash finishes the job:
1. Read the ledger and the last cycle. Check the refusals. On a rerun after step 2 below, the cycle entry is still `open`, so the checks pass.
2. Restore (above). `07-build/build-record.json`, `07-build/dist/`, `08-review/` and `09-deploy/` now hold the deployed revision's bytes.
3. Delete `<network_root>/08-review/repairs.json` (satellite-review design.md, "Site review and envelope") when present.
4. One `updateNetworkLedger` call (plan-script design.md, "Ledger header and update primitive"). It appends the `site-render` completed entry with the restored dist tree hash in the phase-log entry shape `appendPhaseLog` writes (.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:200), so satellite-build's recorded hash (satellite-build design.md, "Build record") equals the restored dist. It appends the `update-discard` entry, applies `writeSiteState`'s `halted -> live` only when the site is `halted`, clears the halt reason, and runs `closeCycleSite(..., 'discarded')`. This is last, so the cycle entry stays `open` until every earlier step is done.

**Why the envelope is deleted.** Approval reads it for every site (satellite-review brief criterion 10), and it still names the candidate's hashes. Removing it makes a stale approval impossible instead of guarding against one. The next review gate writes a new envelope. The restored site's review, from the snapshot, is fresh for the restored hashes.

**Reject branch.** For a 0.4.0 ledger (`ledgerBuildContract`, satellite-build design.md, "Build record"), `rejectSatelliteGate` replaces today's two lines (resolve-gate.ts:4-6). The intent is persisted before any destructive step, and every later step is skipped when already done:
1. (Q42) When the last cycle has no `gate_intent`, it runs admin-satellite-approve's renderer evidence check (satellite-review brief criterion 10) over every site except the named ones, against the current envelope. A failure halts with nothing written. Then one `updateNetworkLedger` call runs `setGateIntent` with the reason, `discard_sites`, `halt_sites` and each remaining open site's build record hash and dist tree hash, the ones just checked. When `gate_intent` exists with the same targets, this step is done. Different targets refuse `GATE_INTENT_MISMATCH`.
2. `discardUpdate` for each `discard_sites` site whose entry is still `open`. A discarded one is skipped.
3. `writeHaltReasons` for `halt_sites` as today.
4. `resolveCheckpointGate({ action: 'stop' })` when a checkpoint gate is pending. The envelope was deleted by the discard, so an approve would pass a gate with no evidence.
5. It prints the receipt.

The parent re-enters at `review-prep` as brief criterion 6 says. Review prep captures only `affectedSites` (satellite-review), so the restored site is a peer whose restored review and captures are the comparison inputs. Phase 11 reruns `run-network-comparison.ts` and writes the new envelope with `p2_coverage` (satellite-review).

**Recorded intent.** `admin-satellite-approve --from-recorded-intent <network_id>` reads the last cycle's `gate_intent` and runs two steps:
1. Approve. When this gate's checkpoint is pending, it compares the open sites and their current hashes with `gate_intent.sites`, then runs the same approval checks as a normal approval on the new envelope. Every check passing resolves the checkpoint `approve` through the existing checkpoint path, which runs inside phase-advance's `withProgression` (phase-advance brief.md criterion 12). Checkpoint state lives in hook state and state.md, never in the ledger. Any failure refuses with the first difference and writes nothing.
2. Consume. When the checkpoint of the run entered after `gate_intent.recorded_at` is already resolved `approve`, one `updateNetworkLedger` call runs `setGateIntent(cycle_id, null)`.
A crash after step 1 leaves the checkpoint approved and the intent set. The rerun skips step 1 and runs step 2. The flag takes no caps. Purchase caps apply only to not-ready `new` domains (blueprint-route), and an update cycle's sites are already live. A cycle that needs caps refuses `PURCHASE_CAPS_MISSING`, and the gate waits for the operator.

**Exclusions:**
- No per-idea discard. The unit is the site's whole open update.
- No discard of a `deployed` cycle entry. After a deploy, the next cycle is the change path.
- No change to other sites, other cycles or network-level ledger fields.

**Dependencies:** blocked by blueprint-route. It needs the deployed snapshot, `deploy_pending.json`, the redeploy states and the v2 binding from blueprint-route. plan-script (`update-cycle.ts`, `deployed-snapshot.ts`, `updateNetworkLedger`), satellite-review (envelope path, approval checks) and phase-advance (tuple and `--at`) come in through it.
