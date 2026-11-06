# U1 contract-and-records

## 1. Goal

The shared page proper-noun builder and shared noun scan land in `content-weaver-contract.ts`, and the record types gain the additive fields every caller needs. Plan decisions D1, D3, D4, D5.

## 2. Numbered acceptance criteria

1. `content-weaver-contract.ts` exports `unknownProperNoun(text: string, allowlist: string[], opts?: { skipHeadings?: boolean }): string | null`. Default `skipHeadings: true`. It runs the same erase-allowlist-then-first-capitalized-run logic the old `assemble-page.ts` copy used: `stripMarkdownLinks` (the contract's own helper), allowlist entries erased longest-first with `(?<![A-Za-z0-9])escape(entry)(?![A-Za-z0-9])`, then first `PROPER_NOUN_RUN` match returned trimmed, or null. When `skipHeadings` is true, lines that `findBodyHeadings` reports (1-based `line`) are excluded from the scanned text before erasure. `findBodyHeadings` runs on the link-stripped text because stripping is in-place and preserves line numbers.
2. `assertKnownProperNouns(content, allowlist)` delegates to `unknownProperNoun` with default opts on `parseMarkdownDocument(content).body`, throwing `UNKNOWN_PROPER_NOUN: <run>` on a non-null result (same message shape as today). A document whose only proper noun sits in a heading line no longer throws.
3. `buildPageProperNounAllowlist` keeps its current 4-arg shape and gains one optional 5th arg `named?: { dilutors?: { url: string; title: string }[]; citations?: { url: string; title: string; publisher?: string }[]; regions?: string[] }`. Result = union of `siteAllowlist`, `extractPageSubjectEntities(title, page)`, `extra`, `runEntries(dilutor.title)` for each page dilutor, `citation.publisher` verbatim for citations whose `url` equals a page dilutor's `url` (only those URLs; a citation whose URL is not a page dilutor contributes nothing), and `regions`. Dedup via Set, sorted descending by length, same as today. No name is ever derived from a URL host.
4. `FrozenCitation` in `link-allocator.ts` gains `publisher?: string`; `readPlanCitations` in `site-draws.ts` carries `publisher` through additively (a record without it behaves exactly as before).
5. `SatelliteNetworkConfig.geography` in `satellite-ledger.ts` gains `service_area?: string[]`; `EffectiveSiteConfigShape.geography` in `pool-paths.ts` gains `service_area?: string[]`.
6. New export `siteRegionNames(config: EffectiveSiteConfigShape, siteId: string): string[]` in `pool-paths.ts`: `[siteRegion(site, config.geography.region), ...config.geography.service_area ?? []]` when the site exists; when no `sites` entry matches `siteId`, the result is only the service-area entries (never throws).
7. `bun test --isolate` on the two test files below passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `escapeRegExp` (~1130), `PROPER_NOUN_RUN`/`runEntries` (~1140), `buildPageProperNounAllowlist` (~1224), `assertKnownProperNouns` (~1228), `stripMarkdownLinks` (639); imports `nonHeadingText` from `../../../shared/satellite-markdown/body-h1` (add `findBodyHeadings` to that import).
- `.claude/shared/satellite-markdown/body-h1.ts` — `findBodyHeadings` returns `{line, text, tag}` 1-based.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` lines 230-238 — the old `unknownProperNoun` implementation to copy.
- `.claude/skills/_shared/scripts/site-draws.ts` `readPlanCitations` (497-528).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` `FrozenCitation` (23).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` `geography` (~122).
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` `siteRegion` (83), `EffectiveSiteConfigShape` (98).
- `../ponytail.md` (skill folder of `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Files:

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: add `findBodyHeadings` import; add exported `unknownProperNoun` after `buildPageProperNounAllowlist` region (keep inside `runEntries`…`assertKnownProperNouns`); extend `buildPageProperNounAllowlist` signature; rewrite `assertKnownProperNouns` to delegate.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`: `FrozenCitation` gains `publisher?: string`.
- `.claude/skills/_shared/scripts/site-draws.ts`: `readPlanCitations` return object gains `...(typeof record.publisher === 'string' && record.publisher.length > 0 ? { publisher: record.publisher } : {})` — additive optional, mirrors `topic-facts.ts` `readCitationPublishers`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: `geography` gains `service_area?: string[]`.
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`: `EffectiveSiteConfigShape.geography` gains `service_area?: string[]`; add `siteRegionNames`.

Interfaces (exact, tests bind them):

```ts
export function unknownProperNoun(text: string, allowlist: string[], opts?: { skipHeadings?: boolean }): string | null;
export function buildPageProperNounAllowlist(
  siteAllowlist: string[], title: string,
  page: { city?: string; geo_scope?: string }, extra?: string[],
  named?: { dilutors?: { url: string; title: string }[]; citations?: { url: string; title: string; publisher?: string }[]; regions?: string[] }
): string[];
export function siteRegionNames(config: EffectiveSiteConfigShape, siteId: string): string[];
```

Tests already on disk (do NOT touch): `test/content-weaver-contract.test.ts` describes `page-noun-builder shared noun scan` (~1128) and `page-noun-builder allowlist inputs` (~1156); `.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts` `siteRegionNames` cases (~33). Chunks that must land first: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test file; a red or wrong test returns a mismatch to A. Reason: planned tests are A's. Exception: none.
- Do not change `stripMarkdownLinks`, `runEntries`, `sourcedProperNouns`, `buildReviewProperNounAllowlist`, `extractPageSubjectEntities` semantics — sibling leaf inline-claim-credit shares this file; only additive optional params. Exception: revised brief from A.
- Do not derive names from URLs (no host splitting). Reason: locked design decision 6a. Exception: none.
- Do not make `siteRegionNames` throw on absent site (test pins `['Tucson','Gulf Breeze']` for a missing id). Do not include the network region in that absent-site case. Reason: pinned expectations. Exception: none.
- Do not touch `SiteGeography` or `effectiveSiteGeography` shape. Reason: D5 keeps the three-field geography; service_area enters through config types only. Exception: none.
- Restating: mismatch over scope change for tests and shared signatures; no URL-derived names; no throws on absent records; geography helpers keep their shape — all exceptions only via a revised brief.

## 6. Ordered steps

1. `pool-paths.ts`: extend `EffectiveSiteConfigShape.geography`, add `siteRegionNames` (criteria 6, 5).
2. `satellite-ledger.ts`: `service_area?: string[]` (criterion 5).
3. `link-allocator.ts` + `site-draws.ts`: `publisher?: string` and carry-through (criterion 4).
4. `content-weaver-contract.ts`: import `findBodyHeadings`, add `unknownProperNoun`, extend `buildPageProperNounAllowlist`, delegate `assertKnownProperNouns` (criteria 1-3).
5. Run the two targeted test files below; all new `page-noun-builder` cases green.
6. `bun run hooks:typecheck` or `bunx tsc --noEmit` is NOT required; run only if unsure types compile — check with `bun test` output instead.

Advisory: ~5 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u1-contract -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `akrogon run-check --name u1-poolpaths -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts`

## 8. Done-when, evidence and report

All section-2 criteria met and both commands green (cite `check <label>: <exit> <path>`). Commit product files only on this worktree's detached HEAD, message `feat(page-noun-builder): shared noun scan and record inputs` or similar; no test files in the commit, so no Test-Change trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
