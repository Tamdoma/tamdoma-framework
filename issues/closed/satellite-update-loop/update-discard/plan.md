# Plan: update-discard

Direct synthesis (state.yaml `debate: "no"`). No positions or rebuttals exist. Sources: brief.md, design.md, live code at worktree base `d72d70c2f`. All dependency surfaces below were read at that base and are present, so implementation needs no ordering wait. Merge still waits for blueprint-route per state.yaml.

## Read-first paths

1. `.claude/skills/AREA.md` (skill scan and typecheck commands)
2. `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (openCycleSite, closeCycleSite, setGateIntent, affectedSites)
3. `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` (snapshot layout, currentSnapshot)
4. `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (updateNetworkLedger, phase-log shape)
5. `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (transition table)
6. `.claude/skills/_shared/libraries/build-record.ts` (ledgerBuildContract, buildRecordFileHash, staleBuildInputs)
7. `.claude/skills/_shared/libraries/satellite-review-records.ts` (parseReviewEnvelope, reviewFreshness)
8. `.claude/skills/_shared/libraries/tree-hash.ts` (dist hashing)
9. `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (checks to reuse, not duplicate)
10. `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (gate lifecycle, withProgression)
11. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase order, review-prep entry)
12. `.claude/workflow/skill-shape-contract.md` (SKILL.md contract)
13. `learnings/LESSONS.md` (2026-09-13 enumeration drift, leaf-artifact checkout, bun-test `./` prefix, `as unknown` fixture casts)

## Needed interfaces

- `openCycleSite`, `closeCycleSite`, `setGateIntent`, `affectedSites` from update-cycle.ts
- `currentSnapshot`, `deployedSnapshotRoot`, plus new `snapshotTreeHash` export (D1) from deployed-snapshot.ts
- `readNetworkLedger`, `readSatelliteConfig`, `updateNetworkLedger` from satellite-ledger.ts
- `networkArtifactRoot`, `networkLedgerPath`, `siteArtifactRoot` from network-paths.ts
- `ledgerBuildContract`, `parseBuildRecord`, `buildRecordFileHash`, `staleBuildInputs`, `SITE_RENDER_PHASE` from build-record.ts
- `parseReviewEnvelope`, `reviewFreshness` from satellite-review-records.ts
- `treeHash` from tree-hash.ts
- `getCheckpointGate`, `resolveCheckpointGate` from hook-state (tests also use `setCheckpointGate`)
- `getStateMdPath` from hook-state-core; `parseWorkspaceStateSnapshot`, `parseEffectivePhases` from phase-actor.ts
- `DEPLOY_PENDING_PATH` from dev-cf-pages-deploy/scripts/libraries/paths.ts
- `canTransitionSiteState` from site-state.ts
- New exports from approve resolve-gate.ts: filtered `assertReviewedBuilds`, `isCheckpointPending` (D6)
- `TAMDOMA_TEST_SPEC_ROOT` plus `createTempProjectRoot` for test isolation of state.md and hook state

## Decisions

- D1: Two hash algorithms, split by use. The staged-tree check uses deployed-snapshot's own tree-hash bytes format, exported as `snapshotTreeHash` (one additive export, no logic change). The ledger dist hash uses shared `treeHash` on `07-build/dist`. Reason: the two formats differ live (`rel:digest` vs `rel\0digest`), so checking `meta.tree_hash` with shared `treeHash` would always mismatch. Post-swap `S` is verified with `snapshotTreeHash` excluding `09-maintenance/`.
- D2: One `updateNetworkLedger` mutate per discard appends two entries in this order: `site-render` (`completed`, `output_hash` = restored dist hash, `error` = null), then `update-discard` (`site_id` set, `completed`, `output_hash` = restored dist hash, `error` = reason). Both carry `input_hash` = the previous completed `site-render` `output_hash` for that site (empty string when none), current timestamps, empty deliverables. Same mutate applies D3 and `closeCycleSite(..., 'discarded')`.
- D3: Site-row rule inside the D2 mutate. When the row is `halted`, move `halted -> live`, delete `halt_reason`, stamp `last_updated_at`/`updated_at`. When the row is any other state, leave the row untouched (no transition, no stamp). A missing site row halts `SATELLITE_SITE_NOT_FOUND` in the refusal step, before any write.
- D4: `UPDATE_RUN_IN_PROGRESS` reads state.md through `getStateMdPath` plus `parseWorkspaceStateSnapshot`/`parseEffectivePhases`. It refuses only when mode is blueprint, blueprint is `satellite-network-v2`, `blueprint_bindings.network_id` equals this network, and `current_phase_index` is below the index of `network-human-gate` resolved from the effective phases (11 at HEAD, never hardcoded). Absent, unparseable, or differently bound state.md passes.
- D5: Reject dispatches on `ledgerBuildContract`. A 0.3.0 ledger keeps today's lines and prints `DONE`; a 0.4.0 ledger runs the five-step branch and prints the receipt as one JSON line. Signature is `Promise<RejectReceipt | void>` (void on the legacy path). Review note: design.md shows `Promise<RejectReceipt>`; the union keeps the legacy path byte-identical.
- D6: No duplicated approval logic. Approve's `resolve-gate.ts` exports `assertReviewedBuilds(networkId, ledger, config, onlySiteIds?)` (default all config sites; P2 coverage restricted to pairs inside the filter) and `isCheckpointPending(gate)` (`gate !== null && gate.status !== 'stopped'`). Reject step 1 calls the filtered form over non-named sites. `--from-recorded-intent` step 1 runs D7 prechecks then delegates to the existing `approveSatelliteGate(networkId, now)` with no caps, so readiness, TTL, repairs, P2, purchase/caps-refuse, gate resolve, and state write are literally the same code. Normal approval calls with no filter and behaves identically.
- D7: Intent equality and consumption. Reject rerun compares the named-site set against stored `discard_sites ∪ halt_sites` as sets (not the recomputed split, since an already-discarded site would otherwise flip to `halt_sites` and false-trigger `GATE_INTENT_MISMATCH`). `--from-recorded-intent` step 1 requires: last cycle holds `gate_intent` (absent intent with a pending gate refuses `GATE_INTENT_MISSING`; absent intent with no pending gate is a no-op success), open-site id set equals intent site id set, and current `buildRecordFileHash` plus dist hash equal the recorded pair per site; the first difference is named and nothing is written. Step 2 consumes (`setGateIntent(cycle, null)`) only when intent is set, the gate is null (approve deletes it; a stopped gate refuses), and the state.md tuple shows satellite-network-v2 bound to this network past `network-human-gate` with `phase_entered_at` after `gate_intent.recorded_at`. Otherwise it refuses with the reason named and writes nothing. One invocation normally runs step 1 then step 2; each is skipped when already done.
- D8: Discard restart rule is a pure function of directory presence, checked first on every run: `T` present and `O` absent means delete `T` and rebuild from step 1 (covers staged corruption); `O` present and `S` absent means continue at rename `T -> S`; `O` and `S` present means verify `S` with `snapshotTreeHash`, then remove `O`. Order stays restore, envelope delete (`rm --force`, absent is fine), then the D2 ledger call, so the cycle entry stays `open` until all bytes are done and a post-ledger rerun cleanly reports `NO_OPEN_UPDATE`. No test-only crash hooks in production code; tests hand-craft the three restart states plus a corrupted `T`, which exhausts the rule.
- D9: Tests are `bun test` files under `.claude/skills/admin-satellite-discard/test/`, one test per brief criterion 8 case, running the real scripts as subprocesses against `createTempProjectRoot` trees with `TAMDOMA_TEST_SPEC_ROOT` isolating state.md and hook state (inherited env makes parent-set gates visible to children). The "rerun skips the evidence check" case proves it by deleting the envelope in the crafted partial state before rerunning. Fixtures are fully typed (no `as unknown` casts per the 2026-09-13 lesson) with `site_url`, build record, dist, audit payload, capture manifest, and envelope hashes kept mutually consistent.
- D10: The new skill mirrors `admin-satellite-reject` frontmatter (fork lane, `Read, Write, Bash`, positional `$ARGUMENTS`, aliases `satellite-discard` only). Registry updates ride with it: `satelliteSkillNames`/`satelliteAliases` in test-satellite-network-blueprint.ts, the help command list, the runbook Commands table, and `skill-dependencies.yaml` regeneration if `contracts:verify` reports stale.
- D11: Determinism and refusal shape. `discardUpdate`, `rejectSatelliteGate`, and the intent-approve function take `nowIso = new Date().toISOString()`. Every refusal halts as `HALT: <CODE>: network_id=<n> site_id=<s> path=<deciding path> <detail>` (add `siteIds=<csv>` for reject-level refuses). `SNAPSHOT_INVALID` from `currentSnapshot` is caught and re-halted in that shape. Passing caps flags together with `--from-recorded-intent` halts `FROM_RECORDED_INTENT_TAKES_NO_CAPS` before any write.
- D12: Envelope deletion only removes `<network_root>/08-review/repairs.json`. Post-delete approval failure needs no extra code (`parseReviewEnvelope` throws, surfacing `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID` until the review gate rewrites the envelope). The restored site review binds the snapshot hashes by being restored bytes.

## Concrete scenario

Network `net-99` has `site-1` and `site-2` with open cycle `c7`, both reviewed, gate pending at `network-human-gate`. The operator rejects `site-1` with reason `copy regression`. Reject checks `site-2` against the current envelope, records intent (`discard_sites: [site-1]`, `sites: [site-2 hashes]`), discards `site-1` (artifacts restored, ledger reconciled, entry `discarded`, envelope deleted), resolves `stop`, and returns `reenter: review-prep`. The parent re-enters at `review-prep`; phases 9-11 re-review `site-2` against restored `site-1` captures and write a new envelope. `admin-satellite-approve --from-recorded-intent net-99` finds open sites `[site-2]` with equal hashes and a passing envelope, resolves `approve`, then consumes the intent. A direct discard of `site-2` during the re-review refuses `UPDATE_RUN_IN_PROGRESS`.

## Acceptance criteria

- A1 (brief 1): each of the five refusals plus wrapped `SNAPSHOT_INVALID` exits nonzero, names network/site/path, and changes zero bytes (tree hashes before/after identical), including direct discard while v2 sits at `review-prep`.
- A2 (brief 2): post-restore root (minus `09-maintenance/`) hashes equal to `meta.tree_hash` via D1; cycle-added files gone; `09-maintenance/` byte-identical.
- A3 (brief 3): one ledger call appends both D2 entries, transitions only `halted -> live` with reason cleared, closes only that site to `discarded`; `halted` gains the `live` edge; all other rows and cycle fields identical.
- A4 (brief 4): envelope file gone; approval fails until re-review; restored site review bytes equal the snapshot's.
- A5 (brief 5): reject follows record-intent-first order with `GATE_INTENT_MISMATCH` on target drift, skips done steps on rerun, stops (never approves), prints the D5 receipt with correct `reenter`; 0.3.0 ledgers byte-identical.
- A6 (brief 6): re-entry plus `--from-recorded-intent` approves on match, refuses naming the first difference on drift, consumes exactly once across crash reruns, and refuses `PURCHASE_CAPS_MISSING` when caps are needed.
- A7 (brief 7): `skills:scan` and `contracts:verify` pass with the new skill whose only process step is the script.
- A8 (brief 8): one test per listed case, all green, including the three restart states, corrupted-stage rebuild, peer-untouched byte identity, second-discard `NO_OPEN_UPDATE`, empty `affectedSites`, live-stays-live with empty `staleBuildInputs`, mixed discard/halt split, dist-changed halt with no write, last-site `reenter: null`, all four crash-rerun sequences, and no `deploy_pending.json` after deploy/snapshot/update/discard.
- A9 (brief 9): `bun run hooks:typecheck`, `bun run hooks:verify`, and `framework:verify:core` pass.

## Ordered checklist

1. `.claude/workspaces/seo/satellite-network/lib/site-state.ts`: add `live` to `halted` edges. Covers A3 edge. Done when `canTransitionSiteState('halted','live')` is true and no other row changes.
2. `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`: additive `snapshotTreeHash` export of the existing tree-hash function. Covers A1/A2. Done when the discard script imports it and no hash bytes change.
3. `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` (new): `discardUpdate` plus CLI `bun discard-update.ts <network_id> <site_id> <reason>` implementing D1/D2/D3/D4/D8/D11/D12. Covers A1-A4. Done when refusals, restore, single ledger call, and envelope delete behave per D-decisions.
4. `.claude/skills/admin-satellite-discard/SKILL.md` (new): usage, refusal codes, receipt shape per D10. Covers A7. Done when `skills:scan` passes.
5. `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`: add D6 exports and the `--from-recorded-intent <network_id>` flag implementing D7/D11. Covers A6. Done when normal approval is behavior-identical and the flag path approves/consumes/refuses per D7.
6. `.claude/skills/admin-satellite-approve/SKILL.md`: document the flag (prechecks, no caps, two steps). Covers A6 text. Done when it matches implementation exactly.
7. `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`: 0.4.0 branch per D5/D6/D7/D11, legacy path untouched. Covers A5. Done when receipt, stop-only resolve, rerun skips, and legacy `DONE` all hold.
8. `.claude/skills/admin-satellite-reject/SKILL.md`: document the 0.4.0 branch (intent first, discard/halt split, stop-only, receipt/`reenter`). Covers A5 text. Done when it matches implementation exactly.
9. Registry and wiring: add the skill to `satelliteSkillNames`/`satelliteAliases` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; add `test:satellite-update-discard` (`bun test ./.claude/skills/admin-satellite-discard/test/`) to package.json and append it to `framework:verify:core`; regenerate `skill-dependencies.yaml` only if `contracts:verify` reports stale. Covers A7/A9. Done when all four scans pass.
10. `.claude/skills/admin-satellite-discard/test/*.test.ts` (new): A8 cases per D9. Done when every A8 bullet has exactly one failing-without-the-fix test and the suite is green.
11. Verify per A9 plus the A7 scans and the legacy regression `bun run test:satellite-network-blueprint`.

## Docs affected

- Agent doc `.claude/skills/admin-satellite-discard/SKILL.md`: new operator usage for the discard command.
- Agent doc `.claude/skills/admin-satellite-reject/SKILL.md`: 0.4.0 intent/discard/receipt branch.
- Agent doc `.claude/skills/admin-satellite-approve/SKILL.md`: `--from-recorded-intent` flag.
- Agent doc `.claude/skills/admin-satellite-help/SKILL.md`: `/satellite-discard` row plus description.
- Human doc `.claude/workspaces/seo/satellite-network/runbook.md`: Commands-table discard row and 0.4.0 reject/approve notes.
- No other agent or human doc is affected.

## Open limitation

- L1: Whole-network reject (no named sites) on a 0.4.0 ledger records an intent over all open sites, stops the gate, and returns `reenter: review-prep`, so it re-reviews everything instead of freezing. A true 0.4.0 freeze needs every open site named (yielding `reenter: null`) or a later leaf; this plan does not add that path.

## Verification

- `bun run skills:scan` and `bun run contracts:verify` (A7, after steps 4 and 9).
- `bun test ./.claude/skills/admin-satellite-discard/test/` (A8).
- `bun run test:satellite-network-blueprint` (legacy reject/approve regression).
- `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify:core` (A9).

## Credentials and dependencies

- Brief Needs is None and the design names no variable; no env check is required.
- No execution ordering: every interface above was verified present at base `d72d70c2f`. Merge ordering stays in state.yaml (`blocked-by: blueprint-route`).

## Implementation notes (2026-09-28)

- N1 refines D5: a 0.4.0 ledger with no update cycle uses legacy semantics (halt named sites, resolve approve when sites named else stop, print `DONE`, return void). No cycle exists to attach an intent to, and no update is in flight.
- N2 refines plan step 7: reject step 1 validates every named site exists in `ledger.sites` before the intent write; an unknown site halts `SATELLITE_SITE_NOT_FOUND` with no write.
- N3 refines plan step 3: the discard CLI prints its result as one JSON line.
- N4 refines D8: refusals run before the restart rule (design Order step 1 before step 2), keeping refusal no-write purity; the restart rule is first inside restore.
- N5 refines D8: `O`+`S` present with an `S` hash mismatch halts without deleting `O`; `O` present with `S` and `T` both absent halts `DISCARD_RESTART_STATE` (unreachable via script crashes).
- N6 refines D7/D11: the flag CLI form is `resolve-gate.ts --from-recorded-intent <network_id>`; absent intent with no pending gate is a no-op success; a stopped gate refuses `INTENT_GATE_STOPPED`; an unconsumable intent refuses `INTENT_CONSUME_BLOCKED`.
