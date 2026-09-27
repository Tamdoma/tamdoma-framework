# Subroutine: finalize/update-ledger

## Purpose

Update only documented tear-down ledger fields after a validated phase transition.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `ledger_path` | path | Network ledger. |
| `state_patch` | object | Allowed tear-down field updates. |

All ledger mutation goes through `satellite-ledger-cli.ts write-teardown`, which applies a `Partial<NetworkLedger>` patch inside `updateNetworkLedger` (locked, schema-validated, atomic). The CLI is the sole mutation path for `ledger.json`.

```bash
bun .claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts write-teardown --network <network_id> --fields '<json>'
```

## Procedure

1. Load the ledger.
2. Validate the current state allows the requested transition.
3. Apply only tear-down fields, and only through `write-teardown`.
4. Preserve unrelated ledger content: the `--fields` JSON is a shallow patch over the ledger.
5. Set `tear_down_state` to `stage_1_running` before deploy work begins.
6. Set `tear_down_state` to `cooldown` only after snapshot, deploy, and live verify pass, with `tear_down_initiated_at`, `tear_down_cooldown_days`, `tear_down_archive_path`, `stage_2_ready_at`, and `link_removed_at_by_site` as the transition produces them.
7. Set `tear_down_state` to `stage_2_running` before stage 2 operations begin.
8. Set `tear_down_state` to `stage_2_failed` with `stage_2_progress` when any required operation fails.
9. Set `tear_down_state` to `archived` only after terminal outcomes.
10. Set `tear_down_state` to `aborted` only during cooldown.
11. Rely on the CLI for locking and atomic write semantics.
12. Halt on illegal transitions.

## Outputs

| Output | Location | Description |
|---|---|---|
| ledger | `ledger.json` | Updated tear-down fields. |

## Verification

- [ ] Unrelated ledger fields are preserved.
- [ ] Illegal states are refused.
- [ ] Terminal states match the report.

