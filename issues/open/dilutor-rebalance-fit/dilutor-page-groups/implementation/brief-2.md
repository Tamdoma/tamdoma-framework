# Brief U2: grouped ideas in both openers

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-page-groups-u2 (detached HEAD at the leaf branch; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Implement plan decisions D3 and D4: `rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts` open one `dilutor_refresh` idea per citing-page group via `groupCitingPages`; each emitted idea carries `slugs` and an `idea_id` hashing URL + first slug; pending coverage and `REBALANCE_SAME_CANDIDATES` key on the group; both `*_NO_CANDIDATES` halts name the group's slugs plus the four existing counts.

## 2. Acceptance criteria

The planned tests on the branch are the contract (all must pass; nothing else regresses):

- `rebalance-dilutors.test.ts` `describe('dilutor page groups')`: disjoint eligible sets → two ideas with distinct `idea_id` and `slugs`; `{A},{B},{A}` → groups `['page-a','page-c']` and `['page-b']`; a candidate linked on the first page is excluded before grouping; a shared candidate keeps one idea and an at-cap carrier URL stays takeable; an exhausted group halts `REBALANCE_NO_CANDIDATES` naming site, URL, the group slugs and `eligible_on_citing_pages=`/`after_linked=`/`after_cap=`/`after_reserved=`; a rerun with a pending group opens ideas only for uncovered slugs; a pending `slugs`-less idea covers every citing page; `REBALANCE_SAME_CANDIDATES` halts only for a rejected idea of the same group with identical `candidate_urls`; `idea_id === 'site-dilutor-' + sha256(replace_url + '/' + firstSlug).slice(0,8)`.
- `predeploy-dilutor-swap.test.ts`: disjoint sets on one citing site → two ideas `slugs` `[['page-a'],['page-d']]` in that order, receipt lists both.
- `dilutor-opener-select.test.ts` and all pre-existing cases in the two opener test files keep passing.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — whole file; pending skip ~L81–89, citing/eligible block ~L94–117, halt ~L129, `ideasFor` ~L155–182
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — whole file; same shapes
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `groupCitingPages`, `SwapCandidateIdea.slugs`, `selectSwapCandidates`, `pendingIdeas`, `siteIdeas`, `uniqueIdeaId`, `recordSwapIdeas` (landed in U1)
- `.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` `describe('dilutor page groups')` and `predeploy-dilutor-swap.test.ts` last test — binding assertions
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Paths this unit owns:

- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts`
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — one shared coverage helper only (see below)

Must land first: U1 (done — `groupCitingPages`, `slugs`, keyed `lists`).

Interfaces available on the branch:

```ts
groupCitingPages(siteId, replaceUrl, pages: CitingPage[], tally): CitingGroup[]
// CitingPage = { slug, eligible: string[], linked: ReadonlySet<string> }
// CitingGroup = { slugs, eligible /* raw intersection */, linked /* union */ }
// selectSwapCandidates lists keys: `${site_id}/${replace_url}/${slugs[0]}`
```

New shared helper (add next to `pendingIdeas` in `dilutor-opener.ts`; both openers call it at plan time with `ctx.ledger` and inside `ideasFor` with `current`):

```ts
// Citing slugs a site's open-entry pending dilutor_refresh ideas already
// cover for replace_url: a pending idea without `slugs` covers every slug.
export function coveredCitingSlugs(current: NetworkLedger, siteId: string, replaceUrl: string): ReadonlySet<string> | 'all'
```

`'all'` when any matching pending idea lacks `slugs`; otherwise the union of matching pending ideas' `slugs` (possibly empty).

Change list:

1. **rebalance-dilutors.ts**
   - Replace the URL-level pending skip: compute `covered = coveredCitingSlugs(ctx.ledger, siteId, url)`; if `'all'` continue; else filter `citingSlugs` to uncovered. Zero uncovered → continue.
   - Build `CitingPage[]` in `dilutors.json` row order over uncovered slugs: `eligible` = `ctx.eligibleByKey.get(siteId + '/' + slug)` (missing → `REBALANCE_FIT_PAGE_MISSING` as today), `linked` = body link targets of `04-content/pages/<slug>.md` (missing file links nothing, as today).
   - `groupCitingPages(siteId, url, pages, ctx.tally)` → push one `SwapCandidateIdea` per group: `{ site_id, replace_url, slugs, eligible: group.eligible, linked: group.linked }`.
   - Idea emission: `candidate_urls` = `lists.get(site_id + '/' + url + '/' + slugs[0])`; `idea_id = 'site-dilutor-' + sha256(url + '/' + slugs[0]).slice(0,8)` through `uniqueIdeaId`; emitted idea carries `slugs`.
   - `ideasFor`: for each planned group, re-check coverage on `current` — `coveredCitingSlugs(current, siteId, url)` `'all'` or intersecting the group's slugs → drop the group.
   - `REBALANCE_SAME_CANDIDATES`: for a planned group, find rejected `dilutor_refresh` ideas for `replace_url` whose group equals the planned group's slugs — set equality, where a rejected idea without `slugs` counts as the set of all currently citing slugs for the URL — and whose `candidate_urls` are identical. Halt unchanged otherwise.
   - Halt detail: append the group's slugs to each exhausted entry, e.g. `site-4 replace <url> pages=page-a,page-b eligible_on_citing_pages=N ...` (exact wording is free; the test asserts site, URL, each group slug and the four `name=` counts).

2. **predeploy-dilutor-swap.ts**
   - Same shape over its sitemap/body citing slugs: keep the existing citing-slug discovery (sitemap slugs whose page body links `failed_url`); apply covered-slug filtering, group, and push one `SwapCandidateIdea` per group.
   - `ideasFor` returns one `UpdateIdea` per group (each carrying `slugs` and its own keyed `idea_id`), with the same `ideasFor`-time coverage drop.
   - `PREDEPLOY_NO_CANDIDATES` gains the group slugs the same way.
   - `admitDilutorUrls(ctx.tally, ...)` per group with its keyed list.

3. **dilutor-opener.ts**: add `coveredCitingSlugs` only.

## 5. Do-not, reasons and exceptions

- Do not change `selectSwapCandidates`' algorithm, counts, or `pendingBySite` — its per-site pending exclusion already works; grouping happens before it.
- Do not change `recordSwapIdeas`, `siteIdeas`, `uniqueIdeaId` beyond use; do not touch `update-units.ts`, `prepare-briefs.ts`, `verify-network.ts`, `assemble-page.ts`, schema, or docs — U3/U4/U5 own those.
- Do not alter `REBALANCE_SAME_CANDIDATES` semantics for other idea kinds or reject reasons.
- Do not write or edit tests; a planned test red once your code is correct returns a mismatch with the failing assertion pasted.
- Do not add `slugs` to non-dilutor ideas or make it required.
- Do not add fallback paths, try/catch, or extra files.

Reasons restated: the selector is proven; the pending/rejected checks must run on the locked ledger inside `ideasFor` (a plan-time check alone can go stale); later units own the readers and docs.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `coveredCitingSlugs` in `dilutor-opener.ts` (shared by both openers).
3. `rebalance-dilutors.ts`: coverage filter → `CitingPage[]` → `groupCitingPages` → per-group `SwapCandidateIdea`; keyed list lookups; `slugs`-bearing ideas; group-keyed `SAME_CANDIDATES`; halt detail with slugs.
4. `predeploy-dilutor-swap.ts`: same, over its citing discovery.
5. Run §7 until green.

Advisory size: about 3 files and under 15 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts`

## 8. Done-when, evidence and report

Every test in the three files passes, including all pre-existing opener cases. Commit your chunk (`feat(dilutor-page-groups): one idea per citing-page group` or similar; no test files change, so no `Test-Change:` trailer needed). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>
