# Fork map A, satellite-frozen-read (autopilot, origin/main a050863d7)

Facts gathered by Explore (Haiku), spot-checked by A where marked (checked).

## Stock and flow
- The only `INVALID_NETWORK_CONFIG` emitter is status preflight, which validates the whole config against the current 0.6.0 schema (`cast-satellite-status-report/scripts/preflight.ts:20`, checked). The schema has `_schema_version` const 0.6.0 and `additionalProperties: false` (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:6,36-38`).
- Status then reads six fields only: `client.industry`, `geography.city`, `geography.region`, `package.size`, `package.tier`, `cross_link_mode` (`gather-network-state.ts:153-158`, checked). Sites come from the ledger (`:129`).
- The ledger schema accepts 0.3.0 and 0.4.0 (`ledger.schema.json:22-26`), so a 0.3.0 ledger passes status preflight.
- Decommission reads `network-config.json` with plain `readJson`, no schema (`admin-satellite-network-decommission/scripts/teardown-core.ts:423`, checked), and uses `network_id`, `sites[]`, `cf_pages_project`, `cf_worker_name`, `hosting_platform`. It does not refuse 0.5.0.
- The decommission skills' "Regenerate STATUS.html" step is prose only (`admin-satellite-decommission/SKILL.md:39`, checked, same in stage2 `:35` and abort `:38`). No code calls status. So the shutdown lane does not halt in code. The agent running it hits the status halt and STATUS stays stale.
- No migration code exists for config or ledger.

## Wrong target
The status sensor validates "is this config valid under today's full schema", but the goal is "can status read the six fields it shows". The full-schema check turns every schema bump into a status outage on every older network. The same pattern in reverse: decommission reads with no check at all.

## Q-frozen
- O1 status validates only the fields it reads (a narrow read schema for those six fields, at the boundary). Every config version that has them passes. No version table, no second full schema copy. Removes the class: future bumps that leave these fields alone cannot break status.
- O2 version-keyed loader with one schema per recorded version. Keeps a schema copy per version forever, and the next bump needs another entry.
- O3 upgrade rewriting the config. Changes recorded inputs of a frozen network (intake says this is the harm).
- O4 document unsupported, decommission skips STATUS. Loses the status surface on every frozen network.
- Pick O1. Check with B: R1's "no loader rollout beyond the pilot" covers artifact-contract loaders. O1 is a narrower parse, not a new loader on that contract.
- The decommission STATUS step names its command: run `cast-satellite-status-report` (through admin status) and treat its failure as a halt of the step with the code, so it cannot silently go stale.

## Q-alias
- `unreadable-blueprint` comes from `phase-actor.ts:537,556` via `readBlueprint` (`blueprint-resolution.ts:331`). Name to file is `<name>.md` with no alias (`:73-74`). Blueprints dir holds only `satellite-network-v2.md`.
- A frozen 0.3.0 network takes only shutdown commands (`runbook.md:91`, checked), and the shutdown skills are not blueprint phases. So a blueprint-mode handoff on a frozen network has nothing valid to dispatch through v2.
- O5 alias `satellite-network` to v2. Points frozen networks at a route they may not enter.
- O6 the framework update migrates `state.md` to v2. Same misroute, plus a workspace write.
- O7 no alias. The hook's refusal names the rename and says a frozen network uses the direct shutdown commands. Smallest and true.
- Lean O7, pending B on whether any non-frozen network still names the old blueprint.

## Sensor
- A release check: each recorded fixture config version that the runbook still supports must pass every reader that the runbook allows on it. Belongs beside the status tests with a 0.5.0 fixture from a real old release.

## Leaf split
- L1 status-narrow-read (#194): status reads six fields through a narrow parse, 0.5.0 and 0.6.0 configs pass, and the decommission STATUS step runs status and halts on failure.
- L2 blueprint refusal message (#194 second observation), if O7.
