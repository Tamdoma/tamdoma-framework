# Plan: ranked-list-rule

Debate is off (`debate: "no"`); this synthesis derives directly from the brief and the locked design.

## Decisions

- D1 — One shared finder module at `.claude/skills/_shared/libraries/ranked-list.ts`. It exports `isRankedListHeading(text: string): boolean` (today's canonicalization: `text.trim().toLowerCase().match(/[a-z0-9]+/g)?.join('-')` tested against `/(^|-)ranked-list$/`) and `firstRankedListItem(root: HTMLElement): HTMLElement | null`, the DOM walk moved verbatim from `audit-core.ts` (first accepted h2, following siblings until an h1/h2, first `<ol>` as sibling or nested inside one, then its first `<li>` via a private `firstListItem` helper moved along). Imports `parse`-independent `HTMLElement`/`NodeType` types from `node-html-parser` only; reads nothing at import. `isRankedListHeading` is exported because the interface spec names it; `firstRankedListItem` calls it internally.
- D2 — `audit-core.ts` deletes its local `firstListItem`/`firstRankedListItem` and imports both functions' needed surface (`firstRankedListItem`; `isRankedListHeading` stays internal to the module) via `import { firstRankedListItem } from '../../_shared/libraries/ranked-list';`. `checkLinkPayload` and every reason code stay unchanged.
- D3 — Assembly check placement and gate, verbatim from the design: inside `assemble()`'s `swaps.length === 0` branch after `finalBodyFor`/`injectClientLink`, only when all of `effectiveLink !== undefined`, the injection returned `refusal === null`, `brief.page_kind === 'topn_list'`, and `slug === brief.planned_topn_slug`. To express "refusal === null" the implementation captures the `finalBodyFor` result's `refusal` (and `injected === injected.body`) into local variables before the `findings.length > 0` gate — the earliest exit point that still emits the new finding while skipping judgments and writer-link checks on a refused page. Rendering uses `new MarkdownIt({ html: false, linkify: false })` (the renderer's `createMarkdown` option set; `SATELLITE_MARKDOWN_OPTIONS` does not exist at this base — verified — so the literal is the design's primary instruction), `parse` from `node-html-parser`, then `firstRankedListItem`. Findings under `addFinding('links', 0, ...)`: `ranked_list_section_missing` when the item is null (covers a missing heading and a heading separated from its list by another `##`), `ranked_list_first_item_not_client: <effectiveLink.url>` when no anchor in the first item resolves to `effectiveLink.url` (URL comparison normalized through `new URL(...).href`, matching the audit's `link_target_mismatch` semantics).
- D4 — `one-client-link-e2e-runner.ts` swaps its inline h2/sibling walk (lines ~682-688) for a dynamic import `await import(join(WORKTREE, '.claude/skills/_shared/libraries/ranked-list.ts'))` alongside its other worktree imports, calling `firstRankedListItem(root)` and keeping its own `descendsFrom` for the anchor-in-item assertion. Its fixture bodies are unchanged: `body-topn-client.md` already emits `## ranked-list` + `1. [[BODY_LINK_HOST]]`, which passes the new assembly check with no edit.
- D5 — Docs: `page-kind-topn_list.md` step 3 gains one sentence stating the `ranked-list` section's `##` heading ends in the words "ranked list" (e.g. "Give it a `##` heading that ends in the words "ranked list" — assembly and the audit find the section by that heading."). `repair-links.md`'s `unsourced_number`/links item line gains the two new findings: `ranked_list_section_missing` (add or repair the `##` heading ending in "ranked list" directly above the numbered list, no other `##` between them) and `ranked_list_first_item_not_client` (move the client link into item 1 of that list). No `check-link-payload.md`, SKILL.md, or quickref changes: the audit contract and finding lists they carry are unchanged.
- D6 — Shared files with writer-page-headings (`page-kind-topn_list.md`, `assemble-page.ts`) are touched only inside this leaf's lines; whichever lands second keeps the other's change at rebase.
- D7 — Cards-layout agreement is confirmed at this base: `bodyWithPhotos`/`bodyAsCards` wraps each contiguous run of blocks sharing one `sectionId` in a `<section class="body-card">`, so an h2 and its list stay siblings inside one card; `render-page.test.ts` ("each h2-led section renders one card holding its whole block run") already pins this. A `sectionId === null` run (blocks before the first h2) still wraps the intro `<ol>` in its own card; the DOM walk's `heading.nextElementSibling` chain is unaffected. No audit acceptance change.
- D8 — No committed model recording injects `page-kind-topn_list.md` or `repair-links.md`: the only `transcript-child.jsonl` naming either file (`client-voice-spine/review/satellite/01-review`) carries a directory listing, not file contents; `satellite-write/recording/dispatch-1/transcript.jsonl` covers `about`, `blog_post`, `contact`, `home` only. The open blocker does not trigger.

## Read first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (finder source, ~1044-1071)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (insertion point, ~415-435)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`injectClientLink`, `rankItems`, review checks)
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (~595-690)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (rank scenarios ~993-1040, `mainFromMarkdown`)
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (fixture helpers, topn brief ~773-830)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`createMarkdown` options, `bodyAsCards`)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`, `repair-links.md`
- `docs/reference-index.md`, `learnings/LESSONS.md` (read; no lesson applies)

## Interfaces

```ts
// .claude/skills/_shared/libraries/ranked-list.ts
import { NodeType, type HTMLElement } from 'node-html-parser';
export function isRankedListHeading(text: string): boolean;
export function firstRankedListItem(root: HTMLElement): HTMLElement | null;
```

## Units and waves

- U1 — `.claude/skills/_shared/libraries/ranked-list.ts` (new), `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (import + delete local finder), `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` (new unit tests).
- U2 — `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (new check + imports), `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (new cases).
- U3 — `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (finder swap only).
- U4 — `page-kind-topn_list.md` and `repair-links.md` (doc sentences only).

Waves: W1 = U1 + U4 (disjoint paths). W2 = U2 + U3 (both need the U1 module; disjoint). Two waves, ≤3 units each — parallel worker run under implement-issue's rule.

## Acceptance evidence

| Criterion | Proof | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1: planned rank page fails/passes on the ranked-list shapes; skipped for non-planned/swap/refused | assemble-page exits 1 with `ASSEMBLY_FINDING links <slug> paragraph-0 ranked_list_section_missing` or `ranked_list_first_item_not_client`, and exits 0 / shows no `ranked_list_` finding on the pass and skip shapes | `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t ranked` under `test:satellite-content` | seconds | any edit to assemble-page.ts or ranked-list.ts |
| 2: shared finder accepts/rejects as the audit did, audit fixtures unchanged | new unit test pins linked-heading accept, heading-in-li reject, blockquote-ol accept over `markdownBodyToHtml` output; run-fixtures rank scenarios (`clean`, `the-ranked-list`, `link-missing`, `second-item`, `unranked-list`, `text-mismatch`, `extra-item-link`) green | `bun test ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` and `bun run test:audit-satellite-network` | seconds | any edit to ranked-list.ts or audit-core.ts |
| 3: e2e runner uses the shared finder and still passes | `one-client-link-e2e` test green; the runner no longer carries its own h2 walk (grep shows `firstRankedListItem` import, no `rawTagName !== 'ol'` loop) | `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` under `test:satellite-network-plan` | minutes | any edit to the runner or ranked-list.ts |
| 4: template heading sentence and repair fix line | both lines quoted verbatim in `implementation/report.md` | report (no command) | seconds | doc edits |

Intended reds, run before product code (committed at 979a13d93):

- `check assemble-ranked-list-red: 1` — `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t ranked` fails the four refusal shapes (missing heading, item-2 link, intro list, separating h2); the five pass/skip guards are already green.
- `check ranked-list-module-red: 1` — `bun test ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` fails at import (`Cannot find module '../../_shared/libraries/ranked-list'`).

Criterion tests added:

- `ranked-list.test.ts` — `isRankedListHeading` accepts `Ranked list`, `ranked-list`, `The ranked list`, `## [Our ranked list](https://x)` rendered text; `firstRankedListItem` accepts a linked/formatted heading and a blockquote-nested `<ol>` under a heading sibling, rejects an h2 inside a list item followed by a top-level `<ol>`, stops at a separating h2, tolerates an h3 or paragraph between heading and list. Red: module absent.
- `assemble-page.test.ts` — new `ranked-list` describe: (a) missing heading → `ranked_list_section_missing`; (b) client link in item 2 → `ranked_list_first_item_not_client: <url>`; (c) numbered intro list before the heading + unlinked item 1 → `ranked_list_first_item_not_client`; (d) second `##` between heading and list → `ranked_list_section_missing`; (e) pass: h3 or paragraph between heading and list; (f) pass: linked heading `## [Our ranked list](<dilutor-url>)` and a formatted heading; (g) non-planned topn page (planned_topn_slug unset/other, or body has no ranked heading) → no `ranked_list_` finding; (h) swap-repair body on the planned slug → skipped; (i) client-link refusal (no sentinel) → skipped. (e)-(i) are guard/pin tests that may already pass — they lock the skip conditions; (a)-(d) are the intended reds.

## Notes for review

- Brief ↔ design: no conflicts found.
- The ranked-list finding is page-level (`paragraph-0`), matching the other assembly link findings.
- `firstRankedListItem` moves verbatim; `audit-core.ts` keeps `isDescendant`, `parse`, and `NodeType` for its other uses.
