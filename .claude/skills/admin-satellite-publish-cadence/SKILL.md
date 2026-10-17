---
name: admin-satellite-publish-cadence
aliases:
  - satellite-publish-cadence
  - admin-pbn-drip
  - pbn-drip
description: |
  Runs the publish cadence cadence engine for satellite-network sites that are live or handed off. Verifies at least one qualifying site exists, passes through to write-satellite-publish-cadence with the active network handoff, appends the emitted cadence record to drip_history, and regenerates STATUS.html. Never runs drip suggestions for non-live networks and never mutates deploy or teardown state.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash]
argument-kind: positional
user-invocable: true
intent_id: drip
---

# admin-satellite-publish-cadence

Runs the drip cadence engine for the active network after verifying at least one site is live or handed off.

## Process

This command takes no arguments; `$ARGUMENTS` is empty.

1. Resolve the active network ledger at `.spec/workspaces/seo/satellite-network/<network_id>/ledger.json`.
2. Require at least one site in `live` or `handed_off`.
3. Run the engine over Bash: `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <network_id> --apply`. The engine resolves that network's control-root `satellite-network-config.json` and `ledger.json` through `lib/network-paths.ts`. Never invoke the `Skill` tool for this work.
4. Build the receipt `{network_id, cycle_id, sites, status}` from the engine exit code, the last `drip-cadence.log.jsonl` line, and the ledger:
   - exit 0 with the log entry's `cycle_id` set: `status` `opened`; `cycle_id` is that id; `sites` is the committed site ids.
   - `UPDATE_CYCLE_OPEN` on stderr: `status` `open_exists`; `cycle_id` and `sites` come from the ledger's open cycle (the open site ids).
   - exit 0 with `cycle_id` `null` (no committed cycle, or a 0.3.0 ledger): `status` `none`; `cycle_id` `null`; `sites` `[]`.
   - any other failure surfaces to the operator; no receipt is built.
5. Append the emitted cadence record to `drip_history`.
6. Regenerate STATUS.html through the satellite-network wrapper.
7. Return the receipt as final output followed by the parent-entry block below.

## Parent entry

Print this command verbatim after the receipt so the parent session can run it:

`bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id>`

No `--at`: entry lands on the blueprint's first phase. The parent skips entry when the workspace `state.md` already records `blueprint: satellite-network-v2` with the same `network_id` binding and a `phase_entered_at` (epoch milliseconds) greater than `Date.parse(opened_at)` for the receipt's cycle; that run is already working the cycle. On `status: none` the parent enters nothing.

## Must Not

- Run drip suggestions for non-live networks
- Mutate deploy or teardown state
- Invoke the `Skill` tool; the engine runs through Bash only
