---
name: cancel-pending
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

# Subroutine: phases/cancel-pending

## Purpose

Archive a never-deployed pending network without invoking deployer or browser verification.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `network_root` | path | Network folder. |
| `ledger_path` | path | Network ledger. |
| `archive_root` | path | Archive parent folder. |

## Procedure

1. Load network config.
2. Enumerate every site.
3. Confirm every site lacks `09-deploy/deploy_log.json`.
4. Refuse if any prior deploy log exists.
5. Snapshot config, ledger, and site folders.
6. Write the snapshot README.
7. Write the snapshot manifest.
8. Do not call deployer.
9. Do not call browser live verification.
10. Transition ledger directly to `archived`.
11. Write report status `archived`.
12. Append a structured log entry.

## Outputs

| Output | Location | Description |
|---|---|---|
| pending_archive | archive | Pending network archive. |

## Verification

- [ ] No deployer invocation occurs.
- [ ] Snapshot contains config and ledger.
- [ ] Ledger is archived.

