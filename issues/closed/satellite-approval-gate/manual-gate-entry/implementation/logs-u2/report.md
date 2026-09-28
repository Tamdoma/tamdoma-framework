# U2 report — fixture TO_GATE production path

Commit: 78188b197f1fbe828800432806aa75c7cb09c610 — "manual-gate-entry u2: fixture TO_GATE production path" (1 file, +65/-2)

## Changed files and reasons
- .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts — TO_GATE block in runOnce only. Removed the direct setCheckpointGate call; now seeds the root sentinel (workspace: seo), workspace state.md at network-review-verify (index 10, satellite-network-v2, binding network_id), then advances via withLeaseLock + withProgression + parseEffectivePhases + advanceFromChecked + armManualCheckpointGate + applyPendingCheckpointToStateContent, and asserts the armed gate field by field plus STATUS-preapproval.html. execGate and the v1 setCheckpointGate line untouched.

## Tests run
- bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts --to-gate → exit 1, fails at per-site-audit BEFORE the TO_GATE block runs (see u2-report/fixture-run.log). Same failure reproduced at unmodified worktree HEAD and on main checkout 172cdc14c (u2-report/head-baseline.log, u2-report/main-baseline.log).
- bun run hooks:parity → exit 0, 17 pass / 0 fail (u2-report/parity.log).
- bun run contracts:verify → exit 0, warnings only in unrelated skill files, "contracts: ok" (u2-report/contracts.log).
- Isolated harness of the verbatim block (synthesized run root, real modules): armed gate {blueprint satellite-network-v2, phase network-human-gate, phaseIndex 11, skill manual, status awaiting_user}, state.md advanced to index 11 with folded pending_checkpoint, .hook-state.json under .spec/workspaces/seo/orchestrator/. Harness log not saved; reproduction described in u2-report/notes below.

## Known limitations
- The --to-gate acceptance run cannot reach the gate: per-site-audit fails upstream with planned_page_missing /valve-maintenance/dunbar-spring + /plumbing-fixtures-and-appliances-repair/mitman (planned 13, present 11). Pre-existing repo-wide break: seededParentOrder/seeded-hash-round-robin landed in f92040ce9 (page-records u3) after the recorded 07-build fixture was committed (f1b052c31), so generated sitemap/link-plan routes pair the two service_city pages opposite to the frozen dist tree. Fixing fixture data is outside U2 ownership (paths this unit owns: run-fixture-network.ts only).
- bun.lock was modified by bun install (dependency re-sort only); left uncommitted.

## Unverified criteria
- U2-4 first half (--to-gate exits 0 with network-human-gate pass row): unverified, blocked by the pre-existing per-site-audit failure described above. The TO_GATE block logic itself is verified by the isolated harness. U2-1, U2-2, U2-3 hold (grep + diff evidence in u2-report/u2.diff).

## Mismatch with brief vs live code
- Brief section 4 says import getStateMdPath from the hook-state.ts facade; the facade does not re-export it. Imported from hook-state-core.ts (which the read-first list also names). parseEffectivePhases likewise comes from phase-actor.ts.
- Bare blueprint names resolve only when a workspace is active (resolveBlueprint: active workspace → global → single cross-package match). With no workspace sentinel the production path returns 'unavailable', so the block first writes the root sentinel mode: direct / workspace: seo and calls paths.resetWorkspaceCache(). Consequently the armed gate lands in .spec/workspaces/seo/orchestrator/.hook-state.json while the step-table writes list says .spec/orchestrator/.hook-state.json; writes is report metadata, not runtime-enforced.
