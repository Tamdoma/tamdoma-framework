# Slot C final-shape check: content-unit-change (#516)

## outcome-transfer.md

**Holds.** Verified against `.claude/skills/_shared/scripts/unit-outcomes.ts`:

- In-place rewrite kills B's defect correctly: `liveRequestIds` fingerprints `request.manifest_path` (:170-185), and in-place rewrite keeps the same path, so on publish the predecessor goes non-live and `unitStatus`'s all-request scan (:701-708) skips its records via the `requestLive` check (:678-683). `unfinishedUnits` reads only the successor request id (:685-699). One live request total.
- Copy-before-publish is safe and idempotent: successor records written pre-publish sit under a non-live request id, `current=false` until the manifest file hashes to it. A crash between copy and publish leaves dormant records; re-running the transfer recomputes the same request id and copies again.
- The revision gate (`record.current` under the predecessor, plus `revisionsMatch` against the successor entry) is the same `inputPathsOf`/`inputRevisionFor` check :638-654 already applies, so spec-path or input changes correctly refuse the carry.
- Retired id copied: impossible (no successor manifest entry to validate against). Retired-then-re-added: predecessor request is non-live, so the old record never reads `current` again. Inherits nothing, as claimed.
- `RequestRecord` shape (:57-62) is `{phase, manifest_path, units}` — the transfer must populate `manifest_path` with the same path (the in-place invariant depends on it) and copy `StoredUnitOutcome` records with `request_id` rewritten to the successor id.
- No `request_manifest_path` concern: content manifests written by init-manifest carry no such field (grep over write-content), so the rewritten file is itself the fingerprint target.

**Material question:**
- Q1. Does the copy carry `attempts[]` verbatim (full attempt history) or only the winning top-level record? Spec says "the record," which includes `attempts[]` (:50-55); state it explicitly, and state `attempt_id`/`log_fingerprint` are preserved so `evaluateAttempt` idempotency (:583) is unaffected.

## inventory-route.md

**Holds with two specification gaps.** Verified:

- `validatePartition` does refuse unassigned manifest units and dangling assignment ids (.claude/skills/_shared/scripts/batch-lane.ts:98-157), so assignments must be edited by the same command — correct.
- `rewrite --units` emits handoffs for selected units (:343-353); `sync` writes status via `unitStatus` (:664); earlier-slot return is admitted (`.claude/hooks/validation/validate-phase-sequence.ts:601-614`); the blueprint sanctions an earlier-phase writer dispatch while the client-review gate is pending plus a return to `lens-client-review` (`.claude/workspaces/website/blueprints/ecommerce-website.md:911-917`). No new phase machinery needed — correct.
- init-manifest Rewrite Mode leaves `units[]`/`batching`/assignments untouched (init-manifest.md:69); extract-unit-specs Rewrite Mode halts `REWRITE_UNIT_UNKNOWN` on spec-less ids and skips internal-links and the batch candidate (extract-unit-specs.md:101-107); the assignments file's immutability is prose-only (extract-unit-specs.md:888) — all correct.

**Material questions (implementer would otherwise guess):**
- Q2. The signature `reconcile --retire <ids> --add <spec paths>` has no term for the rewrite set, yet the internal-links refusal depends on it ("unless that unit is also in the change's rewrite set"). Where does the set come from — a `--rewrite <ids>` flag, or derivation inside reconcile? Also unstated: who computes it upstream (the apply-change prep handoff must carry it, parallel to `rewrite_unit_ids`).
- Q3. For `--add`, reconcile derives manifest entries from spec fields (init-manifest.md:80 names the extracted fields), but the batch-row synthesis rule is unspecified: `batch_id` naming, `group`, `parallel_max`/`total_batches` bookkeeping, and which step writes the new spec's `batch:` block (Rewrite Mode step 3 keeps it verbatim for existing units; a new spec has none). The pick should name the deterministic rule.
