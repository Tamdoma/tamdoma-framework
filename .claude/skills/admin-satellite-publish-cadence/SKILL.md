---
name: admin-satellite-publish-cadence
aliases:
  - satellite-publish-cadence
  - admin-pbn-drip
  - pbn-drip
description: |
  Runs the publish cadence for satellite-network sites that are live or handed off. Verifies at least one qualifying site exists, dispatches write-satellite-publish-cadence to write the network's drip-proposal.json, runs the cadence engine once over that proposal, appends the emitted cadence record to drip_history, and regenerates STATUS.html. Never runs drip suggestions for non-live networks and never mutates deploy or teardown state.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash, Skill
output-type: artifact
workspace: admin
context: fork
allowed-tools: [Read, Write, Bash, Skill]
argument-kind: positional
user-invocable: true
intent_id: drip
---

# admin-satellite-publish-cadence

Runs the publish cadence for the active network after verifying at least one site is live or handed off.

## Process

This command takes no arguments; `$ARGUMENTS` is empty.

1. Resolve the active network ledger at `.spec/workspaces/seo/satellite-network/<network_id>/ledger.json`.
2. Require at least one site in `live` or `handed_off`.
3. Produce the network proposal. Cross to `write-satellite-publish-cadence` through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument. The producer writes `<networkControlRoot>/drip-proposal.json` and nothing else. A missing proposal, or one whose `input_binding` disagrees with the ledger, fails by name when the engine reads it; there is no template fallback.
4. Run the engine over Bash exactly once, after the producer returns: `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <network_id> --apply`. The engine resolves that network's control-root `satellite-network-config.json`, `ledger.json`, and `drip-proposal.json` through `lib/network-paths.ts`.
5. Build the receipt `{network_id, cycle_id, sites, status}` from the engine exit code, the last `drip-cadence.log.jsonl` line, and the ledger:
   - exit 0 with the log entry's `cycle_id` set: `status` `opened`; `cycle_id` is that id; `sites` is the committed site ids.
   - `UPDATE_CYCLE_OPEN` on stderr: `status` `open_exists`; `cycle_id` and `sites` come from the ledger's open cycle (the open site ids).
   - exit 0 with `cycle_id` `null` (no committed cycle, or a 0.3.0 ledger): `status` `none`; `cycle_id` `null`; `sites` `[]`.
   - any other failure surfaces to the operator; no receipt is built.
6. Append the emitted cadence record to `drip_history`.
7. Regenerate STATUS.html through the satellite-network wrapper.
8. Return the receipt as final output followed by the parent-entry block below.

## Parent entry

Print this command verbatim after the receipt so the parent session can run it:

`bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id>`

No `--at`: entry lands on the blueprint's first phase. The parent skips entry when the workspace `state.md` already records `blueprint: satellite-network-v2` with the same `network_id` binding and a `phase_entered_at` (epoch milliseconds) greater than `Date.parse(opened_at)` for the receipt's cycle; that run is already working the cycle. On `status: none` the parent enters nothing.

## Must Not

- Run drip suggestions for non-live networks
- Mutate deploy or teardown state
- Run the cadence engine before the producer returns, or more than once per invocation
- Substitute a template or a hand-edited proposal when the producer fails
