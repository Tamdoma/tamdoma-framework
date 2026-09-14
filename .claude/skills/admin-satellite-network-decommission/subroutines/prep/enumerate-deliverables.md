---
name: enumerate-deliverables
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: prep/enumerate-deliverables

## Purpose

Enumerate required and optional deliverables that must be preserved inside the snapshot.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `network_config_path` | path | Network config. |
| `network_root` | path | Network folder. |

## Procedure

1. Load network config.
2. Enumerate each site declared in config.
3. Include `01-persona/` when present.
4. Include `04-content/link-plan.json`.
5. Include `08-domain/purchase_log.json`.
6. Include `08-audit/` when present.
7. Include `09-deploy/deploy_log.json` when present.
8. Include `09-maintenance/` when present.
9. Include network `ledger.json`.
10. Include network `network-config.json`.
11. Include latest `STATUS.html` when present.
12. Return missing required artifacts as preflight failures.

## Outputs

| Output | Location | Description |
|---|---|---|
| artifact_list | runtime | Snapshot inclusion list. |

## Verification

- [ ] Optional folders do not halt when absent.
- [ ] Required link plans are present.
- [ ] Config drives site enumeration.

