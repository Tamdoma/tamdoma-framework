---
name: snapshot-to-archive
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  - key: archive_root
    type: path
    description: Network archive root directory.
  optional: []
  variants: []
---

# Subroutine: connectors/snapshot-to-archive

## Purpose

Copy the network deliverables tree into an immutable archive snapshot and write a deterministic SHA-256 manifest.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `network_root` | path | Network deliverables folder. |
| `archive_root` | path | Archive parent folder. |
| `network_id` | string | Network id used in archive naming. |
| `created_at` | string | Timestamp for the archive folder. |

## Procedure

1. Resolve the archive folder from network id and timestamp.
2. Create `snapshot/`.
3. Copy the network tree into `snapshot/`.
4. Include ledger, config, per-site folders, deploy logs, audit folders, maintenance folders, drip history, and STATUS.html when present.
5. Write `snapshot/README.md` from the kit template.
6. Enumerate files recursively.
7. Normalize manifest paths with forward slashes.
8. Hash file bytes with SHA-256.
9. Sort manifest rows by relative path.
10. Write `manifest.snapshot.sha256` as a sibling of `snapshot/`.
11. Never write report files inside `snapshot/`.
12. Treat any later snapshot drift as a hard failure.

## Outputs

| Output | Location | Description |
|---|---|---|
| snapshot | archive | Immutable deliverables copy. |
| manifest | archive sibling | Sorted hash manifest. |

## Verification

- [ ] Manifest paths use forward slashes.
- [ ] Report files are outside `snapshot/`.
- [ ] Manifest recomputation is byte-identical.

