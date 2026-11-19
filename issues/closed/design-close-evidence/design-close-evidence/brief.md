# Brief: design-close-evidence

## What

1. The work identity fixed at admission (`WorkIdentity`, built by `workIdentityFor`) also holds what advance-phase reads from a handoff: handoff id, worker skill, mode, route, `inputs.manifest_path`, whether it is a unit dispatch, and step outputs. It survives agent rebinding and replacement. advance-phase builds one handoff view from the stored identity and uses it in every reader that parses a record's handoff today. A record without the stored fields falls back to its handoff file.
2. From the first site round of a phase entry, `design-prep.ts` writes `homepage-design-manifest.yaml` with every site that phase entry designs, and repair and zero-unit rounds leave that list unchanged. The plan-only manifest before directions exist stays as today. Any later change to the set goes through the existing inventory transition (`transferInventory`, `inventory_generation`). `homepage-design-prep.json` keeps the current dispatch list, and `pruneHandoffs` stays.
3. The display-copy handoff design-prep emits no longer carries `manifest_path`, so a copy completion writes nothing into the homepage-design outcome store.
4. A record with no stored fields, opened after the phase entry, whose handoff file is gone makes the close refuse, naming the record and the operator close in SKILL.md step 7 (`enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`). A record that cannot be tied to this phase entry does not block the close.

## Why

#702: after a full passing network-homepage-design run, the last design-prep emitted zero handoffs, deleted the earlier ones and wrote `units: []`. `advance-phase --manifest` refused with "matches no admitted record's inputs.manifest_path", because records are found only by re-reading their handoff file. The operator had to close with `enter-blueprint --at network-build`, which skips the manifest check and was blocked by the auto-mode classifier. Restoring a record alone would pass while checking no site.

## Done-criteria

1. A phase entry run of plan, site designs, a repair round and a final zero-unit prep, with each dispatch admitted through the real admission hook, closes with `advance-phase --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`. Fails before the change, passes after.
2. A site-only entry that reuses valid existing directions (no plan dispatch) closes the same way.
3. The same run with one site's design missing or unfinished refuses, naming that site, including when that site's display copy completed.
4. A record admitted before the change, opened after the phase entry, whose handoff file is gone, gets a refusal naming the record and the step 7 close, not "matches no admitted record".
5. After each prep, the handoffs folder holds only that round's handoffs.
