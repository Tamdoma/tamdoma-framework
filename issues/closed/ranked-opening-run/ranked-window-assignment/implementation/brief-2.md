# Brief 2 — U2: prepare-briefs window assignment and emission

## 1. Goal

Land plan decisions D3, D4, D9 (prep half) for leaf `ranked-window-assignment`: collect `topn_list` pages across the whole network, call `assignRankedWindows`, emit `ranked_window` into written briefs, and carry the field when prep copies repaired briefs. Owned paths:

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`

The committed test additions in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (new "ranked window assignment" describe, plus `providers` on `PageSpec`/`writeSite` and the `writeDossier`/`writeRankLinkPlan` fixtures) must pass unchanged.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` is fully green (no fails).
2. Every written brief for `page_kind: 'topn_list'` carries `ranked_window`; non-topn kinds carry none.
3. Rank-planned pages hold covering windows; explicit `ranked_window` in a brief never changes (fixed).
4. No test-file edits.

## 3. Read-first list

- The new describe in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — exact expectations: `test-sites` & `test-sites-b` use `providersFile`, `providersByKind`, `sortedKindEntries`, `writeDossier`, `writeRankLinkPlan`.
- `.claude/skills/_shared/libraries/ranked-window.test.ts` — library contract (U1's module; this unit imports it).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `loadProviders`, `providerGeos`, `providersForGeo`, `routedRepairBriefs`, `briefJson`, `REPAIR_ARTIFACT_FIELDS`, `main`'s parallel `buildSites`/`writeJson` map, `AffectedOpts` (`sites`, `affectedSet`, `affectedAll`), `canonicalSlugs`/`pageKindCounts`, `safeSlug`.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — declares the artifact file `link-rank-windows.json` which this unit writes.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Interface to consume (U1, already landed when you start):

```ts
import { assignRankedWindows } from '../../_shared/libraries/ranked-window'; // adjust relative path
// RankedPageInventory { site_id, slug, orderKey, order, planned, fixedWindow, clientName? }
```

Changes in `prepare-briefs.ts` only:

1. `SiteInputs` gains `windowsBySlug: Map<string, RankedWindow>` (required; pass `new Map()` where call sites have no windows, e.g. the schema-validation repair-brief re-emit path — see below).
2. After all sitemaps and providers load in `main`, build the inventory: for every site (not only affected ones), every `page.page_kind === 'topn_list'` row → `{site_id, slug, orderKey: site.target_city, order: cityOrder(orderKey), planned, fixedWindow, clientName: dossier.client.name}`.
   - `orderKey` = the site's `target_city` (the dossier `target_city` the page's providers belong to). `cityOrder(key)` = that geography's `ranking.order` — build a `Map<string, string[]>` from `providersFile.geographies`.
   - `planned` = `providersForGeo(planForSite, page.slug, geo)` returns non-null — i.e. the plan row is `site_placement === 'rank'` and its `rank_topn_slug === page.slug`. Peer topn pages never satisfy this.
   - `fixedWindow` = `validated.ranked_window` for a non-affected site whose `providersByKind` row comes from a copied `repairSpec` brief. Affected sites and fresh sites → null.
   - Ordering: build per site in `sites` order and per sitemap in `pageEntries` order (canonical network order). Iterating in that order IS the deterministic `assignRankedWindows` input.
3. `assignRankedWindows(inventory)` returns `Map<site/slug, window>`; split per site into `windowsBySlug`.
4. `briefJson` signature extends with the page's `ranked_window | null`; emit `...(rankedWindow === null ? {} : {ranked_window: rankedWindow})` in `bodyJson`, and only for `page_kind === 'topn_list'` (peer topn rows receive windows too).
5. In `main`'s build/write map, look up `page.page_kind === 'topn_list'` → `siteInputs.windowsBySlug.get(page.slug) ?? null` and pass it to `briefJson`.
6. `routedRepairBriefs` copy path: `repairSpecAbs` briefs may already carry `ranked_window` — the copy path passes `brief` through unchanged, so nothing to add; but the `affected` rebuild path emits a fresh `briefJson` whose `ranked_window` argument is the newly assigned one (never a stale fixed value — affected sites regenerate).
7. Write `ARTIFACT_ROOT/link-rank-windows.json` (schema_version `0.1.0`, `generated_at`, `network_id`) recording per `site/slug`: `{site_id, slug, window, planned, fixed}` — the audit subroutine's inspection file. Shape:

```json
{ "_schema_version": "0.1.0", "generated_at": "...", "network_id": "...",
  "windows": [{ "site_id": "...", "slug": "...", "window": {"start":1,"length":4}, "planned": true, "fixed": false }] }
```

   (Unassigned topn rows — a geography with <3 providers — get `window: null`.)
8. `client_link` copying: no change needed beyond what exists; the brief's `client_link` field continues to flow through `bodyJson`'s spread of `bodyFields`/`extra` — verify `client_link`, `client_url`, `client_name`, `planned_topn_slug` are copied from `providersForGeo` context today; if a copied repair brief lacks `ranked_window`, assign it now (fresh assignment covers it).

Note: `PageSpec`/`writeSite` in the test already pass `providers`; `loadSitemap` requires the field — keep its `?:` optionality.

## 5. Do-not, reasons and exceptions

- Do not edit tests: locked.
- Do not modify `network-plan` or the sitemap schema: windows are a content-stage concept.
- Do not drop the copied-brief `ranked_window` for non-affected sites: D3 says prep fixed = preserved.
- Do not emit `ranked_window` on non-topn briefs.
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the new test describe and the library contract. (~6 files, ~25 turns)
2. Extend `SiteInputs`, build the inventory in `main`, wire `windowsBySlug` through `briefJson`.
3. Write `link-rank-windows.json` once per run.
4. `bun install --frozen-lockfile --backend=copyfile` if needed; run §7 commands and iterate.
5. Commit `prepare-briefs.ts` only.

## 7. Commands

```
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'ranked window'
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/test-write-satellite-content/test/prepare-smoke.test.ts
```

Keep output only through `akrogon run-check --name u2 -- <cmd>` and cite the printed `check u2: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 commands are green, only `prepare-briefs.ts` changed, and the commit has no test-file changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
