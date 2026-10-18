# Forks merged, satellite-frozen-read (autopilot, origin/main a050863d7)

Sources: [forks-map-A](forks-map-A.md), [forks-map-B](forks-map-B.md). Tags name the slots that wrote the line.

## Stock and flow
- Status validates the whole config against today's 0.6.0 schema (`cast-satellite-status-report/scripts/preflight.ts:20`), then reads six fields (`gather-network-state.ts:152-158`) (A,B).
- A 0.5.0 config fails on exactly two errors, the version const and `link_payload_config`. Reproduced on the historical example from `3a60ccc27^`, and the real preflight halts with STATUS bytes unchanged (B P1).
- The 0.3.0 ledger passes today's ledger schema (A,B).
- Teardown reads its own small inventory `<network_root>/network-config.json` with no schema (`teardown-core.ts:423`). That is a different file from the operator config status reads (B F1, A).
- The decommission "Regenerate STATUS.html" step is prose. Teardown commits its result before any refresh, so the refresh halts and teardown is not rolled back (A,B F3).
- Link-plan versions, renderer and audit are separate boundaries and stay out of scope (B F2).
- Wrong target: "the input matches today's writer schema" instead of "each supported operation reads the version it promises to support" (A,B).

## Q-frozen
- Agreed: no config rewrite (frozen without migration, `issues/closed/legacy-route-retirement/remove-legacy-route/design.md:10`), no unsupported mode, no ledger-only status (A,B).
- Disputed shape:
  - A: status's existing check narrows to what it reads. Its read schema requires the six properties and takes each subschema by `$ref` into the writer's schema, so there is no second copy and every recorded version with those fields passes.
  - B: a version-keyed loader that keeps the historical schema under its version. B counts that as a loader rollout beyond the pilot, held for the operator comparison (`sysmap-merged.md:97,102`, `agent-latitude/CHART.md:28`).
- A's position on D2: the narrowed check adds no loader and no shape copy. It changes which properties status's existing validation requires. B to rebut.
- F6: status shows `current_state` and ignores teardown's top-level `tear_down_state` (`teardown-core.ts:762,878,898`, `gather-network-state.ts:150,304`), so a fresh STATUS can still misreport shutdown (B).
- Decommission wrappers: the refresh runs status after the teardown result. A refresh failure is reported as its own failure with the code, the teardown result stands, and teardown is not repeated (A,B).

## Q-alias
- The old blueprint was retired, not renamed. `remove-legacy-route/brief.md:24` requires `satellite-network` to fail like any unknown name, and v2 is a build route frozen networks cannot use (B F4, A).
- Agreed: no alias to v2 (A,B).
- Disputed:
  - A: no state write. The hook's refusal for a retired name says it was retired and that frozen networks use the direct shutdown and status commands. Direct mode already worked in the intake.
  - B: migrate the workspace's saved execution state out of the retired blueprint into direct operation (O6), with its transition contract settled first.

## Sensor
- The status fixture pairs a 0.6.0 config with a 0.3.0 ledger (`run-fixtures.ts:122,167`), and the shutdown proof never runs status (`shutdown-proof.ts:256,284,382`) (B F5).
- Add a recorded frozen cohort, produced by the old release's real writer with provenance, to the status suite. Run the real status refresh after stage 1, stage 2 and abort in the shutdown proof, and assert config bytes are unchanged (A,B).
- Live shutdown also needs account-access from satellite-deploy-truth. The local proof does not depend on it (B F8).

## Leaf split
- L1 frozen-status-read: read boundary, truthful teardown display, refresh failure handling, joined local proof (A,B).
- L2 retired-blueprint: refusal message (A) or state exit (B).
