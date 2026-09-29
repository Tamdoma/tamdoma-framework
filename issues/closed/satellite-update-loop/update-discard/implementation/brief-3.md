# Brief 3: reject branch and reject tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-discard`. Plan (read-only): `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-update-loop/update-discard/plan.md`.

## 1. Goal

Implement plan steps 7-8: the 0.4.0 reject branch, the reject SKILL.md branch text, and every reject test. Decisions D5, D6, D7, D11 plus notes N1, N2. Briefs 1 and 2 (discard script, shared approve exports, fixture helper) are landed; reuse all three.

## 2. Numbered acceptance criteria

1. A 0.3.0 ledger keeps legacy behavior exactly: halt rows, approve for named sites, stop for empty, `DONE` output, void return, no `update_cycles` key.
2. A 0.4.0 ledger with no update cycle uses legacy semantics per N1.
3. The 0.4.0 branch records the intent before any site change, splits named sites into discard versus halt sets, discards only still-open discard sites, halts the rest, resolves `stop` only when a gate is pending, never resolves `approve`, and prints one JSON receipt line with correct `reenter`.
4. Rerun safety: same-args rerun after completion succeeds with identical end state; crafted intent-set plus first-site-discarded plus envelope-deleted state reruns without the evidence check and discards only the second site; mismatched targets refuse `GATE_INTENT_MISMATCH`; unknown named sites halt `SATELLITE_SITE_NOT_FOUND` with no write; a non-named dist change halts with zero writes.
5. One test each: mixed cycle/non-cycle split; partial reject records kept-site hashes and returns `reenter: review-prep`; all-open reject returns `reenter: null`.
6. `skills:scan` and `skills:typecheck` pass.

## 3. Read-first list

- plan.md D5, D6, D7, D11, notes N1, N2, limitation L1
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` (current 13-line file to extend)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (brief 2 exports: filtered assertion, `isCheckpointPending`)
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` (`discardUpdate` to call per site)
- `.claude/skills/admin-satellite-discard/test/fixture.ts` (brief 1 helper to extend additively)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`setGateIntent`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- Reject `resolve-gate.ts`: `export interface RejectReceipt { network_id: string; cycle_id: string; discarded: string[]; halted: string[]; reenter: 'review-prep' | null }`; `export async function rejectSatelliteGate(networkId: string, siteIds: string[], reason: string, nowIso: string = new Date().toISOString()): Promise<RejectReceipt | void>` dispatching on `ledgerBuildContract` (0.3.0 and no-cycle 0.4.0 keep legacy lines and `DONE`); the 0.4.0 branch runs N2 validation, the D7 intent step (filtered evidence check over non-named sites, skipped when all sites are named or an equal-targets intent exists; named-set versus stored-union comparison), per-site `discardUpdate` for still-open discard sites, `writeHaltReasons` for halt sites when non-empty, `stop` when `isCheckpointPending`, and the receipt from the stored intent's site list; CLI args unchanged (`networkId, reason, ...siteIds`) printing `DONE` on legacy paths and one JSON line on the 0.4.0 path.
- Reject `SKILL.md`: document the 0.4.0 branch (intent first, split, stop-only, receipt, `reenter`) matching the code exactly.
- Discard `test/fixture.ts`: additive helpers for intent-bearing and partial-discard states as needed.
- Discard `test/*.test.ts`: add the criteria 1-5 tests, running the real reject script as a subprocess.

## 5. Do-not, reasons and exceptions

- Do not change the discard script or the approve script; briefs 1 and 2 own them, because shared gate edits conflict. Exception: a revised brief from B.
- Do not change legacy output or behavior by one byte; criteria 1-2 pin it, because existing operators and the blueprint test depend on it. Exception: a revised brief from B.
- Do not resolve `approve` on the 0.4.0 path under any condition; the envelope is gone, so approval would certify missing evidence. Exception: a revised brief from B.
- Do not edit `issues/` anywhere or commit; B owns artifacts and the branch. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: gate edits stay single-owner, legacy behavior stays pinned, approval without evidence stays impossible, artifacts stay with B. Exceptions restated: only a revised brief from B, and never for `issues/` edits or commits.

## 6. Ordered steps

1. Legacy paths (criteria 1-2): write the 0.3.0 and no-cycle tests first, then implement the dispatch until green plus the blueprint test. (~2 files, under 8 turns.)
2. Intent branch (criterion 3): write the record-first, split, stop-only, and receipt tests first, watch them fail, then implement until green. (~2 files, under 10 turns.)
3. Reruns and splits (criteria 4-5): write the crafted-rerun, mismatch, unknown-site, no-write, and one-per-case tests first, then implement until green. (~2 files, under 10 turns.)
4. SKILL.md text plus scans (criterion 6): document the branch, run `skills:scan` and `skills:typecheck` until green. (~1 file, under 5 turns.)
5. Run section 7 and paste results.

## 7. Commands

```sh
export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit (not the full suite): `bun test ./.claude/skills/admin-satellite-discard/test/`, `bun run test:satellite-network-blueprint`, `bun run skills:scan`, `bun run skills:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red-then-green evidence per step and the section 7 output. Large logs go to `/tmp/update-discard-brief3-*.log`, never into the repo.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitation or none known>
Unverified criteria: <criterion and why, or none>
