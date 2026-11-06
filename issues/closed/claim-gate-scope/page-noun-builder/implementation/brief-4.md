# U4 verify-network

## 1. Goal

`verify-network.ts` checks pages and rewrites repair briefs with the same shared allowlist inputs: the page's dilutors, the network's recorded citation publishers, and the site/network region names. Plan decisions D6, D8.

## 2. Numbered acceptance criteria

1. `SiteCtx` gains `dilutorsBySlug: Map<string, { url: string; title: string }[]>`, `citations: FrozenCitation[]`, `regions: string[]`, all populated in `loadSite`.
2. `loadSite` reads `<contentDir>/dilutors.json` via `loadDilutors` only when it exists (absent → empty Map; `loadDilutors` halts on a missing file, so the `existsSync` guard is required — a site with no dilutors file still verifies, matching the carriers loop's own `existsSync` guard ~2427). It reads `<artifactRoot>/00-network/citations.json` via `readPlanCitations` only when it exists (absent → `[]`). `regions` = `siteRegionNames(config, siteId)`.
3. `checkPage`'s `pageAllowlist` passes `named: { dilutors: site.dilutorsBySlug.get(slug) ?? [], citations: site.citations, regions: site.regions }` as the 5th arg to `buildPageProperNounAllowlist`.
4. The per-paragraph scan stays `unknownProperNoun(para, pageAllowlist)` — now the contract export (import from `./content-weaver-contract` instead of `./assemble-page`; `EMPTY_GEOGRAPHY` and `paragraphs` keep importing from `./assemble-page`). Default `skipHeadings:true` means heading lines stop being judged.
5. `repairBrief`: after `base` selection (before the hub-children / topic_bindings enrichment), unconditionally `base.proper_noun_allowlist = buildPageProperNounAllowlist(site.allowlist, title, site.pagesBySlug.get(bucket.slug) ?? {}, factsPublishers, { dilutors: site.dilutorsBySlug.get(bucket.slug) ?? [], citations: site.citations, regions: site.regions })` — for copied-prep briefs AND synthesized dilutor_choice/page briefs alike (design 8a). The two existing `buildPageProperNounAllowlist` calls inside the base builder (dilutor-choice ~2246 and synthesized-page ~2269) pass the same named arg so base and overwrite agree; `title` = the title the base builder used (`prep?.title` for copied briefs — use `typeof base.title === 'string' ? base.title : bucket.slug`).
6. `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` green, including the four new `page-noun-builder` tests (~4409-4540): dilutor publisher admitted only on its own page, service-area/region names pass with `Grand Junction Ledger` still flagged, heading line not judged, repair brief rewrites the stale allowlist (asserted on the written repair spec file containing `Cleveland Clinic`, `KFF Health News`, `Albuquerque`).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `SiteCtx` (~250), `loadSite` (~370-434), `checkPage` allowlist (~546-552) and paragraph scan (~645-650), `repairBrief` (2194-2360, builder calls ~2246/2269), imports (~57 `loadDilutors`/`loadLinkPlan`/`parseDilutors`, ~110 `unknownProperNoun`).
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` — `loadDilutors` shape (`DilutorsFile.pages[].dilutors[]` has `url`,`title`).
- `.claude/skills/_shared/scripts/site-draws.ts` `readPlanCitations`; `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` `siteRegionNames` (U1).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` new tests ~4405-4540; helpers `writeDilutors`, `writeConfig` (config template carries `service_area: ['Tucson','Albuquerque']`, `region:'AZ'`), `repairSpecAbs`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

File: `.claude/skills/write-satellite-content/scripts/verify-network.ts` only.

- Imports: `readPlanCitations` from `../../_shared/scripts/site-draws`; `siteRegionNames` from `../../../workspaces/seo/satellite-network/lib/pool-paths`; move `unknownProperNoun` to `./content-weaver-contract` (keep `EMPTY_GEOGRAPHY`, `paragraphs` from `./assemble-page`); `type FrozenCitation` from link-allocator (or inline the shape).
- `loadSite`: after `pagesBySlug` builds, add dilutors/citations/regions per criteria 2; add the three fields to the returned ctx and the `SiteCtx` interface.
- `checkPage` ~550: extend the `buildPageProperNounAllowlist` call with the named arg (criterion 3).
- `repairBrief`: extend both in-base calls' named arg (same inputs for the slug) and add the unconditional overwrite after the `base` IIFE (criterion 5). For the facts `extra` keep the existing per-branch behavior (`(facts ?? []).map(f => f.publisher)` for synthesized page; `[]` for dilutor choice; for a copied prep brief use `(base.topic_facts ?? []).map((f: {publisher:string}) => f.publisher)` — no, simpler: topic publishers for a copied brief are already baked into its allowlist, so `extra: []` for the overwrite is wrong only if the baked list lacks them; they are baked, so use `(Array.isArray(base.topic_facts) ? base.topic_facts.map((f) => (f as {publisher:string}).publisher) : [])`).

Chunks that must land first: U1. Owned path: `verify-network.ts`. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests; red/wrong returns a mismatch. Reason: planned tests are A's. Exception: none.
- Do not make `dilutors.json` or `citations.json` mandatory in verify; both get `existsSync` guards. Reason: design absent-contributes-nothing; the carriers loop already guards dilutors the same way. Exception: none.
- Do not add `skipHeadings` to verify's scan call — default true is the shared policy. Exception: none.
- Do not touch the display repair branch (`bucket.unit_type === 'display'` returns `ctx.allowlist` from `loadDisplayCheckCtx` — U5 owns that function). Exception: none.
- Restating: mismatch over test edits; absent records guarded; shared scan default; display branch untouched — exceptions only via revised brief.

## 6. Ordered steps

1. Imports + `SiteCtx` fields + `loadSite` loading (criteria 1-2).
2. `checkPage` named arg (criterion 3) and `unknownProperNoun` import retarget (criterion 4).
3. `repairBrief`: named args in both base calls + unconditional overwrite (criterion 5).
4. Run the targeted test file (criterion 6).

Advisory: 1 file, under 20 turns.

## 7. Commands

- `akrogon run-check --name u4-verify -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

## 8. Done-when, evidence and report

All section-2 criteria met and the command green (cite `check <label>: <exit> <path>`). Commit `verify-network.ts` on the detached HEAD, e.g. `feat(page-noun-builder): verify checks and repairs with record inputs`; no test file → no Test-Change trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
