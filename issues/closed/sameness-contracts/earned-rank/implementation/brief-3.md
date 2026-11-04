# Brief 3 — U3 write-satellite-content: earned-rank dossier, links, assembly, briefs, verify (plan D2, D5, D6, D7)

## 1. Goal

Key the writer-side rank rules to the client's earned rank in `ranking.order` instead of item 1, thread the client name through the brief, and drop the dossier's client-first validation. Plan decisions D2, D3, D5, D6, D7. Leaf: earned-rank.

`rankedListItems` already exists on this checkout (U4 landed): `import { rankedListItems } from '../../_shared/libraries/ranked-list'` — check the import path used by the file you edit (`_shared` is `.claude/skills/_shared`).

## 2. Numbered acceptance criteria

1. `content-weaver-contract.test.ts` green: `validateDossierGeography` accepts a client at rank 3 and a client-first dossier; `assertPageLinks`/`assertClaimBindings` allow the client URL only inside rank item k (k = client's 1-based index in `geography.ranking.order`) on the planned top-N page, `CLIENT_LINK_MISPLACED` elsewhere, `RANK_ITEM_LINK_FORBIDDEN` for non-client links; missing `clientName` ⇒ nothing exempted.
2. `assemble-page.test.ts` green: new finding names and prefix checks exactly as the committed tests spell (`ranked_list_section_missing`, `ranked_list_numbering`, `ranked_list_item_wrong_provider`, `ranked_list_extra_item`, `ranked_list_stops_before_client`, `ranked_list_client_link_wrong_item`) for `topn_list` pages when `provider_context` is non-null and `swaps.length === 0`; refused-injection bodies skip the block as today.
3. `prepare-briefs.test.ts` green: briefs gain `client_name` iff `provider_context` is non-null; `page-brief.schema.json` permits optional nonblank `client_name` (`additionalProperties: false` stays).
4. `verify-network.test.ts` green: review-page checks rerun the item-k rule with the dossier's `client.name`; repair items report `client_link_misplaced: rank item N` for the printed item index.
5. Any other `assertClaimBindings` callers keep working — pass `inputs.dossier.client.name` (or the dossier value available there); an empty `order` makes k = 0, exempting nothing.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `validateDossierGeography` ~L548-595, `rankItems` ~L648, `assertPageLinks` ~L1046-1110, `assertClaimBindings` ~L886 (gains `opts.clientName`), `ReviewPageContext`/`runReviewPageChecks` tail (ctx gains `client_name?: string`).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — ranked-list block ~L525-545 (currently uses `firstRankedListItem`, now gone — replace with `rankedListItems`), `Brief` interface (gains `client_name`), `runReviewPageChecks` call ~L639.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `SiteInputs`/`siteInputs` ~L195-250 (gains `clientName` from `dossier.client.name`), `briefJson` L911-980.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — optional `client_name` (type string, minLength 1).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `ITEM_KIND` L140-185 (rename `ranked_list_first_item_not_client` entry to `ranked_list_client_link_wrong_item`; add entries for `ranked_list_numbering`, `ranked_list_item_wrong_provider`, `ranked_list_extra_item`, `ranked_list_stops_before_client` mapping to kind `links` exactly as `ranked_list_section_missing` does), dossier load L334, ctx build ~L660-690 (`client_name: inputs.dossier.client.name` or equivalent).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own:
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`

Changes:
1. `content-weaver-contract.ts`: (a) `validateDossierGeography` — delete the `order[0]`-client check and the strictly-best check, keep every other rule verbatim. (b) `assertPageLinks`: `const k = opts.clientName === undefined ? 0 : geography.ranking.order.indexOf(opts.clientName) + 1`; client URL inside a rank item is allowed iff `plannedTopnPage && item === k` (k=0 ⇒ never), else `CLIENT_LINK_MISPLACED` naming the item; non-client links stay `RANK_ITEM_LINK_FORBIDDEN`. `opts` gains `clientName?: string`. (c) `ReviewPageContext` gains `client_name?: string`; `runReviewPageChecks` passes it as `clientName`.
2. `assemble-page.ts`: `Brief` gains `client_name?: string`; pass `client_name: brief.client_name` into `runReviewPageChecks`. Replace the first-item block: on every `topn_list` page with `provider_context !== null` and `swaps.length === 0` and an injected (or link-free) body — render with the same MarkdownIt path, locate the list via `rankedListItems`; no located list ⇒ `ranked_list_section_missing`; `<ol start>` present and ≠ 1 ⇒ `ranked_list_numbering`; for item index i (1-based) beyond `order.length` ⇒ `ranked_list_extra_item`, else item i whose text lacks `order[i-1]` ⇒ `ranked_list_item_wrong_provider`. On the planned top-N page (`slug === planned_topn_slug`) additionally: `items.length < k` ⇒ `ranked_list_stops_before_client`; the planned client anchor not inside `items[k-1]` ⇒ `ranked_list_client_link_wrong_item` (k from `provider_context.ranking.order.indexOf(brief.client_name) + 1`; absent name ⇒ 0).
3. `prepare-briefs.ts`: `SiteInputs` gains `clientName` (from the dossier's `client.name` where the geography is selected); `briefJson` emits `client_name: inputs.clientName` iff `provider_context` is non-null.
4. `page-brief.schema.json`: add `client_name` as optional `{ "type": "string", "minLength": 1 }`.
5. `verify-network.ts`: `ITEM_KIND` rename/adds per above; pass the dossier client name into the review ctx and into non-review `assertClaimBindings` calls where the dossier is loaded.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, or `_shared` file; a wrong or red planned test is a mismatch returned to A.
- Do not change repair-kind values other than the listed rename/additions.
- Do not reorder or reformat untouched code.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons and exceptions restated: product-only diff; plan is the contract; mismatches return, they do not self-fix.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `content-weaver-contract.ts` (criterion 1), run its test.
3. `page-brief.schema.json` + `prepare-briefs.ts` (criterion 3), run its test.
4. `assemble-page.ts` (criterion 2), run its test.
5. `verify-network.ts` (criteria 4-5), run its test.

Advisory size: 5 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name weaver-contract -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `akrogon run-check --name assemble-page -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
- `akrogon run-check --name prepare-briefs -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name verify-network -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

## 8. Done-when, evidence and report

Commit the five product files (no Test-Change trailer needed). Report the commit ID, the `check <label>:` lines, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
