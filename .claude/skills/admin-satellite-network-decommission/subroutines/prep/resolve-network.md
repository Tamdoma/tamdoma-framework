---
name: resolve-network
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: prep/resolve-network

## Purpose

Resolve the network folder, load config and ledger, and verify the handoff targets one concrete network.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `network_root` | path | Network folder. |
| `network_id` | string | Optional handoff network id. |

## Procedure

1. Resolve the network root.
2. Load `network-config.json`.
3. Load `ledger.json`.
4. Compare config and ledger network ids.
5. Compare optional handoff network id.
6. Validate sites are declared.
7. Validate ledger tear-down state is recognized.
8. Refuse archived fresh tear-downs.
9. Preserve active worktree paths.
10. Do not search the main checkout as fallback.
11. Return typed network context.
12. Halt on mismatch.

## Outputs

| Output | Location | Description |
|---|---|---|
| network_context | runtime | Config, ledger, and roots. |

## Verification

- [ ] Config and ledger ids match.
- [ ] Missing worktree roots do not fall back.
- [ ] Archived state refuses fresh stage 1.

