# Brief 4 — U4 audit core: rankedListItems + earned-rank client item (plan D4, D8)

## 1. Goal

Replace the first-item ranked-list finder with an all-items finder, and key the audit's rank placement to the client's earned rank from the sitemap's `providers` order. Plan decisions D3, D4, D8. Leaf: earned-rank.

## 2. Numbered acceptance criteria

1. `ranked-list.test.ts` green: `rankedListItems(root)` returns every `<li>` of the located list in order, `[]` when the list is absent; `isRankedListHeading` unchanged.
2. `run-fixtures.ts --only client-link` green: rank site with client at `providers` index 1 passes when the client anchor sits in `<li>` #2; `first-item`, `unranked-list`, `no-providers` each yield `position_mismatch`; `text-mismatch` still yields `anchor_text_mismatch`.
3. `check-site-design.test.ts` green (it consumes `evaluateClientLinkPlan` through `site-package-render.ts`): client link inside `items[k-1]` passes; outside fails `SITE_PACKAGE_CLIENT_LINK`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/ranked-list.ts` — whole file (29 lines).
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — `ClientLinkSitemapPage` ~L47, `evaluateClientLinkPlan` L75-150, rank leg uses `firstRankedListItem` at ~L135.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `SitemapDocument` L198.
- `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` and `run-fixtures.ts` `makeRankLinkSite`/`expectedRankViolations` (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own these product files:
- `.claude/skills/_shared/libraries/ranked-list.ts`
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`

Changes:
1. `ranked-list.ts`: replace `firstRankedListItem` with `rankedListItems(root: HTMLElement): HTMLElement[]` — same heading locate and sibling walk, but collect all `<li>` children of the found `<ol>` (reuse `firstListItem`'s `childNodes` ELEMENT_NODE/`li` test via a small `listItems` helper); `[]` where it returned `null`. Remove `firstRankedListItem`. Keep `isRankedListHeading` and the doc comment's heading rules (update the comment: the ranked list is the first `<ol>` after the ranked-list h2 before the next h1/h2).
2. `link-payload-core.ts`: `ClientLinkSitemapPage` gains `providers?: string[]`. Import `rankedListItems` instead of `firstRankedListItem`. Rank `placementHolds`: find the sitemap row for `plan.rank_topn_slug`, `k = (row?.providers ?? []).indexOf(plannedLink?.anchor_text ?? '') + 1`; holds iff `k > 0` and `isDescendant(anchor, rankedListItems(root)[k-1])`. (`plannedLink` is in scope in that loop.)
3. `audit-core.ts`: `SitemapDocument` pages gain `providers?: string[]`.

Do NOT touch `one-client-link-e2e-runner.ts`, `run-fixtures.ts`, `ranked-list.test.ts`, `check-site-design.test.ts` — already updated on the leaf branch; they fail to import until your commit lands, which is expected.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture; a wrong or red planned test is a mismatch returned to A.
- Do not keep a `firstRankedListItem` alias — the export is replaced (other callers land in a later wave).
- Do not reorder or reformat untouched code.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons and exceptions restated: product-only diff; plan is the contract; mismatches return, they do not self-fix.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `ranked-list.ts` (criterion 1).
3. Edit `link-payload-core.ts` and `audit-core.ts` (criteria 2-3).
4. Run the three commands; confirm green.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name ranked-list -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`
- `akrogon run-check --name audit-client-link -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link`
- `akrogon run-check --name check-site-design -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts`

## 8. Done-when, evidence and report

Commit the three product files (no Test-Change trailer needed). Report the commit ID, the `check <label>:` lines, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
