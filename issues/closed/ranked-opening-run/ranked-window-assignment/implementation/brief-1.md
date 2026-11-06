# Brief 1 — U1: shared ranked-window library and brief schema

## 1. Goal

Land plan decisions D1, D2, D4 (schema half) and D6 for leaf `ranked-window-assignment`: the pure shared library every gate consumes, plus the `ranked_window` field on the page-brief schema. Owned paths:

- `.claude/skills/_shared/libraries/ranked-window.ts` (new)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (add the field)

The committed test `.claude/skills/_shared/libraries/ranked-window.test.ts` already exists and must pass unchanged; it is the contract.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts` is fully green.
2. `page-brief.schema.json` accepts an optional `ranked_window` object `{start: integer >=1, length: integer >=1}` with `additionalProperties: false` inside it; briefs without it still validate; the field is not in `required`.
3. No other file changes; `ranked-list.ts` is untouched.

## 3. Read-first list

- `.claude/skills/_shared/libraries/ranked-window.test.ts` — the exact contract; read it top to bottom first.
- `.claude/skills/_shared/libraries/ranked-list.ts` — `rankedListItems(root, order)` returns `{items: {el, provider, index}[], start: number} | null`; reuse it inside `checkRankedList`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` lines ~500–540 — the existing ranked check whose semantics `checkRankedList` absorbs (`itemLinksClient` anchor test; paragraph-0 emission stays the caller's).
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — the `planned_topn_slug` property is the pattern for the new field.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

New module exports (exact signatures the test imports):

```ts
export type RankedWindow = { start: number; length: number };
export type RankedPageInventory = {
  site_id: string;
  slug: string;
  orderKey: string;      // group identity; same-city sites share the group's order
  order: string[];       // the city's ranking.order
  planned: boolean;
  fixedWindow: RankedWindow | null;
  clientName?: string;   // dossier client.name; test fixtures leave it unset
};
export function assignRankedWindows(pages: RankedPageInventory[]): Map<string, RankedWindow>; // key 'site/slug'
export function checkRankedList(input: {
  body: string; order: string[]; label: string;
  window: RankedWindow | null;
  plannedPage: boolean; clientLinkExpected: boolean;
  clientUrl: string; clientName: string;
}): { code: string; detail: string }[];
```

`checkRankedList` renders `body` with markdown-it `html: true` then node-html-parser (the same libraries ranked-list.ts and assemble-page.ts import), then emits findings in this order:

1. `rankedListItems` null → `{code: 'ranked_list_section_missing', detail: ''}` and stop.
2. `items[0].provider !== null && start !== order.indexOf(items[0].provider) + 1` → `ranked_list_numbering` (detail `''`).
3. Per item index `i`: `start + i > order.length` → `ranked_list_extra_item` (detail: item's trimmed text). Else `item.provider !== order[start - 1 + i]` and NOT (`i === clientRank - start` and the item anchors the client URL — same `itemLinksClient` test as assemble-page) → `ranked_list_item_wrong_provider` (detail: item's trimmed text). `clientRank = order.indexOf(clientName) + 1` (0 when absent).
4. `window !== null` and (`start !== window.start` or `items.length !== min(window.length, order.length - window.start + 1)`) → `ranked_list_window_mismatch` with detail exactly `expected start <window.start> length <window.length>, printed start <start> length <items.length>`.
5. `plannedPage` only: `windowCovers` — `window === null` ⇒ legacy rule (`clientRank` inside the printed run or the client item present); `window !== null` ⇒ `clientRank >= window.start && clientRank < window.start + min(window.length, order.length - window.start + 1)`. Covering: `ranked_list_excludes_client` when the client's rank is outside the printed run; `ranked_list_client_link_wrong_item` (detail `clientUrl`) when `clientLinkExpected` and the client's printed item lacks the client anchor. Excluding: `ranked_list_client_link_wrong_item` (detail `clientUrl`) when `clientLinkExpected` and (no client anchor exists in the body, or the anchor's `closest('ol')`/`closest('footer')` is non-null, or its containing `<p>` text does not include `label`).

`assignRankedWindows` groups pages by `orderKey` and processes each group's pages in input order (callers feed canonical order):

- Candidates by ascending `start`: `start` in `1..max(1, N-2)`; `length = min(5, N - start + 1)`; printed run = `min(length, N - start + 1)`; keep candidates whose printed run is >= 3. N=3 admits `{1,3}` only; N<3 assigns nothing for that group.
- A window's opening = its first `min(4, printed)` providers.
- `k` = the client rank: `order.indexOf(page.clientName) + 1` from any group page that sets `clientName`; `k <= 0` means no client rank in this order.
- Fixed windows register first: `fixedWindow` pages keep their window and occupy its opening. A fixed window containing `k` satisfies the cover.
- Covering rule (only when `k >= 1` and no fixed window contains `k`): the first non-fixed `planned` page in group order gets `{start: min(k, max(1, N-2)), length: min(5, N - start + 1)}` — `k <= N-2` yields `{k, min(5, N-k+1)}`; `k > N-2` yields the last full window, still containing `k`. Its opening registers. When `k <= 0` or a fixed window covers, no page is a cover target.
- Remaining non-fixed pages in group order: take the first candidate whose opening is unused AND — for every page other than the cover target — that does not contain `k`. If none exists, non-cover pages take the first candidate not containing `k`; if even that does not exist, the first candidate overall (honest repetition; the client may print).
- Pure and deterministic: same input produces the same map. Writes nothing, reads nothing.

`page-brief.schema.json`: add under `properties` (near `provider_context`/`planned_topn_slug`):

```json
"ranked_window": {
  "type": "object",
  "additionalProperties": false,
  "required": ["start", "length"],
  "properties": {
    "start": { "type": "integer", "minimum": 1 },
    "length": { "type": "integer", "minimum": 1 }
  }
}
```

Not in `required`.

## 5. Do-not, reasons and exceptions

- Do not edit the test file or any test: locked. Mismatch → return the mismatch with evidence.
- Do not touch `ranked-list.ts`: callers share it.
- Do not add exports beyond the two functions and the types the test imports.
- Do not validate `window` inputs beyond type trust: malformed brief windows are the caller's trust boundary (D3).
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the test file top to bottom; derive every asserted shape before writing code. (~3 files, ~15 turns)
2. Write `ranked-window.ts`.
3. Edit `page-brief.schema.json`.
4. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent, then run §7 and iterate to green.
5. Commit only the two owned paths.

## 7. Commands

```
bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts
```

Keep output only through `akrogon run-check --name u1 -- <cmd>` and cite the printed `check u1: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 is green, only the two owned paths changed, and the commit touches no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
