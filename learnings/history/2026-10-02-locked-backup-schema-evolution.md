# Locked backup schema evolution

Case: `emdash-fleet-backup`, review B repair re-check, 2026-10-02, repair head `f19bbd933c6fa36273a811d38898c65cfc882851`.

Mechanism: the backup writer added required `deployed_commit_source` without changing `_schema_version: 1.0.0`. The restore reader uses the same strict schema, so immutable manifests already stored under a 30-day lock fail validation even though their recovery data remains intact.

Evidence: real object `sites/emdash-fleet-v0/20261002T102946Z/manifest.json` passes the previous reviewed schema and fails the repaired schema with a missing-provenance-field error. That run previously passed the live restore drill. Evidence and source trace are in `issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B-recheck-evidence.json` and finding F6 in `review-B.md`.

Learning: when extending a persisted wire format, verify the new reader against records already written, especially records that retention locks prevent migrating. Updating every test fixture to the new writer shape hides this incompatibility.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/969
