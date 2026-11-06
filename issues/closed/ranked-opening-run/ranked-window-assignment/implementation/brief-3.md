# Brief 3 — U3: verify-network ranked-window check

## 1. Goal

Land plan decisions D3, D5 for leaf `ranked-window-assignment`: verify-network reassigns windows (fail-open on missing U1 dependency surfaces as a test import), checks every in-scope `topn_list` artifact's printed list against its window via `checkRankedList`, and reports `ranked_list_window_mismatch` under the `'links'` kind. Owned paths:

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/data/verify-item-kinds.json` (add `ranked_list_window_mismatch: 'links'`)

The committed test additions in `.claude/skills/write-satellite-content/test/verify-network.test.ts` ("ranked window verification" and "legacy ranked windows" describes, plus `providers` on `writeSitemap`) must pass unchanged.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` is fully green (no fails).
2. A regenerated artifact whose printed window differs from the assignment fails `ranked_list_window_mismatch` with detail `expected start <w.start> length <w.length>, printed start <s> length <n>`.
3. Briefs with no `ranked_window` (legacy) are verified as `window: null` — same findings as before this change.
4. Non-regenerated (affected==false) artifacts are never re-checked; verify trusts the recorded brief window.
5. No test-file edits.

## 3. Read-first list

- The new describes in `.claude/skills/write-satellite-content/test/verify-network.test.ts` — exact expectations, `bodyLabeledList`/`bodyExcludes`/`writeSchemaSidecars`/`cycleSite`/`workConfig`/`readReasons` helpers.
- `.claude/skills/_shared/libraries/ranked-window.test.ts` — library contract.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `checkPage`, `PageCheckCtx`, `SitemapPage`, `LoadSitesFn`, `loadProviders`, `sitemapOf`, `providersForGeo`, `pages`/`peerRoutes` stubs.
- `.claude/skills/write-satellite-content/data/verify-item-kinds.json`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Interface to consume (U1):

```ts
import { assignRankedWindows, checkRankedList } from '../../_shared/libraries/ranked-window';
```

Changes:

1. `verify-item-kinds.json` `verify.network.page.items`: append `"ranked_list_window_mismatch": "links"`.
2. `SitemapPage` gains `ranked_window?: { start: number; length: number } | null` (optional; briefs carry it, sitemaps need not — the test's `writeSitemap` passes `providers`; brief `ranked_window` reaches verify through the brief file, not the sitemap).
   Correction — decide by reading how `checkPage` discovers the window: the brief on disk is the source of truth (`repairSpecAbs` read / `providersByKind` copy). Verify's inventory per in-scope topn page:
   - `orderKey` = `site.target_city`
   - `order` = the geography's `ranking.order` for that city
   - `planned` = `providersForGeo(planForSite, page.slug, geo) !== null`
   - `fixedWindow` = the on-disk brief's `ranked_window` for this page when it exists (D3: any brief window registers as fixed) — for regenerated pages too? No: a regenerated artifact's OWN brief is rewritten by assemble, so verify reads the artifact-directory brief. The artifact dir `briefs/<slug>.json` is written by assemble-page from the repaired/copied brief — the recorded window is what assemble used. Verify reads `<artifact> briefs/<slug>.json` `ranked_window` as this page's window when present; absent → `fixedWindow: null`.
   - For PEER topn pages on other sites (to register openings), the peer's recorded window registers fixed when the peer site is non-affected (not regenerated this run); when the peer IS affected, its window is assigned freely by the same pass.
   - `clientName` = `providers.client.name`.
3. In `main` (or `checkPage` driver scope): build the inventory across all loaded sites' sitemaps — every `page_kind === 'topn_list'` row — pass `providers.geographies` order map + `affected`/`regen` info. `assignRankedWindows` → per-site `windowsBySlug`.
4. `checkPage`: for `page.page_kind === 'topn_list'` with a resolvable geography (providersForGeo or the geo loop) — outside the `regen` early-return so regenerated artifacts are checked too:
   ```ts
   const window = windowsBySlug.get(page.slug) ?? null;
   pushAll(checkRankedList({
     body: artifactBody, order, label: '',
     window,
     plannedPage: providersForGeo(planForSite, page.slug, geo) !== null,
     clientLinkExpected: planned has client_link && position 'body',
     clientUrl: providers.client.website, clientName: providers.client.name,
   }).map(f => ({item: f.code + (f.detail === '' ? '' : ': ' + f.detail), kind: kindOf(f.code)})));
   ```
   Where `label` — the labeled-item paragraph text the audit's position check requires — comes from the link plan `rank_label` when the plan supplies one, else `''` (the test's `writeRankLinkPlan` does not supply `rank_label`; check whether the audit fixture plan shape has it — if not, pass `rank_label: ''` and the excluding-page `client_link_wrong_item` check's label clause accepts on the other legs… wait, no: D8's label requirement is in the AUDIT (link-payload), not verify. For verify's `checkRankedList` call, `label` is only used by the excluding-branch leg that requires the paragraph text to include the label. The test's `bodyExcludes` client paragraph is `our featured plumber is <a>Client Co</a> for tucson readers.` — with `label: ''`, `<p>.text.includes('')` is true, so `label: ''` is safe and simplest. Pass the real label if the plan exposes one; `''` otherwise.)
   - `kindOf`: `verify-item-kinds.json` lookup — `ranked_list_window_mismatch` → `'links'`, `ranked_list_section_missing` → `'structure'`, `ranked_list_numbering`/`ranked_list_extra_item`/`ranked_list_item_wrong_provider`/`ranked_list_excludes_client`/`ranked_list_client_link_wrong_item` → `'links'` (all already mapped except the new one; keep the table the single source).
   - Placement in `checkPage`: inside the existing ranked/topn block, after the numbered/label checks, using the `order`/`geo`/`providers`/`planForSite` already resolved there. Guard on `geo === null` the same way the existing block does. Run it for `regen` artifacts too — the block currently sits inside `if (!regen)`? Check: `checkPage` runs `routes`/`clientLink`/`sidebar`/`images`/`homeTitle` for `!regen` artifacts; schema/fact/copy checks for regen. The ranked-shape check belongs OUTSIDE the regen skip — a regenerated artifact can drift from the window again and must be caught this run (test: "flags a regenerated artifact whose printed window differs"). Call `checkRankedList` unconditionally for topn pages with a resolved geo; feed the artifact body's rendered HTML (same `artifactBody` the copy/image checks read — the body file path is `routeFile`-equivalent; the existing code reads `body_path`/`bound body` for the copy check — reuse that text).
   - IMPORTANT: the artifact dir contains HTML dist files; `checkRankedList` takes markdown `body` and renders it — feeding HTML through markdown-it `html:true` passes the markup through, and the `<ol>` still parses. Confirm by feeding the same body string the existing checks use; if the artifact body is raw HTML that is still correct input.
5. Legacy: brief without `ranked_window` → `windowsBySlug` has no entry → `window: null` → no `window_mismatch` leg; section/numbering/extra/wrong-provider/excludes/link-item checks still run (legacy tests in "legacy ranked windows" describe pin this).
6. The existing numbered-list check inside `checkPage` (`bodyLabeledList`'s `rankedListItems`-style checks are NOT in verify today — verify has no ranked-shape emission; you are ADDING the first one. Do not add a separate numbering block; `checkRankedList` emits `ranked_list_numbering` itself.)

## 5. Do-not, reasons and exceptions

- Do not edit tests: locked.
- Do not re-check artifacts when `regen === false` beyond the window check for the SAME page — actually: non-regen artifacts are trusted entirely; the window check itself is part of `checkPage`'s ranked block which runs for every `artifact` row. Read the current flow and keep non-regen artifact trust: the new check runs only when the check already reads the artifact body — if `!regen` artifacts never read bodies today, gate the ranked check to `regen || <body already loaded>`; the test's non-regen expectations (affected==false artifacts produce `checked`) must not turn into body reads that re-fail repaired pages. Decide from the code path, not this paragraph: the rule is "regenerated artifacts get checked; non-regenerated artifacts are trusted".
- Do not emit items for pages with unresolved geography (same skip as today's providers block).
- Do not add `ranked_list_*` items for non-topn pages.
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the new test describes and the library contract. (~6 files, ~25 turns)
2. Add the `verify-item-kinds.json` line.
3. Build the inventory + `windowsBySlug` in the verify driver.
4. Wire `checkRankedList` into `checkPage`'s topn path with the regen rules above.
5. `bun install --frozen-lockfile --backend=copyfile` if needed; run §7 and iterate.
6. Commit `verify-network.ts` + `verify-item-kinds.json`.

## 7. Commands

```
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'ranked window'
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
```

Keep output only through `akrogon run-check --name u3 -- <cmd>` and cite the printed `check u3: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 commands are green, only the two owned paths changed, and the commit has no test-file changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
