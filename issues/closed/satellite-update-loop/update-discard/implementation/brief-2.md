# Brief 2: approve intent flag and intent tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-discard`. Plan (read-only): `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-update-loop/update-discard/plan.md`.

## 1. Goal

Implement plan steps 5-6: the D6 shared exports plus `--from-recorded-intent` in the approve gate script, the approve SKILL.md flag text, and every intent-approve test. Decisions D6, D7, D11 plus note N6. Brief 1 (discard script, fixture helper) is landed; reuse both.

## 2. Numbered acceptance criteria

1. Normal approval is behavior-identical: existing callers and the blueprint test pass unchanged, and the unfiltered assertion checks every config site as before.
2. `--from-recorded-intent <network_id>` approves on full match (open-site set plus per-site build-record and dist hashes plus passing envelope) and consumes the intent in the same run; a rerun after completion is a no-op success.
3. Any first difference (site-set drift, hash drift, failing envelope) refuses naming it and writes nothing; the gate stays pending for the operator.
4. A cycle needing purchase caps refuses `PURCHASE_CAPS_MISSING`; passing caps flags with the intent flag halts `FROM_RECORDED_INTENT_TAKES_NO_CAPS` before any write.
5. Crash reruns: approved-gate-plus-intent-set consumes exactly once; consumed-intent reruns succeed silently; absent intent with a pending gate refuses `GATE_INTENT_MISSING`; a stopped gate refuses `INTENT_GATE_STOPPED`; an unconsumable intent refuses `INTENT_CONSUME_BLOCKED`.
6. `skills:scan` and `skills:typecheck` pass.

## 3. Read-first list

- plan.md D6, D7, D11, note N6, and the concrete scenario
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (the assertion and purchase block to reuse)
- `.claude/skills/admin-satellite-discard/test/fixture.ts` (brief 1 helper to extend additively)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`setGateIntent`, `affectedSites`)
- `.claude/skills/_shared/libraries/build-record.ts` (`buildRecordFileHash`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (approve deletes the gate; stop keeps it)
- `.claude/hooks/infrastructure/phase-actor.ts` (state snapshot and effective-phase resolution for the consume check)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- Approve `resolve-gate.ts`: export `assertReviewedBuilds(networkId, ledger, config, onlySiteIds?: readonly string[])` where the default checks all config sites and a filter restricts both the per-site loop and P2 pairs to sites inside the filter; export `isCheckpointPending(gate)` as `gate !== null && gate.status !== 'stopped'`; add `export async function approveSatelliteGateFromIntent(networkId: string, nowIso: string = new Date().toISOString()): Promise<void>` implementing D7/N6 (missing-intent cases, stopped-gate refuse, equality prechecks refusing `GATE_INTENT_MISMATCH`, delegation to `approveSatelliteGate(networkId, nowIso)` with no caps, then the consume step guarded by null gate plus the v2 tuple past `network-human-gate` with `phase_entered_at` after `recorded_at`); CLI form `resolve-gate.ts --from-recorded-intent <network_id>` with the N6 caps-exclusive halt.
- Approve `SKILL.md`: document the flag (prechecks, no caps, two steps, rerun safety) matching the code exactly.
- Discard `test/fixture.ts`: additive helpers for gate state (checkpoint set, state.md tuple for `network-human-gate`), intent-bearing cycles, and re-reviewed envelopes covering peers.
- Discard `test/*.test.ts`: add the criteria 2-5 tests, running the real approve script as a subprocess where a CLI exists and importing the function otherwise.

## 5. Do-not, reasons and exceptions

- Do not duplicate the approval checks; delegate to `approveSatelliteGate`, because two copies drift and this leaf exists to bind one evidence path. Exception: a revised brief from B.
- Do not touch the reject script or the discard script; briefs 3 and 1 own them, because shared gate edits conflict. Exception: a revised brief from B.
- Do not change normal-approval behavior, output, or return type; criterion 1 requires it identical, because the blueprint regression test pins it. Exception: a revised brief from B.
- Do not edit `issues/` anywhere or commit; B owns artifacts and the branch. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: one evidence path stays single-sourced, gate edits stay single-owner, legacy approval stays pinned, artifacts stay with B. Exceptions restated: only a revised brief from B, and never for `issues/` edits or commits.

## 6. Ordered steps

1. Shared exports (criterion 1): add the filter param and pending export with tests proving unfiltered behavior identical, then run the blueprint test until green. (~1 file, under 6 turns.)
2. Flag plus match path (criterion 2): write the match/consume/no-op tests first, watch them fail, then implement the flag until green. (~2 files, under 10 turns.)
3. Refusals plus crash reruns (criteria 3-5): write the drift, caps, missing-intent, stopped-gate, and consume-blocked tests first, then implement until green. (~2 files, under 10 turns.)
4. SKILL.md text plus scans (criterion 6): document the flag, run `skills:scan` and `skills:typecheck` until green. (~1 file, under 5 turns.)
5. Run section 7 and paste results.

## 7. Commands

```sh
export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit (not the full suite): `bun test ./.claude/skills/admin-satellite-discard/test/`, `bun run test:satellite-network-blueprint`, `bun run skills:scan`, `bun run skills:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red-then-green evidence per step and the section 7 output. Large logs go to `/tmp/update-discard-brief2-*.log`, never into the repo.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitation or none known>
Unverified criteria: <criterion and why, or none>
