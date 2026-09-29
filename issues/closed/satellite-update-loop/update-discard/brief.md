# Brief: update-discard

## What
One script, `.claude/skills/admin-satellite-discard/scripts/discard-update.ts <network_id> <site_id> <reason>`, throws away a site's open update. It:
- restores that site's artifact tree from its current deployed snapshot, crash-safe at every rename,
- records the restored build in the ledger so the site stays fresh,
- marks the site's cycle entry `discarded`,
- returns only that site's ledger entry to `live` when it is not already live,
- voids the candidate's gate evidence.
`/admin-satellite-reject` runs the same function for a rejected site that has an open cycle entry. When other sites stay in the run, it records the operator's approval of them, stops the checkpoint and returns a receipt that re-enters the run at review-prep. The re-entered gate approves from that record only when nothing changed. Rejecting at the gate stays the operator's only action.

## Why
- The ledger is under the control root and site artifacts are under the artifact root (.claude/workspaces/seo/satellite-network/lib/network-paths.ts:4-25), so restoring a directory leaves the ledger and gate state behind.
- Reject today writes halt reasons and resolves the checkpoint as approve for any named site (.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts:4-6). A halted update site would block the deploy's terminal rule (blueprint-route design.md, "Terminal rule") with no path back to its deployed state.
- `halted` has no edge to `live` (.claude/workspaces/seo/satellite-network/lib/site-state.ts:28).
- The build's recorded hash is the latest completed `site-render` output_hash (satellite-build design.md, "Build record"). A restore that leaves the candidate's receipt last makes the restored site look stale.
- The remaining sites' P2 results and the network comparison were made against the rejected candidate (satellite-review design.md, "Gate"). Approving them after a restore would approve evidence about bytes that no longer exist.

## Done-criteria
1. (Q44, D6) `discard-update.ts` refuses with no write when:
   - the site has no `open` entry in the last cycle (`NO_OPEN_UPDATE`),
   - `09-deploy/deploy_pending.json` exists (`DEPLOY_PENDING_RECONCILIATION`, D5),
   - `currentSnapshot` (plan-script) returns null (`UPDATE_BASELINE_MISSING`),
   - the snapshot's revision differs from the cycle entry's `baseline_revision` (`UPDATE_BASELINE_MISMATCH`),
   - state.md holds `satellite-network-v2` bound to this `network_id` (phase-advance) at a phase before `network-human-gate` (`UPDATE_RUN_IN_PROGRESS`).
   Each refusal names the network, site and path. `SNAPSHOT_INVALID` from `currentSnapshot` also refuses with no write.
2. (Q44, D6) Restore. The site artifact root, except `09-maintenance/`, becomes the snapshot's `tree/`, including `07-build/` and `09-deploy/`. The swap is staged, validated, and resumable at every rename (design.md "Restore"). Files the cycle added are gone. Afterwards the root's tree hash, excluding `09-maintenance/`, equals the snapshot's `tree_hash`, and `09-maintenance/` is byte-identical to before.
3. (Q44, D6) Ledger. One `updateNetworkLedger` call:
   - appends a `site-render` phase entry for the site, `completed`, `output_hash` = the restored dist tree hash,
   - appends an `update-discard` phase entry (site set, `completed`, `output_hash` = the restored dist tree hash, `error` = reason),
   - moves the site `halted -> live` and clears its halt reason when it is `halted`, and makes no transition when it is `live`,
   - runs `closeCycleSite(..., 'discarded')`.
   It touches no other site's entry and no other cycle field. site-state.ts gains `live` in `halted`'s edges.
4. (Q44, D6) Gate evidence. The network review envelope `<network_root>/08-review/repairs.json` is deleted. Admin approval then fails until the review gate reruns. The restored `08-review/` for the site binds the snapshot's hashes.
5. (Q44, Q42) `admin-satellite-reject` on a 0.4.0 ledger, in order. A rerun with the same arguments after a crash at any step continues from where it stopped:
   1. When the last cycle holds no `gate_intent`: runs the renderer approval evidence check over every site not named, against the current envelope, and halts with no write on failure. Then records `gate_intent` (plan-script `setGateIntent`) with the reason, the named sites split into `discard_sites` (open cycle entry) and `halt_sites` (the rest), and each remaining open site's build record hash and dist tree hash. This is written before any site changes. When `gate_intent` exists, its targets must equal this call's, else it refuses `GATE_INTENT_MISMATCH`, and the check is skipped because the envelope may already be gone.
   2. Discards each `discard_sites` site whose entry is still open, and writes halt reasons for `halt_sites`.
   3. Resolves the checkpoint with `stop` when a checkpoint gate is pending. It never resolves `approve`, because the envelope is gone.
   4. Returns a receipt `{ network_id, cycle_id, discarded, halted, reenter: 'review-prep' | null }`. `reenter` is `review-prep` when `gate_intent.sites` is not empty.
   A 0.3.0 ledger is unchanged.
6. Re-entry. For `reenter: review-prep` the parent runs `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at review-prep` (phase-advance). Phases 9-11 re-review the remaining affected sites against the restored site's captures, rerun the network comparison and write a new envelope (satellite-review design.md, "Gate"). At `network-human-gate`, when the cycle holds `gate_intent`, the parent runs `admin-satellite-approve --from-recorded-intent`. It has two separate steps, each skipped when already done, so a rerun after either write finishes:
   1. Approve: when this gate's checkpoint is pending, it resolves the checkpoint `approve` through the existing checkpoint path in hook state (phase-advance brief.md criterion 12), only when the open sites equal `gate_intent.sites`, each site's current build record and dist tree hashes equal the recorded ones, and the new envelope passes every existing approval check. Otherwise it refuses naming the first difference, writes nothing, and the gate waits for the operator.
   2. Consume: when the checkpoint of a run entered after `gate_intent.recorded_at` is resolved `approve`, one ledger call sets `gate_intent` to null.
7. `SKILL.md` for `admin-satellite-discard` passes `skills:scan` and `contracts:verify`. The script is its only process step.
8. Negative and edge tests, one per case, on a two-site fixture with snapshots:
   - Each refusal in criterion 1 writes nothing, including a direct discard while v2 is at `review-prep`.
   - After a discard, the other site's artifact tree hash, ledger entry and cycle entry are byte-identical.
   - A second discard of the same site refuses `NO_OPEN_UPDATE`.
   - A discard of the last open site makes `affectedSites` return `[]`.
   - A crash injected after staging, after the first rename and after the second rename each rerun to the same end state. A staged copy corrupted before the swap is rebuilt, never swapped in.
   - Right after a discard of a `live` site, `staleBuildInputs` is empty, the recorded hash equals the restored dist hash, and the site stays `live` with no transition entry.
   - Reject naming one cycle site and one non-cycle site discards the first and halts the second.
   - Reject while a non-named site's dist changed after review halts with no discard.
   - Reject of one of two open sites leaves the checkpoint stopped, records the other site's hashes, and returns `reenter: review-prep`. After re-review, `--from-recorded-intent` approves. With the remaining site's dist changed after the intent it refuses. Reject of every open site resolves `stop` and returns `reenter: null`.
   - A crash before the intent is written reruns the whole reject. A crash after the first of two discards reruns without the evidence check and discards only the second. A crash after checkpoint approval and one before intent consumption each rerun `--from-recorded-intent` to a consumed intent with one approval.
   - Deploy, snapshot, a later update, then discard. The restored site holds no `09-deploy/deploy_pending.json`.
9. `bun run hooks:typecheck`, `bun run hooks:verify` and `framework:verify:core` pass.

## Needs
None. The discard reads and writes local files only and never calls Cloudflare.
