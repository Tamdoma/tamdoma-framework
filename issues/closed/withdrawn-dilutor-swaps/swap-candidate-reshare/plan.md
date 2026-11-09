# Plan: swap-candidate-reshare

Slot A synthesis from `brief.md` and `design.md` (reservation-size fork `## Taken`, option 1a). Leaf folder: `issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare`. Worktree: `/home/ivan/.akrogon/worktrees/framework/swap-candidate-reshare` (branch `swap-candidate-reshare`, base 654ed8b6a2, `bun install` done).

Every opener run re-shares: pending `dilutor_refresh` ideas on never-deployed sites with open entries that hold no currently valid choice re-enter `selectSwapCandidates` beside the run's new ideas, under a tally rebuilt without their lists. Changed `candidate_urls` are rewritten in place and new ideas appended under one locked-ledger write; a run that changes nothing writes nothing.

## Decisions

- **D1 — mutable set** (`dilutor-opener.ts`, new export `collectPendingSwapIdeas(ctx, citingPagesFor)`): a pending `dilutor_refresh` entry on a never-deployed site's open cycle entry is **mutable** iff `resolveDilutorEntry(contentDir, cycle_id, entry', bodyOf).choice === null`, where `entry'` is the entry with `candidate_urls` replaced by the withdrawal-subtracted list (the list `pendingIdeas` already computes). Otherwise the pending is **fixed**. Checking validity against the *subtracted* list (not the raw stored list) keeps a choice recorded on a drained list valid — the mandatory drain normalizes the stored list to exactly what the choice judged. `contentDir` = `<artifactRoot>/<site_id>/04-content`; `bodyOf` parses `pages/<slug>.md` (missing/unparseable → `null`). Selector order: per never-deployed site in config order, mutable entries in ledger idea order, then the run's new group ideas.
- **D2 — mutable `SwapCandidateIdea` shape**: `SwapCandidateIdea` gains `pending?: { cycle_id: string; idea_id: string }`. For a mutable idea with `slugs`: `slugs` = recorded group; `eligible` = intersection over `eligibleByKey[site/slug]` (missing row contributes empty; first-slug order kept); `linked` = union of body links over member pages (missing file links nothing). For a legacy `slugs`-less mutable: `slugs` and sources come from the opener's `citingPagesFor(siteId, replaceUrl)` — predeploy scans sitemap pages linking `replace_url`; rebalance reads `dilutors.json` rows carrying it — same inputs a fresh group would get.
- **D3 — tally and exclusions**: `projectedDilutorTally` gains `omit?: ReadonlySet<string>` keyed `site_id + '\u0000' + idea_id`; the collector rebuilds the tally from `ctx.savedDilutors` plus pending `dilutor_refresh` candidates with the mutable set omitted. `pendingBySite` narrows to **fixed** pendings' subtracted lists only (mutable ideas are inside `ideas`, disjointness enforced by the existing `(site,url)` pair node and the pass-2 same-site guard). `selectSwapCandidates` itself is unchanged except `SwapCandidateResult` gains `byIndex: Map<number, string[]>` so callers key rewrites by idea identity, not the `site/replace_url/slugs[0]` string.
- **D4 — coverage**: `coveredCitingSlugs(current, siteId, replaceUrl, withdrawn, coveringIds)` gains a `coveringIds` set of mutable `idea_id`s; a pending idea covers when `candidate_urls.length > 0` (unchanged) or its `idea_id` is in `coveringIds` (mutable ideas cover their own slugs, so no duplicate group idea is emitted for a pair the re-share already represents — required: the `lists` key would collide). Empty-and-fixed ideas still cover nothing. The `ideasFor` in-lock re-check passes the same set.
- **D5 — blocked-by naming**: on `exhausted`, `singleBlockers` tries each fixed pending once — re-runs the selector with that pending's URLs freed from `pendingBySite` and from the tally — and names the first pending that alone covers the exhausted idea as `blocked_by=<site_id>/<idea_id>` appended to the exhausted line (halt code and the four counts unchanged). Freeing fixed reservations is diagnostic-only; the write never proceeds. A jointly-blocking set is not named (the criterion says "its list alone blocks").
- **D6 — the write** (`update-cycle.ts`, `recordSwapIdeas`): new mutator `setIdeaCandidates(ledger, cycleId, siteId, ideaId, urls)` rewrites a pending entry's `candidate_urls`; returns the same ledger when urls equal, skips non-pending/non-`dilutor_refresh` entries, halts `UPDATE_CYCLE_NOT_FOUND` via `updateIdea` when the idea is absent. `recordSwapIdeas` opts gains `rewrites: { site_id, cycle_id, idea_id, replace_url, slugs, candidate_urls }[]` and `mutableIds: ReadonlySet<string>`. Append-mode mutate order: (1) `drainPendingIdeaUrls` unchanged (strips withdrawn URLs from stored lists; mutable entries are drained then overwritten by step 2); (2) apply each rewrite through `setIdeaCandidates`, running `repeatsRejectedCandidates` first — a proposed list identical to a rejected same-group list halts `REBALANCE_SAME_CANDIDATES` before any write, same refusal appends get; a rewrite whose `to` equals stored skips (the drained-to-empty case cannot reach here: pass 1 always assigns a nonempty list or exhausts); (3) per-site `addOpenCycleSite`/`appendCycleIdeas` as today. `replannedPairs` gains every mutable `(site_id, replace_url)` that received a nonempty rewrite; `unreplanned` keeps its current definition (fixed drained-empty without a same-pair append — unreachable for mutable ideas, which pass 1 covers or the run halts on). `SwapIdeaReceipt` gains `reshared: { site_id, idea_id, from: string[], to: string[] }[]` (from = raw stored list pre-drain).
- **D7 — no-op gate**: the early no-write return becomes a compare: `newIdeas.length === 0 && rewrites.every(to === stored) && !taint && missingOpenEntries === 0`, where `taint` = any pending `dilutor_refresh` stored list holding a withdrawn URL (unchanged), and `missingOpenEntries` = append-mode and some never-deployed site lacks an entry in `last.sites` (recordSwapIdeas adds empty open entries for those — a real write). **Answers the design's open question: the existing `ideas.length === 0 && !taint` return does not cover the rule; the run now always selects (mutable re-share can produce changes with zero new ideas) and the return compares proposed lists to stored.** Create-mode unchanged (`last === null` → only new ideas and missing entries exist).
- **D8 — exhaustion stays pre-write**: `exhausted` halts before `recordSwapIdeas`, same ordering as today — no partial reassignment, no drain lands, a tainted stored list survives to the next run's re-share (today's `drainPendingIdeaUrls` only runs inside the write; the drained-empty replan cases become exhausted cases when the mutable cannot be covered, or in-place replans when it can).
- **D9 — consumers unchanged**: `update-units.ts` (`isValidChoiceFile`/`resolveDilutorEntry`), `prepare-briefs.ts`, `verify-network.ts`, `finalize-network.ts` need no edit — re-shared lists land through the same `candidate_urls` field and stale choice files are refused by the exact-list binding. `dilutor-choice.md`, `repair-links.md`, `per-site.md`, `write-satellite-batch/SKILL.md` likewise need no wording change (the choice contract is the list it judges, not who rewrites it). Human doc: `runbook.md` gains the re-share rule under both opener entries.
- **D10 — brief/design agreement**: no conflict. The "exhaustion commits no partial reassignment" wording supersedes the older drain-then-halt order for mutable ideas; drained receipt records still report lost URLs.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `loadSwapContext` (tally ~L133), `selectSwapCandidates`/`passOneMatching` (~L200–310), `pendingIdeas`, `coveredCitingSlugs`, `recordSwapIdeas` (drain + append + unreplanned, ~L360–470).
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`, `rebalance-dilutors.ts` — identical caller blocks: pendingBySite, taint, early return, exhausted halt, `planned` map, `ideasFor`.
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `resolveDilutorEntry`/`isValidChoiceFile` (mutability probe).
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `projectedDilutorTally`, `maySiteTakeUrl`, `admitDilutorUrls`, `DILUTOR_MAX_SITES_PER_URL`.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `drainPendingIdeaUrls`, `updateOpenSite`, `appendCycleIdeas`, `addOpenCycleSite`, `UpdateIdea`.
- `.claude/skills/write-satellite-content/test/{predeploy-dilutor-swap,rebalance-dilutors,dilutor-opener-select}.test.ts`, `test/run-in-process.ts` — fixture spine (`makeRepo`/`writeEligibility`/`writeDilutorsJson`/`writeLedger`/`runMain`).
- `.claude/workspaces/seo/satellite-network/runbook.md` — the two opener paragraphs.
- `issues/chart/link-plan-drift/forks/reservation-size.md` — fork decision text and charting proof.

## Needed interfaces

```ts
// dilutor-opener.ts
interface SwapCandidateIdea {
  site_id: string; replace_url: string; slugs: string[];
  eligible: string[]; linked: ReadonlySet<string>;
  pending?: { cycle_id: string; idea_id: string };   // existing idea to rewrite
}
interface PendingSwapPlan {
  ideas: SwapCandidateIdea[];                         // mutable entries as selector ideas
  fixed: { site_id: string; cycle_id: string; idea_id: string; replace_url: string; urls: string[] }[];
  mutableIds: ReadonlySet<string>;
  tally: DilutorTally;                                // saved + fixed, minus mutable
}
function collectPendingSwapIdeas(
  ctx: SwapContext,
  citingPagesFor: (siteId: string, replaceUrl: string) => CitingPage[],
): PendingSwapPlan
function singleBlockers(
  ideas: SwapCandidateIdea[], fixedLists: ReadonlyMap<string, string[][]>,
  tally: DilutorTally, fixed: PendingSwapPlan['fixed'],
): Map<number, string>                                // idea index -> 'site/idea_id'
// update-cycle.ts
function setIdeaCandidates(ledger, cycleId, siteId, ideaId, urls): NetworkLedger
// dilutor-contract.ts
projectedDilutorTally(input: DilutorTallyInput & { omit?: ReadonlySet<string> }): DilutorTally
// coveredCitingSlugs(current, siteId, replaceUrl, withdrawn, coveringIds)
// SwapCandidateResult.byIndex: Map<number, string[]>
```

## Units and waves

| Unit | Owned paths | Shared test resource | Needs |
|------|-------------|---------------------|-------|
| U1 shared selector + write | `dilutor-opener.ts` (collector, `coveredCitingSlugs`, `recordSwapIdeas` rewrites/receipt, `singleBlockers`), `update-cycle.ts` (`setIdeaCandidates`), `dilutor-contract.ts` (`omit`), `dilutor-opener-select.test.ts` | none shared | — |
| U2 predeploy caller | `predeploy-dilutor-swap.ts`, `predeploy-dilutor-swap.test.ts` | none shared | U1 |
| U3 rebalance caller + doc | `rebalance-dilutors.ts`, `rebalance-dilutors.test.ts`, `runbook.md` | none shared | U1 |

- Wave 1: U1
- Wave 2: U2, U3 (disjoint owned paths, separate test files, no shared test resource)

## Criterion → observation

Each criterion is proven at the real boundary: in-process `runMain` over temporary fixture roots (existing helpers), asserting the persisted ledger (and choice-file bytes where named). Proof commands run `bun test ./<file>` through `akrogon run-check`; new cases are red at planning for the missing behavior (Red record below). Sizes: seconds. Rerun trigger: any edit to the listed paths — deterministic, no model or paid stage, so no recorded-output replay applies.

**C1** — second same-site refresh group leaves every participating pending group nonempty, same-site lists disjoint, no admission above the 3-site cap, saved carriers untouched, sequential predeploy withdrawals included.
- Cases (predeploy file): `a second same-site withdrawal re-shares the pending list: both ideas hold a nonempty disjoint list` — site-1 page-a cites OLD ([OLD,A,B]), page-b cites OLD2 ([OLD2,B,C]); run1 gives [A,B,C]; run2 gives pending idea [A,C], new idea [B]; assert nonempty + disjoint + per-URL offered-sites ≤ 3 + `dilutors.json` bytes unchanged. Red: `PREDEPLOY_NO_CANDIDATES` on base.
- Case (rebalance file): `a second over-cap URL re-shares the pending idea so both hold a disjoint candidate` — run1 seeds pending [X,M]; page-b eligibility narrowed to [U,X]; run2 gives pending [M], new idea [X]. Red: `REBALANCE_NO_CANDIDATES` on base.
- Kept-condition violations: pending-as-exclusion is the design's named deliberate break — red at base on both cases (recorded). Cap violation: remove `maySiteTakeUrl` from `takeable` → existing `criterion 1 (fair share)` case fails its ≤3 assertion (planned base edit). Same-site disjoint: remove the pass-2 same-site guard → the disjointness assertions fail (implementation-time demo on new code).

**C2** — earlier pending holding {A,B}, later same-site idea eligible only {A} → earlier moves to B, later gets A.
- Case (predeploy file): `a second withdrawal moves the pending idea to its remaining candidate` — run1 [A,B]; run2 pending→[B], new idea→[A], exact arrays asserted (unique max matching). Red: halt at base.

**C3** — pending idea with a valid choice (positive or null) keeps list, order and choice file bytes; a fixed list alone blocking a new idea halts naming that pending with no new idea and no partial reassignment.
- Case (predeploy file): `a pending idea holding a valid choice keeps its list and choice bytes, and blocks a new idea by name` — after run1 write a null-`dilutor_url` choice file for the pending idea; run2 withdraw OLD2 with page-b eligible only {A}: halt contains `blocked_by=site-1/<idea1_id>`; `update_cycles` JSON identical to post-run1; idea1 entry identical; choice file bytes identical; no new idea appended. Red: `blocked_by=` absent at base (halt itself exists).
- Kept-condition violations: rewrite-fixed = collector treats every pending as mutable (skip the choice probe) → the preserved-entry and choice-byte assertions fail — new-code violation, implementation-time demo; at base the no-rewrite mechanism keeps them naturally green. No-partial-reassignment is traced to the existing pre-write halt order (D8).

**C4** — re-share reaches other sites: an unchosen pending on another site holding a URL's last free cap slot gives it up and keeps a guaranteed candidate.
- Case (predeploy file): `a pending idea on another site gives up its last cap slot and keeps a candidate` — X saved-carried by site-3,site-4 (2 slots); run1 site-1 pending [X,M1]; run2 site-2 page cites OLD2 eligible only [X]: pending site-1 idea → [M1], site-2 idea → [X]. Red: X at cap under pending reservation → halt at base.

**C5** — rerun with no new idea, taint or changed list: ledger bytes and every choice file unchanged, no empty cycle.
- Case (predeploy file): `an unchanged rerun writes nothing and touches no choice file` — run2 (fresh URL, withdrawal recorded) then run3 identical args: ledger bytes identical, cycle count unchanged, seeded choice file bytes identical. Plus a mutable arm: pending without choice + unchanged run → still byte-identical (re-share must reproduce the stored list deterministically). Green at base for the no-mutable arm (today writes nothing); the mutable arm is the discriminating one under violating edits (implementation-time demo: reorder mutable `eligible` → `to` differs → bytes change → red).
- Case (rebalance file): `a rerun while the re-shared lists reproduce keeps the ledger byte-identical` — existing `criterion 4` case stays green; assert added: a rejected/applied sibling entry on the same open site stays JSON-identical (completed entries never rewritten).

**C6** — rebalance keeps keeper/non-keeper membership and `REBALANCE_SAME_CANDIDATES`; deployed/closed/completed entries never rewritten.
- Case (rebalance file): `a re-share proposing a rejected list is refused with REBALANCE_SAME_CANDIDATES` — closed cycle holds a rejected idea for (site-4, U, slugs [page-a], [B]); open entry's pending [A,B] is mutable and recomputes to pool {B} → halt `REBALANCE_SAME_CANDIDATES`, ledger bytes identical. Red: base exits 0 (pending excluded → no-op).
- Keeper membership, deployed-entry untouched, and completed-outcome preservation: existing `criterion 1`, `criterion 1 deployed arm`, `F1` cases stay untouched and stay green; the completed-entry assertion is folded into C5's rebalance case. Traced: `collectPendingSwapIdeas` filters `outcome.status === 'pending'` and `site.state === 'open'` before any mutability probe — a violating edit removing those filters is the implementation-time demo.

## Affected docs

- `.claude/workspaces/seo/satellite-network/runbook.md` — `predeploy_dilutor_swap` and `rebalance_dilutors` paragraphs gain the re-share rule (pending ideas without a valid choice re-enter selection; rewritten lists invalidate their choice files; `blocked_by` names the fixed pending idea).
- No agent docs affected: `dilutor-choice.md`, `repair-links.md`, `per-site.md`, `write-satellite-batch/SKILL.md`, `write-satellite-content/SKILL.md` describe the choice/repair contract, which the rewrite satisfies without new wording.

## Implementation notes

- Existing tests needing rewrite under the new semantics (same leaf, asserted expectations follow the re-share outcome): `predeploy-dilutor-swap.test.ts` `criterion 3: a second failed URL appends` (second list is no longer [NEW_D]); `a drained-to-empty idea halts ... replans it` (emptied mutable replans in place → `candidate_urls` [NEW_C], no second idea); `a pending idea holding a withdrawn URL is drained in place` (list follows recomputed eligibility); `an already withdrawn URL remains bound ...` (stale-eligibility rerun halts exhausted — decision kept: a pending idea whose sources no longer fit surfaces as `PREDEPLOY_NO_CANDIDATES`); `rebalance-dilutors.test.ts` `criterion 3 same-site disjointness` (pending re-shares, expectations become [U_PEND,NEW_T]/[U]); `criterion 5: full pending coverage adds nothing` (seed valid null choices so the pendings are fixed); `a rerun with a pending group` (slugs-bearing pending re-shares to an identical list — assertions kept, plus idea1 entry check); `withdrawal taint` and `drained to empty` arms (tainted pendings are mutable; outcomes follow re-share).
- `uniqueIdeaId` and `planned` map ordering unchanged; new idea append order stays per-site in config order after rewrites.
- The `lists` string key keeps working for new ideas; mutable ideas must use `byIndex` — a mutable's `slugs[0]` can collide with a new group's only when coverage was bypassed (D4 prevents it).
- `repeatsRejectedCandidates` for rewrites reuses the mutable's resolved `slugs` as `citingSlugs` fallback — matches append-path semantics for grouped and legacy ideas.
- Determinism: Dinic + first-fit pass 2 over the same inputs reproduces the stored list on an unchanged rerun — that is what makes the C5 compare a no-op rather than a rewrite loop.

## Red record

Runs through `akrogon run-check` under the worktree at base 654ed8b6a2; logs under `implementation/`.

- `check reshare-predeploy: 1` — `check-reshare-predeploy-1794149056218-2401040.log`. 9 fail / 15 pass. Intended reds: `a second same-site withdrawal moves the pending idea to its remaining candidate` (C2: `PREDEPLOY_NO_CANDIDATES` — pending's whole list excludes the pool), `a second same-site withdrawal leaves every pending group nonempty` (C1: same halt), `a pending idea on another site gives up its last cap slot` (C4: same halt), `a pending idea holding a valid choice ... blocks a new idea by name` (C3: `blocked_by=` absent), `an unchanged rerun writes nothing` (C5: second run halts at the starved new idea), `completed and closed entries are never rewritten` (C6/C5: second run halts — same missing behavior, seeded completed entries unexamined). New-semantics rewrites of stale expectations, red for the same cause: `criterion 3: a second failed URL appends`, `a stale pending idea whose sources no longer fit`, `a drained-to-empty idea is replanned in place`. Green on base (regression tests for new code, recorded): `a pending idea holding a withdrawn URL is drained in place`.
- `check reshare-rebalance: 1` — `check-reshare-rebalance-1794149073009-2416524.log`. 4 fail / 20 pass. Intended reds: `criterion 3 same-site disjointness` rewritten case (C1 rebalance arm: `REBALANCE_NO_CANDIDATES` — pending exclusion starves the new idea), `withdrawal taint` and `drained to empty` rewrites (re-share outcomes absent), `a rewrite proposing a rejected list is refused` (C6: exits 0 — no rewrite path exists to refuse).
- `check reshare-select: 0` — `check-reshare-select-1794149080313-2424287.log`. 9 pass, as planned (no new selector cases; `byIndex` is additive).

Deliberate-break demonstrations on base (edits restored after the run, not committed):

- `check reshare-break-cap: 1` — `check-reshare-break-cap-1794149223279-2569997.log`. `maySiteTakeUrl` returns `true`: `criterion 1 (fair share)` fails the ≤3-site assertion (offered URL ends on 4+ sites), proving the cap condition is observed by the suite.
- `check reshare-break-disjoint: 1` — `check-reshare-break-disjoint-1794149229315-2581882.log`. Pass-2 same-site guard removed: `d3 disjoint lists` and `dilutor-page-groups: two groups` fail — two ideas on one site share candidates, proving same-site disjointness is observed.

Traced, not demonstrated at planning: the fixed-pending preservation and `blocked_by` conditions have no violating edit on base (no rewrite mechanism exists); their red is the natural `blocked_by=` absence above plus implementation-time temp edits (collector treats all pendings mutable → preservation assertions fail; `singleBlockers` naming removed → naming assertion fails). The C5 no-op compare is likewise new-code-only: its condition is exercised by the mutable rerun arm under a `to`-differs violating edit during implementation.
