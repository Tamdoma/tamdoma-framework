# Plan: chrome-peer-dedupe (synthesis, debate off)

Direct synthesis from brief + locked design + live surfaces. No positions or rebuttals exist (`debate: no`).

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` — imported comparison, unchanged
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `chromeStrings`, `normalizeChromeString`, `parseChromeJson`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `checkChrome`, `ITEM_KIND`, `repairBrief`, `repeatFindings` peer rule
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — single source of the chrome rule
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` — chrome repair unit
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture helpers (`writeChrome`, `runVerify`) reused by new cases
- `learnings/LESSONS.md` — 2026-09-27 grep-absence self-match; `bun test` needs `./` prefix (2026-09-13); leaf artifacts go to the authoritative checkout (2026-09-13)

## Decisions

- D1: Detection lives in a new pure module `.claude/skills/write-satellite-content/scripts/dedupe-chrome.ts`. It enumerates every colliding field by driving the imported `compareChromeStrings` iteratively (record first hit, drop that left field, repeat). It defines no local normalize or match logic.
- D2: The 4-word filter lives in the dedupe layer, not in the checker: words are counted on `normalizeChromeString` output split on single spaces, repeatable when >= 4. `chrome-repeat.ts` is untouched per the design exclusion. This composes with either checker version: at base the filter exempts short labels the strict checker would flag; after live-replay's #14 narrowing (branch `live-replay`, commit `02d855af4`) merges, the filter no-ops because the import signature is unchanged.
- D3: Enforcement reuses the verify-to-repair lane. `verify-network.ts` gains a cross-site chrome pass over affected sites plus read-only ledger peers, mirroring the `repeatFindings` peer rule (peers contribute strings, never receive items). Each collision on an affected site becomes a `chrome_copy_repeat` item mapped to kind `chrome` in `ITEM_KIND`. Sites with missing or unparseable chrome are skipped in the cross-site pass; the per-site finding already covers them.
- D4: The chrome repair brief gains `colliding_fields` (field paths on that site) and `peer_strings` (`{site_id, field, value}` raw values to avoid). `repair-chrome.md` resolves repeat items by rewriting only the listed fields, leaving every other field byte-identical, with new strings normalize-distinct from all `peer_strings`.
- D5: `chrome-copy-instruction.md` states the peer-uniqueness rule for strings of 4 or more words. Prep and repair-chrome point there without restating it; repair-chrome carries only the field-scoped rewrite procedure, which is repair-specific rather than the rule itself. `prep.md` is unchanged (it already defers to the instruction).
- D6: Tests simulate the repair worker deterministically (operator constraint: no phase may call the paid Anthropic API). The 4-site test runs real verify, rewrites only the brief-named colliding fields with distinct strings in place of the worker, then asserts the real `checkChromeRepeat` passes and untouched fields are byte-identical. A separate assertion greps the instruction and repair docs for the rule and the only-listed-fields procedure.

## Needed interfaces

- `compareChromeStrings(left, right)` from `test-audit-satellite-network/scripts/chrome-repeat.ts` — imported, unchanged.
- `chromeStrings`, `normalizeChromeString`, `parseChromeJson`, `ChromeJson` from `_shared/libraries/chrome-copy.ts` — already imported by verify.
- `checkChromeRepeat(payloadPaths, payloads)` from `chrome-repeat.ts` — imported by the test for the final zero-hits assertion, unchanged. Payload paths are `<siteRoot>/08-audit/per-site-comparison-payload.json` per `inferSiteRootFromPayloadPath`.
- New `findChromeCollisions(sites: {siteId: string, chrome: ChromeJson}[]): {siteId, field, value, peerSiteId, peerField}[]` — affected-site fields only, 4+ words, cross-field matches included.
- `ITEM_KIND['chrome_copy_repeat'] = 'chrome'`; chrome repair brief += `colliding_fields: string[]`, `peer_strings: {site_id, field, value}[]`.

## Ordered checklist

- A1 `scripts/dedupe-chrome.ts` (new): pure collision enumeration through the imported comparison plus the 4-word predicate. Covers C1, C3.
- A2 `scripts/verify-network.ts`: cross-site chrome pass, `ITEM_KIND` entry, chrome brief fields. Covers C2.
- A3 `subroutines/targeted/repair-chrome.md` (agent doc): one item-resolution entry — rewrite only `colliding_fields`, byte-identical elsewhere, normalize-distinct from `peer_strings`. Covers C2.
- A4 `subroutines/shared/chrome-copy-instruction.md` (agent doc): one bullet stating the peer-uniqueness rule for strings of 4 or more words with the short-label exemption. Covers C4.
- A5 `test/verify-network.test.ts`: new cases reusing in-file helpers — 4 sites with identical 4+ word `not_found.body` yield repeat findings naming only that field; simulated worker rewrite of named fields only, then real `checkChromeRepeat` passes and all other fields byte-identical; identical `Menu` labels yield zero findings. Covers C2, C3.
- A6 `test/dedupe-chrome.test.ts` (new): pure unit cases — cross-field match, 3-word exempt vs 4-word flagged boundary, multi-hit enumeration, no self-match within one site. Covers C1, C3.
- A7 Existing fixtures: the shared `writeChrome` helper writes identical `Back to the start` (4 words) on every site, so the new gate will flag current multi-site fixtures. Vary that string per site in the helper (minimal edit, e.g. site-suffixed) and re-run the full file; no production-code loosening to accommodate fixtures.
- A8 `bun run hooks:verify` exits 0. Covers C5.

Human docs affected: none. No `docs/`, README, or operator-facing page describes the chrome gate's finding set.

## Verification

- `bun test ./.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test ./.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts`
- `bun test ./.claude/skills/_shared/libraries/chrome-copy.test.ts`
- `grep -n "compareChromeStrings\|normalizeChromeString" .claude/skills/write-satellite-content/scripts/dedupe-chrome.ts` shows imports only, no local definitions.
- `grep -n "4 or more words" .claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` hits the rule bullet.
- `bun run hooks:verify` exits 0.
- No `test:*` wiring or `skills:typecheck` list change: precedent is that `verify-network.test.ts` and write-satellite-content scripts run ad-hoc and are absent from both.

## Notes

- Brief/design conflict, design wins: the brief's "same logic as `chrome-repeat.ts`" reads against the design's #14 4-word scope plus the no-change exclusion on the checker. Resolved by D1/D2: imported comparison plus a dedupe-layer word filter. Recorded here for review.
- Open limitation: prep workers write `chrome.json` in parallel without seeing peers, so the instruction rule is advisory at write time; enforcement is post-hoc through verify-to-repair. Each collision costs a repair round rather than a full build and review cycle.
- Dependencies: none. Credentials: none (brief names none, design names no variables, so no env presence check applies).

## Implementation notes (2026-09-29, check.fix r1)

- Repair refines D1 with no decision change: enumeration drops the matched left field only (the `right.splice` line is removed), so every same-value field on a site is reported in one pass. Adds one unit case for two same-value fields on one site. Resolves review-B F1 and review-A N1 (same deviation).
- Repair also fixes the `repair-chrome.md` items sentence to say details name the site and field, with shape findings additionally naming the route. Resolves review-A N2.
