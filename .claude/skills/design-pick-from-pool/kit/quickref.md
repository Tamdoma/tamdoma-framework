# design-pick-from-pool Quick Reference

Use this skill for the satellite-network `05-design-system/` phase. The full path reads the shared industry DS pool, picks one DS by deterministic hash, writes `chosen-ds.json`, then generates `layout-plan.json` from Leaf 4 anatomy and the section catalog.

Inputs:

- `industry`: `hvac`, `plumbing`, `roofing`, or `electrical`.
- `persona.id`: stable per-site persona identifier.
- `ledger.sites[]`: prior network sites with optional `chosen_ds_slug` and per-page layout hashes.
- `network_config`: includes pool exhaustion and layout variance fields.
- `picked_at`: deterministic timestamp supplied by the orchestrator.

Exhaustion strategy:

- `block_at_network_planning`: default; orchestrator should call `dry-run-pool-check` and refuse short pools before per-site work.
- `halt`: per-site picker halts `POOL_EXHAUSTED` when no unused DS remains.
- `reuse_with_variance`: picker may reuse a DS after pool exhaustion and must enforce the layout-variance floor against prior same-DS hashes.

Resume drift:

- DS token changes halt `DS_SNAPSHOT_DRIFT` and report old/new hashes plus DS path.
- Pool extension changes only the forensic `pool_manifest_hash`; it does not halt unrelated sites.
- Drift acceptance is orchestrator/repair scope, not a picker flag.

Layout variance:

- Per-page `structural_variance_hash` hashes `[{section_id, variant}]`.
- Network hash hashes the ordered per-page hash list.
- Runtime reuse requires prior same-DS per-page hashes in the ledger.

