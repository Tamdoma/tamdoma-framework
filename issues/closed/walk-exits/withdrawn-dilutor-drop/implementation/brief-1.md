# Sub-brief 1 (U1): dilutor-opener empty-candidate selection and withdrawn exemption

## 1. Goal

Implement plan U1 in `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`: exhaustion of a withdrawn-`replace_url` idea becomes a plannable empty-candidate outcome instead of feeding a halt; the identical-candidates refusal exempts withdrawn URLs; mutable re-share rewrites of empty lists count as replanned. Plan decisions: brief criteria 1/4/8, design B Y4, implementation notes N2/N3/N5.

## 2. Numbered acceptance criteria

1. `selectSwapCandidates` emits `lists`/`byIndex` for every covered idea even when other ideas in the same run exhaust (today pass 2 and the whole lists write are skipped whenever `exhausted` is non-empty). Pass 2 extends only covered ideas. `exhausted` keeps its current per-filter counts. Proof: the existing tests in `dilutor-opener-select.test.ts` stay green unchanged (d4 asserts only the exhausted idea's absence, which must remain true).
2. `repeatsRejectedCandidates` gains a fourth optional parameter `withdrawn: ReadonlySet<string>`; it returns false when `idea.replace_url` is in that set, identical behavior otherwise. Proof: the new red-first describe `repeatsRejectedCandidates withdrawal exemption` in the same file turns green.
3. In `recordSwapIdeas`, the `repeatsRejectedCandidates` call inside the re-share rewrite loop passes the ledger's withdrawn set (computed inside `recordSwapIdeas` from `current.withdrawn_dilutors`, same shape as the existing `withdrawnSet` in the drain block).
4. In `recordSwapIdeas`, `replannedPairs.add(rewrite.site_id + '/' + rewrite.replace_url)` moves out of the `if (next !== before)` change-detection block so an in-place rewrite whose list equals the stored list (e.g. an already-drained empty mutable re-selecting empty) still counts as replanned. The `receipt.reshared` push stays inside change detection (a no-op rewrite reports nothing).

These proofs run under section 7's command. A worker writes and edits no test: a planned test that is wrong or red returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (the whole file; key regions: `selectSwapCandidates` ~:462-560, `repeatsRejectedCandidates` ~:583, `recordSwapIdeas` rewrite loop ~:910-945)
- `.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` (the proof file; do not edit)
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` (integration consumer; do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` only.

Changes:
- `selectSwapCandidates`: restructure the tail so lists are always materialized for covered ideas. Today: `if (picks.size === ideas.length) { pass2; write lists } else { collect exhausted }`. Target: collect `exhausted` for unpicked ideas as today; run pass 2 over covered ideas only; write `lists`/`byIndex` for covered ideas regardless of `exhausted.length`. Careful: pass 2's round-robin loop currently assumes every idea has a `listOf` entry (`listOf.get(index)!`) — iterate only indices in `picks` and skip others. The disjointness guard (`!ideas.some(other... listOf.get(otherIndex)`) must tolerate ideas with no list (they hold nothing).
- `repeatsRejectedCandidates(existing, idea, citingSlugs, withdrawn?)`: early-false when `withdrawn?.has(idea.replace_url)`.
- `recordSwapIdeas`: in the rewrite loop, compute the withdrawn set once per mutate call (the drain block already builds `withdrawnSet` inside the same closure — reuse or recompute in scope), pass it as the fourth argument of the `repeatsRejectedCandidates` call. Move `replannedPairs.add(...)` to before the change check (it must still be inside the per-rewrite processing, after the kind/status guards, so only real rewrite attempts count).
- Nothing else. No signature changes beyond the one optional parameter. `collectPendingSwapIdeas`, `singleBlockers`, `needsSwapWrite`, `coveredCitingSlugs` are untouched.

Interfaces the wave-2 predeploy lane will consume (do not break): `selectSwapCandidates(ideas, pendingBySite, tally)` returning `{ lists, byIndex, exhausted }`; `repeatsRejectedCandidates` callable with 3 or 4 args. `rebalance-dilutors.ts` consumes `exhausted` and must see identical output when every exhaustion is non-withdrawn (its callers never pass withdrawal-empty ideas because rebalance's replace_urls are never withdrawn).

Chunks that must land first: none (wave 1). Shared test resources: none. Creation commit: cf643c890cb866e2a119d34cb85175759d91a4ab

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked proofs; a red or wrong planned test is a mismatch back to A with evidence.
- Do not change `rebalance-dilutors.ts` or `predeploy-dilutor-swap.ts`: they belong to other units; the exception is a revised brief from A.
- Do not remove the `exhausted` collection or its per-filter counts: the rebalance caller consumes them for its overlap halt.
- Do not make empty-plan decisions inside the selector based on withdrawal: the selector stays withdrawal-agnostic; callers map exhausted-withdrawn ideas to empty candidate lists. Reason: the selector's pool is already withdrawal-free by construction (eligibility subtraction in `loadSwapContext`), so the selector cannot tell withdrawal-empty from capacity-exhausted, and rebalance must keep seeing all exhaustion.
- Never run any `git stash` subcommand (every worktree shares one stash); to check base behavior use a second worktree of the base. Instead of setting work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because tests are the leaf's contract, scope boundaries keep the wave cherry-pickable, and no human answers a seat's command; the only exceptions are the mismatch-return path and the reset-before-return rule above.

## 6. Ordered steps

1. Read the opener file regions named in section 3.
2. Implement the `repeatsRejectedCandidates` exemption (criterion 2). Run the selector test file; the exemption describe turns green.
3. Restructure the `selectSwapCandidates` tail (criterion 1). Rerun the selector file: all tests green including the pre-existing d1-d5/groupCitingPages tests unchanged.
4. Implement the two `recordSwapIdeas` changes (criteria 3, 4). These have no selector-level proof; verify by typecheck and the predeploy suite.
5. Typecheck: `bun run hooks:typecheck` must pass.
6. Commit once with a message `feat(withdrawn-dilutor-drop): dilutor-opener empty-candidate selection and withdrawn exemption` and return.

Advisory size: 1 file, under 15 turns.

## 7. Commands

Run inside your worktree after installing dependencies:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once)
`bun test ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts`
`bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` (informational: several tests are red-first for other lanes and will fail; your lane must not add new failures beyond the ones already red at your creation commit — the ones expecting PREDEPLOY_NO_CANDIDATES halts, empty-set exits, or the REBALANCE_SAME_CANDIDATES withdrawn case)
`bun run hooks:typecheck`

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: criteria 1-4 are implemented, the selector test file is fully green, typecheck passes, and no new failure appears in the predeploy suite beyond the red-first set listed above. Report: paste the `check <label>:` lines and a one-line result per criterion.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
