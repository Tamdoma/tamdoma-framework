# Review A: update-discard

Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`. Reviewed head: `014638860` (clean tree, diff only). No debate artifacts (`debate: "no"`), as expected.

## Evidence

- Diff read in full: discard-update.ts (new), approve/reject resolve-gate.ts diffs, site-state edge, deployed-snapshot export, SKILL.md/runbook/index/registry/package.json edits, 6 test files + fixture.ts.
- `bun test ./.claude/skills/admin-satellite-discard/test/`: 44 pass, 0 fail (rerun 2026-09-28 in review).
- AREA.md (`.claude/skills/AREA.md`): all 13 named paths exist from repo root.
- Report's verification claims cross-checked where material: `framework:verify:core` failures claimed pre-existing base breakage (lint, cf-workers-deploy, vocabulary-enums); unchanged diff = accepted evidence per A9's no-new-failures reading; not rerun.
- No `checks` entry was rerun for docs; none needed beyond the suite.

## Verdict: ready

### Findings

None blocking. Cross-checks that passed:

- D1 split honored: `snapshotTreeHash` preserves the `rel:digest` byte format (hashTree delegates, no byte change); ledger dist uses shared `treeHash`. Verified `meta.tree_hash` comparison in tests.
- D2/D3: one `updateNetworkLedger` mutate appends `site-render` then `update-discard` with `input_hash` = prior completed render output; `halted -> live` edge added (site-state.ts:28) and applied only when row is `halted`, clearing `halt_reason`; other rows byte-identical (test asserts `row2` equality).
- D4: `UPDATE_RUN_IN_PROGRESS` resolves `network-human-gate` index from effective phases, not hardcoded; passes at/after the gate and on absent/unparseable state.md.
- D5/N1: legacy and no-cycle paths keep the original two lines and `DONE`; `Promise<RejectReceipt | void>` union verified by in-process probe test returning void.
- D6/D7: filtered `assertReviewedBuilds` + `isCheckpointPending` reused, not duplicated; intent compare uses recorded `discard_sites ∪ halt_sites` set on rerun (test proves no false mismatch after a discard); consume requires gate gone + state.md past gate with `phase_entered_at > recorded_at`; caps flag refuses before any write.
- D8/N4/N5: restart rule is first inside restore, after refusals; all three crash states plus corrupted-T covered by hand-crafted tests; `O`-only halt `DISCARD_RESTART_STATE` present.
- D12: only `<network_root>/08-review/repairs.json` removed; post-delete approve fails `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID` (tested).
- A5/A6/A8: receipt printed as one JSON line with `reenter: review-prep|null`; rerun skips pass (rerun-reject test shows idempotent receipt with envelope already gone); all listed edge cases have a dedicated test, including peer byte-identity, second-discard `NO_OPEN_UPDATE`, empty `affectedSites`, live-stays-live with empty `staleBuildInputs`, and no `deploy_pending.json`.
- Refusals write nothing: each refusal test hashes the whole temp tree before/after.
- Skill registry/docs: discard skill + alias registered in blueprint probe, help SKILL.md, runbook, status-report header, `test:satellite-update-discard` wired into `framework:verify:core` tail; counts bumped 87→88 (pins test + reference-index); context-loading-coverage row is generated output kept consistent.

### Nits

- None recorded.

### Notes

- L1 (whole-network 0.4.0 reject re-reviews instead of freezing) is a documented plan limitation, tested as such.
- `framework:verify:core` red baseline is out of scope; no new failures attributed to this leaf.
