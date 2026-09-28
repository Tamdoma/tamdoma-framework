# Subroutine: validation/post-deploy

## Purpose

Validate link-removal deploy receipts before stage 1 can advance to cooldown.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `deploy_logs` | array | Per-site deploy evidence. |
| `target_sites` | array | Sites that required link removal. |

## Procedure

1. Confirm every target site has a rewritten `09-deploy/deploy_log.json` receipt.
2. Confirm receipt `link_removed` is true.
3. Confirm receipt `link_removed_at` is present.
4. Confirm receipt `_deployed_dist_tree_hash` is present.
5. Confirm receipt `live_url` is present.
6. Confirm no pending target is silently skipped.
7. Report per-site failures.
8. Halt before cooldown on any failure.
9. Do not inspect unrelated pages.
10. Preserve deploy log paths.
11. Return validated rows.
12. Keep report rows stable.

## Outputs

| Output | Location | Description |
|---|---|---|
| deploy_gate | runtime | Validated deploy rows. |

## Verification

- [ ] Every target site has evidence.
- [ ] Missing hash blocks cooldown.
- [ ] Skipped sites are explicit failures.

