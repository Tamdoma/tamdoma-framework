# Subroutine: validation/post-snapshot

## Purpose

Validate the snapshot manifest after stage 1 and re-check it before stage 2.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `snapshot_path` | path | Immutable snapshot folder. |
| `manifest_path` | path | Stored manifest file. |

## Procedure

1. Enumerate snapshot files recursively.
2. Normalize paths with forward slashes.
3. Hash file bytes with SHA-256.
4. Sort rows deterministically.
5. Compare recompute to stored manifest.
6. Treat mismatch as a hard failure.
7. Verify README exists.
8. Verify required artifacts are present.
9. Verify mutable reports are outside snapshot.
10. Do not rely on shell hash tools.
11. Record manifest path in report.
12. Return validation result.

## Outputs

| Output | Location | Description |
|---|---|---|
| snapshot_gate | runtime | Manifest validation. |

## Verification

- [ ] Hashing is pure TypeScript runtime behavior.
- [ ] Manifests are byte-identical.
- [ ] Report siblings are excluded.

