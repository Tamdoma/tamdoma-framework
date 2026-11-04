# Sub-brief 2: U2 assembly block + finding rename (ranked-list-window)

## 1. Goal

Repoint `assemble-page.ts`'s `topn_list` block at the new `rankedListItems(root, order)` locator, with start-offset indexing and the `ranked_list_excludes_client` rename (plan D3, D4). `verify-network.ts`'s finding-kind map gets the new name.

## 2. Numbered acceptance criteria

1. `assemble-page.test.ts` passes whole (98 tests), including the `windowed ranked list` describe (start=3 assembles; `start` ≠ first item rank → `ranked_list_numbering`; item ≠ `order[start-1+i]` → `ranked_list_item_wrong_provider`; run past `order` → `ranked_list_extra_item`; windowed run with the client in its slot assembles; excluded runs → `ranked_list_excludes_client`; link outside the client slot → `ranked_list_client_link_wrong_item`), the provider-list presence/ambiguity/steps cases → `ranked_list_section_missing`, and every pre-existing case.
2. `verify-network.ts` maps `ranked_list_excludes_client` to `links` and no longer contains `ranked_list_stops_before_client`.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u2/.claude/skills/write-satellite-content/scripts/assemble-page.ts` (topn_list block ~L500–545)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u2/.claude/skills/_shared/libraries/ranked-list.ts` (landed interface — read it, do not edit)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u2/.claude/skills/write-satellite-content/scripts/verify-network.ts` (finding map ~L168–175)
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u2/.claude/skills/write-satellite-content/test/assemble-page.test.ts` (contract — do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `.claude/skills/write-satellite-content/scripts/verify-network.ts`.

Landed locator interface (read the file for the exact names):

```ts
export interface RankedItem { el: HTMLElement; provider: string | null }
export function rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null
```

In the `topn_list` + `provider_context` block:

- `const found = rankedListItems(root, order)`; `found === null` → `ranked_list_section_missing` (existing finding line).
- Else destructure `{ items, start }`. When `items[0].provider !== null` and `start !== order.indexOf(items[0].provider) + 1` → `ranked_list_numbering` (skip the numbering check entirely when item 0's provider is null).
- For item `i`: `start + i > order.length` → `ranked_list_extra_item: <item text>`; else `items[i].provider !== order[start - 1 + i]` → `ranked_list_item_wrong_provider: <item text>` — except the client slot: `i === clientRank - start` and the item carries the client URL link (`itemLinksClient(items[i].el)`) exempts `wrong_provider` (the branded anchor does not contain the client name; `ranked_list_client_link_wrong_item` judges that slot instead). Keep `itemLinksClient` as-is, called on `items[i].el`.
- `clientRank = order.indexOf(brief.client_name ?? order[0] ?? '') + 1` (unchanged).
- Planned page (`slug === brief.planned_topn_slug`): `clientItem = items[clientRank - start]?.el`; when `clientRank` lies outside `[start, start + items.length)` → `ranked_list_excludes_client` (replaces `ranked_list_stops_before_client`; keep the same `paragraph-0` shape). `ranked_list_client_link_wrong_item` unchanged except the windowed index.
- `verify-network.ts`: rename the map entry `ranked_list_stops_before_client` → `ranked_list_excludes_client`.

Preceding unit landed: `ranked-list.ts` rewrite (U1) — already on your HEAD; read the new file to confirm signatures before writing code.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, doc file, `ranked-list.ts`, `link-payload-core.ts`, or the e2e runner — reasons: tests are the committed contract; the locator is U1's landed interface; audit/e2e are later units. Exception: a revised brief from A.
- Do not keep `ranked_list_stops_before_client` alongside the new name — reason: the rename is atomic; repair docs and tests name only the new finding. Exception: none.
- Do not add `provider === null` exemptions outside the client slot — reason: a null provider anywhere else is `ranked_list_item_wrong_provider`. Exception: the client slot only, per section 4.
- A planned test red once your code is correct is a mismatch to return, never a test fix. Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `ranked-list.ts` (new interface), `assemble-page.ts` block, `verify-network.ts` map, and the `windowed ranked list` + `earned-rank` describes in `assemble-page.test.ts`.
3. Rewrite the topn_list block and rename the map entry.
4. `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — expect all pass.
5. `grep -rn "ranked_list_stops_before_client" .claude/ | grep -v issues/` — expect no output.
6. Commit both files. Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
- Output kept via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Full `assemble-page.test.ts` green, no `ranked_list_stops_before_client` references, one commit. Report: changed files and reasons, tests run with pasted results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
