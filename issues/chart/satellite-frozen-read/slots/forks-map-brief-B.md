# Slot B: blind fork map, satellite-frozen-read (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/satellite-frozen-read/INTAKE.md` (#194) and its Agent findings. Open forks: `forks/frozen-loader.md`, `forks/blueprint-alias.md`. Earlier maps: `slots/map-merged.md` and rebuttals. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules` and `## After B's rebuttal` (R1 to R3: "no loader rollout beyond the pilot until the operator's comparison"). new-rules-pilot is now under `issues/closed/agent-latitude/new-rules-pilot/`. Repo at origin/main a050863d7.

Questions:
1. Stock and flow: which surfaces read the network config on a frozen 0.3.0 network (status report, the three decommission skills, anything else the runbook allows), and which config fields does each actually use? Is the 0.6.0 const the only refusal, or do other readers (ledger schema, link payload, renderer) also refuse 0.3.0/0.5.0 inputs?
2. Q-frozen: options (a) a version-keyed read-only loader for the fields those surfaces use, (b) an upgrade that rewrites the config, (c) status and shutdown stop reading the network config and use only the ledger and receipts, (d) a documented unsupported state where shutdown skips STATUS. What does each break or invite later (the next schema bump, recorded inputs changing, a second schema copy)? Does (a) count as a loader rollout under the R1 rule, and was the operator comparison done?
3. Does decommission step 4 halt or only leave STATUS stale today? Cite the code path.
4. Q-alias: `state.md` names `blueprint: satellite-network`, the hook rejects `unreadable-blueprint`. Options: an alias entry from the old name to v2, a state migration in the framework update, or the hook resolving frozen networks to a frozen blueprint. Does v2 even fit a frozen 0.3.0 network's allowed commands? Where is the rename recorded, and does framework-update-clean's handed work already cover renamed-file migration?
5. Sensor: what check would have caught "a schema bump ships with no reader for recorded older configs"? Name the existing test or release step it belongs in.
6. Any further fork, pitfall, wrong target, and the leaf split.

Cite path:line for every claim. Read-only or disposable local probes only. Write to `issues/chart/satellite-frozen-read/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
