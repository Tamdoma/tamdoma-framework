# Brief 2 — U2: wire predeploy-dilutor-swap to the pending re-share

## 1. Goal

Implement plan.md D1/D4/D5/D6/D7 caller wiring in `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` only. The shared machinery already exists on this HEAD (commit 93a6dd778c): `collectPendingSwapIdeas`, `PendingSwapPlan`, `singleBlockers`, `coveredCitingSlugs(..., coveringIds?)`, `SwapCandidateIdea.pending`, `ReshareRewrite`, `recordSwapIdeas` `rewrites` opt + `reshared`/`written` receipt fields. You wire the caller; every red test in `predeploy-dilutor-swap.test.ts` turns green.

## 2. Numbered acceptance criteria

1. Pending `dilutor_refresh` ideas on never-deployed sites holding no valid choice re-enter `selectSwapCandidates` beside new ideas, under `plan.tally` (rebuilt without their lists) instead of `ctx.tally`.
2. `pendingBySite` fed to the selector holds ONLY fixed pendings' subtracted lists (`plan.fixed` urls), never mutable lists — a mutable must be able to keep/re-pick its stored URLs.
3. Every `coveredCitingSlugs` call (the early coverage check AND the `ideasFor` recheck) passes `plan.mutableIds` as `coveringIds` so a mutable pending keeps covering its slugs while its drained-empty list would otherwise read as uncovered.
4. `collectPendingSwapIdeas(ctx, citingPagesFor)` is called with `citingPagesFor` returning the citing-page universe a fresh group would use for that `replace_url` on that site: sitemap pages whose body links `failedUrl` (the same computation the new-idea loop performs — factor it so both call one source, e.g. build `citingSlugs` once per site and reuse).
5. Selector input order: mutable pendings first (collector returns them in config/ledger order), then this run's new ideas. New-idea lists are looked up via `result.byIndex` (index into the combined array), never `lists` — a pending's `slugs[0]` can collide with a new group's key.
6. Exhaustion halts `PREDEPLOY_NO_CANDIDATES` pre-write as today, with `blocked_by=<site_id>/<idea_id>` appended to an entry's line when `singleBlockers(ideas, pendingBySite, plan.tally, plan.fixed).get(index)` names a fixed pending for it.
7. `recordSwapIdeas` gets `rewrites: ReshareRewrite[]` for every non-exhausted mutable idea: `{site_id, cycle_id: idea.pending.cycle_id, idea_id: idea.pending.idea_id, replace_url, slugs: idea.slugs, candidate_urls: byIndex.get(index)}`. New ideas still append via `ideasFor`/`planned` exactly as today.
8. The early no-op return changes: `ideas.length === 0 && plan.ideas.length === 0 && !taint` skips the write; a run whose rewrites are all equal lists and which appends nothing reports `written:false` (the receipt already carries it — print the receipt, which now includes `reshared` and `written`; the existing early-return JSON shape stays as-is since no re-share is pending there).
9. Frozen tests assert: `[B],[A]` in-place rewrite on second withdrawal; `[NEW_C]` disjoint list preserved with `slugs`; `blocked_by=site-1/<id>` in stderr and ledger untouched on fixed-blocked halt; cross-site cap give-up keeps a guaranteed candidate; unchanged rerun writes nothing and choice file bytes untouched; completed/closed entries never rewritten.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (the whole file, ~230 lines)
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` lines 182–240 (receipt/rewrite/idea types), 295–320 (`SwapCandidateResult`), 626–800 (`coveredCitingSlugs`, `PendingSwapPlan`, `collectPendingSwapIdeas`, `singleBlockers`), `recordSwapIdeas` body
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — the `swap candidate re-share` describe block (lines ~1090–1340) is your acceptance spec; do not edit it
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `predeploy-dilutor-swap.ts` only. Consumes U1's committed exports:

```ts
collectPendingSwapIdeas(ctx, citingPagesFor: (siteId, replaceUrl) => CitingPage[]): PendingSwapPlan
// PendingSwapPlan: { ideas: SwapCandidateIdea[] (pending set), fixed: {site_id, cycle_id, idea_id, replace_url, urls}[], mutableIds: ReadonlySet<string>, tally: DilutorTally }
coveredCitingSlugs(ledger, siteId, replaceUrl, withdrawn, coveringIds?): ReadonlySet<string> | 'all'
singleBlockers(ideas, pendingBySite, tally, fixed): Map<number, string>  // idea index -> 'site/idea_id'
// selectSwapCandidates -> { lists, byIndex: Map<number,string[]>, exhausted }
// recordSwapIdeas opts.rewrites?: ReshareRewrite[]; SwapIdeaReceipt.reshared/.written
```

Factor the citing-slugs computation so the new-idea loop and `citingPagesFor` share it. Keep `taint`, drain order, `unreplanned` halt, `repeatsRejectedCandidates` for appends as-is. Mutable ideas produce no `planned` entry — their rewrite lands via `rewrites`.

## 5. Do-not, reasons and exceptions

- Do not edit `dilutor-opener.ts`, `update-cycle.ts`, `dilutor-contract.ts`, `rebalance-dilutors.ts`, the runbook, or any test — U1 owns the machinery, U3 owns the sibling caller; a defect there or a wrong/frozen test returns a mismatch with evidence.
- Do not drop the `blocked_by` naming or the mutable-first idea order (tests assert both).
- Do not bypass `recordSwapIdeas` for rewrites; the refusal-on-rejected-list semantics live there.
- Restating: any scope or interface change beyond §4 returns a mismatch to A; exception is a revised brief.

## 6. Ordered steps

1. Read §3; trace the existing flow end to end (criterion 1–5).
2. Compute citing slugs once per site; call `collectPendingSwapIdeas` after `loadSwapContext` (criterion 4).
3. Build combined `ideas = [...plan.ideas, ...newIdeas]`; `pendingBySite` from `plan.fixed` only (criterion 2); run the selector under `plan.tally` (criterion 1).
4. `blocked_by` in the exhaustion halt via `singleBlockers` (criterion 6).
5. Split results: pending → `rewrites`; new → `planned` via `byIndex` (criteria 5, 7).
6. `mutableIds` into both `coveredCitingSlugs` calls (criterion 3); early-return condition (criterion 8).
7. Run §7 commands; repair inside your file only.

Advisory size: 1 file, under ~30 turns.

## 7. Commands

From your worktree root, through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — all must pass.
- `bun test ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` — must stay green.

## 8. Done-when, evidence and report

Commit on the worktree's detached HEAD: `feat(swap-candidate-reshare): predeploy wires pending re-share`. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
