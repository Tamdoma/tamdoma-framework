# Review A: cadence-ideation

Base `5a37b06bd`, reviewed head `4a832846d` (two trailer-only commits atop `80f097664`; effective diff base→`80f097664`). Reviewed the whole diff against plan.md decisions D1–D12 + Implementation notes, design.md, and report.md.

## Verification evidence (rerun on the reviewed head)

- `check proposal-boundary: 0` — 12/12 (implementation/check-proposal-boundary-1792343519776)
- `check recorded-chain: 0` — 2/2 (check-recorded-chain-1792343520230)
- `check appended-e2e: 0` — 4/4 incl. bound-fit (check-appended-e2e-1792344827797)
- `check arch-plan-dir: 0` — 152/152 (check-arch-plan-dir-1792344938098)
- `check site-draws-preview: 0` — 6/6 (check-site-draws-preview-1792344920697)
- `check drip-cadence-suite: 0` — `test:drip-cadence` green (check-drip-cadence-suite-1792344947918)
- `akrogon verify` — `verify cheap: 0`, leaf `80f097664` green (check-cheap-1792344985407)
- U4 worker checks in its worktree: capture 12/12, update-replay 26/26, status fixtures 51, blueprint 16 — cited in its report

## Findings

### Fix 1 — `admin-satellite-publish-cadence` step 6 double-writes `drip_history`

Realistic source: a real cadence run over a network with handed-off sites. Step 6 of the admin SKILL.md still reads "Append the emitted cadence record to `drip_history`" and the frontmatter description repeats it, but the engine's `applyCadenceCommit` now writes that item inside the same ledger update (plan D6). An operator or parent following the doc appends a second entry: every handed-off suggestion lands twice, doubling the recency set and corrupting the audit trail for criterion 5 (last-suggested). Consequence today: duplicate `drip_history` rows on every cadence run that includes a handed-off site. Fix: delete step 6 and the description's matching clause, or reword to "the engine appends the cadence record". Doc-level, criterion 5 + design D6.

### Fix 2 — Handed-off-only `--apply` writes no `drip_history`

Realistic source: a real cadence run on a network whose only processed full sites are `handed_off` (no live members), run with `--apply`. In `run-drip-cadence.ts` `commits` requires `cycleMembers.length > 0`, so `updateNetworkLedger` is never called and `handedOffHistory` is dropped: the run exits 0, the audit log records the run, and the identical proposal is accepted again verbatim on the next run — the recency criterion (brief 5, design D6 "record suggestion identities and time in `drip_history`") is silently unmet for the handed-off-only case. Consequence today: handed-off suggestions are re-suggested every cadence with no record. Fix: commit the history whenever `isCycleLedger && args.apply && (cycleMembers.length > 0 || handedOffHistory.length > 0)`; the history-only path cannot reuse `applyCadenceCommit` unchanged (it calls `openUpdateCycle` unconditionally, and a zero-site cycle is legal but noisy — a `drip_history`-only ledger update via `updateNetworkLedger` is cleaner). `cycle_id` stays `null` on that path. Criterion 5 + design D6.

### Nit 1 — `proposal-boundary.test.ts` `upgradeToProposalSurface` is now half dead code

After `be025aa14` regenerated the committed fixture to the canonical shape, the surface-upgrade helper's `rmSync`s and config-key deletions are no-ops; only the citations write and `config_hash` rebind remain live. The test still passes, so it's hygiene, but a reader can't tell which steps are load-bearing versus defensive. Deferred: the test's job is to fail if the regenerated fixture drifts, and the harmless strips do catch drift. Promote to Fix if a future regeneration lands a config the strips silently mask.

### Nit 2 — `readRecordedDilutorFits` verifies the proposal twice per plan run

U3's own L1: preview + plan each read and hash the file. Bounded and deterministic; promote only if the file grows enough to matter.

### Nit 3 — `dilutor_count_range` not enforced on `dilutor_fit`

The drip config schema carries no such key, so there is nothing to enforce against; `minItems: 1` plus network-plan's own bounds stand in. Recorded so review has it on the record, not as a defect.

### Nit 4 — `run-satellite-update-replay.test.ts` checkpoint allowlist still names `drip-suggestions.json`

The engine never writes it now, so the tolerance is dead weight in a test-owned file; no consequence today.

## Docs check

- `runbook.md`, `README.md`, `kit/quickref.md`, all 18 subroutines — consistent with the proposal contract; verified via `verify-shape` (18/18) and the blueprint probe.
- `admin-satellite-publish-cadence/SKILL.md` — correct on dispatch/engine order; step 6 is Fix 1.
- No `AREA.md` in the diff.
- `test-satellite-network-paths.ts`, `validate-handoff-schema.test.ts`, `fixtures-verify.test.ts`, blueprint probe — aligned with the retirement; each run green above.

## Test-Change trailers

Judged each trailer on the branch: all cite either the leaf's design retirement (pool/canned/bundle machinery), the fixture regeneration, or a planned-test correction. The two trailer-only commits (`1b185af64`, `4a832846d`) carry the complete list.

## Verdict

**fix** — two concrete defects (doc double-write instruction + dropped handed-off-only history commit) each with a realistic source and a named criterion.