# Brief 3 — U3: wire rebalance-dilutors to the pending re-share + runbook line

## 1. Goal

Implement plan.md D1–D7 caller wiring in `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` plus the plan's runbook update in `.claude/workspaces/seo/satellite-network/runbook.md`. The shared machinery already exists on this HEAD (commit 93a6dd778c): `collectPendingSwapIdeas`, `PendingSwapPlan`, `singleBlockers`, `coveredCitingSlugs(..., coveringIds?)`, `SwapCandidateIdea.pending`, `ReshareRewrite`, `recordSwapIdeas` `rewrites` opt. You wire the caller; every red test in `rebalance-dilutors.test.ts` turns green.

## 2. Numbered acceptance criteria

1. Pending `dilutor_refresh` ideas on never-deployed sites holding no valid choice re-enter `selectSwapCandidates` beside new ideas under `plan.tally` instead of `ctx.tally`.
2. `pendingBySite` holds ONLY fixed pendings' lists (`plan.fixed` urls); mutable lists never enter it.
3. Both `coveredCitingSlugs` call sites pass `plan.mutableIds` as `coveringIds`.
4. `citingPagesFor(siteId, replaceUrl)` returns the citing-page universe a fresh group would use: the site's `dilutors.json` rows carrying `replaceUrl` (the same computation the target loop performs — factor it so both call one source).
5. Selector input order: mutable pendings first (collector order), then new ideas. New-idea lists via `result.byIndex`, never `lists` (pending `slugs[0]` can collide with a new group's key).
6. Exhaustion halts `REBALANCE_NO_CANDIDATES` pre-write, appending `blocked_by=<site_id>/<idea_id>` from `singleBlockers(ideas, pendingBySite, plan.tally, plan.fixed)` when named.
7. `recordSwapIdeas` gets `rewrites: ReshareRewrite[]` for every non-exhausted mutable idea (`cycle_id`/`idea_id` from `idea.pending`); new ideas append via `planned` as today. The `repeatsRejectedCandidates` refusal for rewrites lives inside `recordSwapIdeas` already — do not duplicate it.
8. Early no-op: `ideas.length === 0 && plan.ideas.length === 0 && !taint` skips the write; the printed receipt carries `reshared`/`written`.
9. Runbook: add the re-share line the plan names — under the dilutor-swap section, one line stating that a pending `dilutor_refresh` on a never-deployed site with no valid recorded choice re-enters candidate selection each run and its `candidate_urls` are rewritten in place (a recorded choice, positive or null, fixes the list). Match the file's existing terse style; no new section.
10. Frozen tests assert: same-site disjointness holds when a pending re-enters (`[U,U_PEND]` rewrite + `[NEW_T]` new), tainted pendings re-share to `[NEW_X, NEW_C]` keeping `slugs`, drained pendings replan in place, fixed pendings add nothing and write nothing, a rewrite proposing a rejected list exits non-zero with `REBALANCE_SAME_CANDIDATES` and ledger untouched.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (the whole file, ~240 lines)
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` lines 182–240, 295–320, 626–800, and `recordSwapIdeas`
- `.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` — the re-share test and the rewritten drained/taint/disjointness/coverage cases are your spec; do not edit it
- `.claude/workspaces/seo/satellite-network/runbook.md` — find where the swap commands are documented
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `rebalance-dilutors.ts`, `runbook.md`. Consumes U1's exports (signatures identical to brief-2's §4):

```ts
collectPendingSwapIdeas(ctx, citingPagesFor): PendingSwapPlan // {ideas, fixed, mutableIds, tally}
coveredCitingSlugs(ledger, siteId, url, withdrawn, coveringIds?)
singleBlockers(ideas, pendingBySite, tally, fixed): Map<number, string>
// selectSwapCandidates -> {lists, byIndex, exhausted}; recordSwapIdeas opts.rewrites
```

`citingPagesFor` for rebalance: `ctx.savedDilutors.get(siteId)!.pages.filter(p => p.dilutors.some(e => e.url === replaceUrl)).map(p => <CitingPage with eligibility + linked from the page file>)` — same shape the uncovered-pages loop builds; factor it.

## 5. Do-not, reasons and exceptions

- Do not edit `dilutor-opener.ts`, `update-cycle.ts`, `dilutor-contract.ts`, `predeploy-dilutor-swap.ts`, or any test — U1/U2 own them; defects or frozen-test conflicts return a mismatch with evidence.
- Do not change the keepers/target computation or drain/`unreplanned` semantics.
- Do not duplicate `repeatsRejectedCandidates` for rewrites (inside `recordSwapIdeas`).
- Restating: scope or interface changes beyond §4 return a mismatch to A; exception is a revised brief.

## 6. Ordered steps

1. Read §3; trace the flow (criteria 1–5).
2. Factor the citing-page computation; call `collectPendingSwapIdeas` after `loadSwapContext` (criterion 4).
3. Combined `ideas`, fixed-only `pendingBySite`, `plan.tally` (criteria 1, 2).
4. `blocked_by` via `singleBlockers` (criterion 6).
5. Pending → `rewrites`, new → `planned` via `byIndex` (criteria 5, 7).
6. `mutableIds` into `coveredCitingSlugs`; early-return condition (criteria 3, 8).
7. Runbook line (criterion 9).
8. Run §7 commands; repair inside your files only.

Advisory size: 2 files, under ~30 turns.

## 7. Commands

From your worktree root, through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` — all must pass.
- `bun test ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` — must stay green.

## 8. Done-when, evidence and report

Commit on the worktree's detached HEAD: `feat(swap-candidate-reshare): rebalance wires pending re-share` (runbook may ride in the same commit). Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
