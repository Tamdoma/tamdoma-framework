# Brief 4 — U4: assemble-page delegates to checkRankedList and repairs carry the window

## 1. Goal

Land plan decisions D7, D9 for leaf `ranked-window-assignment`: replace the inline ranked block in `checkPage` with `checkRankedList`, use `brief.ranked_window`, and make `repairBrief` carry `ranked_window` (synthesized bases get the assignment, copied bases keep theirs). Owned paths:

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`

The committed test additions in `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (new "ranked window assembly" describe, plus `providers` on `PageSpec`/`writeSite` and `writeDossier`/`writeRankLinkPlan`/`writePools`/`writeChrome` fixtures) must pass unchanged.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` is fully green (no fails).
2. `runCheck` writes `ranked_window` into the artifact brief for topn pages and checks the body against it.
3. `repairBrief` synthesized bases carry `client_link`, `client_url`, `client_name`, `planned_topn_slug`, and `ranked_window`; copied bases keep their recorded window.
4. Paragraph-0 emits findings as `code: detail` (or bare code when detail is `''`).
5. No test-file edits.

## 3. Read-first list

- The new describe in `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — exact expectations (`readText`/`repairSpecAbs`/`readRepairs`/`rankedPar` helpers; bodies `bodyOl`.
- `.claude/skills/_shared/libraries/ranked-window.test.ts` — `checkRankedList` contract.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `REQUIRED_BRIEF_FIELDS`, `checkPage` (esp. `providers`/`geo`/`order`/`briefLabel`/`plannedPage`/`clientLinkExpected`/`itemLinksClient`, paragraph-0 emission, `swaps` skip), `briefJson`, `repairBrief` (`REPAIR_ARTIFACT_FIELDS`, `rankPlanned`, `base` synthesize + copy).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `parseRanking` (already used for `label`).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `SiteInputs.windowsBySlug` reference (U2).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Interface to consume (U1): `import { checkRankedList } from '../../_shared/libraries/ranked-window';` and `RankedWindow` type.

Changes in `assemble-page.ts` only:

1. `REQUIRED_BRIEF_FIELDS`: unchanged — `ranked_window` is OPTIONAL (absent = legacy null).
2. `checkPage` topn path: where `brief.page_kind === 'topn_list' && geo !== null` (and only when the geo resolves — same guard as today):
   - Read `window` = the `ranked_window` field from the parsed brief when present — shape `{start: number; length: number}` — else `null`. Trust it (the artifact brief was written by this script; malformed = schema's problem).
   - Replace the inline numbered/provider/excludes/item-link emission with:
     ```ts
     const findings = checkRankedList({
       body: linked.body, order, label: briefLabel,
       window,
       plannedPage: plannedPage as boolean, clientLinkExpected,
       clientUrl: providers!.client.website, clientName: providers!.client.name,
     });
     for (const f of findings) fail(f.code + (f.detail === '' ? '' : ': ' + f.detail));
     ```
     Emitted at the same paragraph-0 failure site the inline block uses today (so `out.client_items_paragraph_zero` records it), same `swaps` guard (ranked checks skipped for swap repairs — keep the existing `swaps.size === 0` gating exactly).
   - `clientUrl` for `itemLinksClient`: the lib does the client-anchor test itself — delete the local `itemLinksClient` helper if it is used nowhere else (check).
   - `window` source in `checkPage`: the parsed artifact brief's own `ranked_window` — the brief on disk is authoritative there.
   - `providersForGeo`/`plannedPage`/`clientLinkExpected` stay as they are.
3. `briefJson`: gains optional `ranked_window` — `...(rankedWindow === null ? {} : {ranked_window: rankedWindow})` on `bodyJson` — ONLY for `page_kind === 'topn_list'`. Assemble writes fresh briefs too, so it needs its own window source: build the same inventory as U2 in assemble's `main` (it already loads `providersFile`, `sitemapOf`, and plan rows — the same inputs): every `topn_list` row of every site → `orderKey = site.target_city`, `order` = that geography's `ranking.order`, `planned` = `providersForGeo(planForSite, page.slug, geo) !== null`, `fixedWindow` = the recorded `ranked_window` on a copied repair brief for a page whose artifact is not regenerated this run (non-affected) else null, `clientName` = `providersFile.client.name`. `assignRankedWindows` → `windowsBySlug` on `SiteInputs`; the build map passes `windowsBySlug.get(page.slug) ?? null` to `briefJson` for topn pages. Standalone assemble runs (the tests) must produce the asserted assignment with no prior artifact.
   - `REPAIR_ARTIFACT_FIELDS` gains `'ranked_window'` so copied repair briefs keep their recorded window.
   - Synthesized `base` in `repairBrief` gains `ranked_window` from the same `windowsBySlug` lookup (thread it — `repairBrief`'s signature may grow a `window` parameter). `client_link`/`client_url`/`client_name`/`planned_topn_slug` for rankPlanned are already handled.
   - Copied repair briefs: `ranked_window` passes through verbatim when present (the copy spreads brief fields — verify; if the copy uses a field whitelist, add `ranked_window`).
4. Paragraph-0 emission format: today it is `fail('topn_page_ranked_list_item_wrong_provider', item.text.trim())` → produces `topn_page_ranked_list_item_wrong_provider: <text>` — the plan standardizes emission to `code: detail`; the new lib's codes are `ranked_list_*`. The test's `rankedPar` reads `page_kind: 'ranked_list'` + `method: 'quality'` — emission must keep `{page_kind: 'ranked_list', method: 'quality', reason: <code: detail>}` exactly as the current block produces.

## 5. Do-not, reasons and exceptions

- Do not edit tests: locked.
- Do not leave the inline numbered/provider/window checks beside the lib call: one source of truth — delete the replaced block.
- Do not run ranked checks for swap repairs (`swaps.size > 0`) — existing guard stays.
- Do not hard-fail on `label: ''` — audit's label leg is link-payload's concern; assemble passes `briefLabel` as today.
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the new describe and the lib contract. (~6 files, ~30 turns)
2. Build the inventory/`windowsBySlug` in `main` (mirror U2's build: every `topn_list` row of every site; `orderKey = site.target_city`; `fixedWindow` = a recorded `ranked_window` on the copied repair brief for non-regenerated pages — in assemble's context: `repairSpecAbs` brief windows for pages whose artifact stays (non-affected) register fixed; affected pages' windows reassign freely).
3. `briefJson` emits `ranked_window`; `REPAIR_ARTIFACT_FIELDS` + synthesized `base` carry it.
4. `checkPage` swaps the inline block for `checkRankedList`.
5. `bun install --frozen-lockfile --backend=copyfile` if needed; run §7 and iterate.
6. Commit `assemble-page.ts` only.

## 7. Commands

```
bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'ranked window'
bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts
```

Keep output only through `akrogon run-check --name u4 -- <cmd>` and cite the printed `check u4: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 commands are green, only `assemble-page.ts` changed, and the commit has no test-file changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
