# Plan: page-noun-builder

Slot A synthesis from `brief.md` and `design.md` (both re-read this pass). Goal: one
page allowlist builder (adds the page's dilutor publisher names and site/network
region names) plus one shared noun scan (no heading lines), consumed by
prepare-briefs, assemble-page, verify-network (check + repair briefs) and the home
display check. `unknownProperNoun` is deleted from assemble-page.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `runEntries`, `buildPageProperNounAllowlist`, `assertKnownProperNouns` live at lines ~1144-1237; `stripMarkdownLinks` (639) and `escapeRegExp` (1139) already exist.
- `.claude/shared/satellite-markdown/body-h1.ts` — `findBodyHeadings(markdown)` returns `{line,text,tag}` with 1-based lines; the heading-skip mechanism.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `unknownProperNoun` (230-238), downcased-heading hack (385-390), allowlist union (321-329), `04-content` ancestor walk (333-339).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `siteInputs` (217-255), `siteGeos` map built in `main` (724-734), `briefJson` allowlist call (967).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `loadSite`/`SiteCtx` (250-434), `checkPage` allowlist (546-552) and per-paragraph scan (645-650), `repairBrief` (2194-2357, allowlist calls 2213/2246/2269).
- `.claude/skills/write-satellite-content/scripts/home-display.ts` — `loadDisplayCheckCtx` (46-70), `homeDisplayFieldErrors` (78-95), `DISPLAY_COPY_RULE` (32-36).
- `.claude/skills/_shared/scripts/site-draws.ts` — `readPlanCitations` (497-528) currently drops `publisher`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `FrozenCitation` (23-26).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `citationsPoolFile` (596-606) writes `publisher` to `00-network/citations.json`.
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `readCitationPublishers` (270-290) precedent for reading the raw `publisher` field.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `SatelliteNetworkConfig.geography` (122-125) lacks `service_area`; `networkConfigPath` is in `lib/network-paths.ts` (16-18).
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` — `siteRegion` (83), `effectiveSiteGeography` (113), `EffectiveSiteConfigShape` (98).
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `geography.service_area` required in the schema (132-161); type only lags.
- Fixture/tests: `test/prepare-briefs.test.ts` (imports `unknownProperNoun`, `makeRepo`/`writeConfig`/`writeSite`/`writePools`), `test/verify-network.test.ts` (`writeDilutors`, `writeConfig` template carries `service_area: ["Tucson","Albuquerque"]`), `test/assemble-page.test.ts` (`makeSite`, no spec root), `test/home-display.test.ts` (verbatim `DISPLAY_COPY_RULE` doc check), `test/prepare-briefs-live-plan.test.ts` (D6c recomputation), `.claude/workspaces/seo/satellite-network/test/pool-paths.test.ts`.
- Docs naming allowlist inputs: `SKILL.md:120`, `kit/quickref.md:35`, `subroutines/targeted/display-copy.md:39` + `repair-display.md` (verbatim `DISPLAY_COPY_RULE`).

## Decisions

- D1. `unknownProperNoun` moves to `content-weaver-contract.ts` inside the proper-noun function region (`runEntries` through `assertKnownProperNouns`), signature `unknownProperNoun(text: string, allowlist: string[], opts?: { skipHeadings?: boolean }): string | null`, `skipHeadings` default `true`. Body: `stripMarkdownLinks` (the contract's own copy), subtract lines `findBodyHeadings` reports when `skipHeadings`, erase allowlist entries longest-first, return the first remaining `PROPER_NOUN_RUN` match. `findBodyHeadings` runs on the link-stripped text (links inside headings are removed first; line numbers are identical since replacement is in-place). `assertKnownProperNouns` wraps it with default opts; `skipHeadings` optional keeps the signature additive per the shared-file rule.
- D2. Display fields are judged as prose: `home-display.ts` calls `unknownProperNoun(field.text, allowlist, { skipHeadings: false })`. Behavior in a display field starting `#`-text differs from a markdown body; the scan must treat every display line as prose (criterion 4) while assembly/verify bodies keep heading skip. This resolves the "assembly/verification/display use one noun scan, display judged as prose" tension the design leaves implicit.
- D3. Builder keeps positional `extra` (topic publishers) and gains one additive optional 5th arg `named?: { dilutors?: { url: string; title: string }[]; citations?: { url: string; title: string; publisher?: string }[]; regions?: string[] }`. It unions: `siteAllowlist` + `extractPageSubjectEntities(title, page)` + `extra` + `runEntries(dilutor.title)` for each page dilutor + `citation.publisher` verbatim for citations whose `url` equals a page dilutor's `url` + `regions`. No name is derived from any URL. The URL→publisher join lives inside the builder so all four callers get identical semantics (criterion 3).
- D4. `FrozenCitation` gains `publisher?: string` (link-allocator.ts) and `readPlanCitations` carries it through (site-draws.ts), mirroring `topic-facts.ts` `readCitationPublishers`. `dilutors.json` is untouched; `allocateDilutors` ignores the field (additive, optional).
- D5. Region names come from a new `pool-paths.ts` helper `siteRegionNames(config: EffectiveSiteConfigShape & { geography: { service_area?: string[] } }, siteId: string): string[]` = `[siteRegion(site ?? {}, config.geography.region), ...config.geography.service_area ?? []]`; an absent site entry contributes only the service-area entries (never throws). `SatelliteNetworkConfig.geography` gains `service_area?: string[]` and `EffectiveSiteConfigShape.geography` gains it in the shape type. `SiteGeography`/`effectiveSiteGeography` keep their three-field shape (consumers need region + service_area, not a re-keyed geography).
- D6. Record locations per caller: prep reads `00-network/citations.json` and `config` from `main`'s already-loaded values; assemble reads `00-network/citations.json` and `satellite-network-config.json` relative to the brief's site ancestor (`<site>/04-content` found by the existing walk; `networkId` = `basename(dirname(siteRoot))`, config via `networkConfigPath`, both guarded by `existsSync` — absent contributes nothing per design); verify `loadSite` loads `04-content/dilutors.json` via `loadDilutors` when present (absent = empty map) and citations via `readPlanCitations` when present; display `loadDisplayCheckCtx` reads `04-content/dilutors.json` and `00-network/citations.json` from `siteRoot`, same absent-is-nothing rule.
- D7. Assemble computes `properNounAllowlist` as `brief.proper_noun_allowlist` ∪ review nouns ∪ topic publishers ∪ `buildPageProperNounAllowlist(brief.proper_noun_allowlist, brief.title, {}, topicPublishers, {dilutors: brief.dilutors, citations, regions})` — the union keeps any name a stale prep brief baked (signpost: written briefs pass on rerun). The downcase-heading hack and `escapeRegExp`/`stripLinks` helpers are deleted with `unknownProperNoun`.
- D8. `verify-network` `checkPage` passes `{dilutors: site.dilutorsBySlug.get(slug) ?? [], citations: site.citations, regions: site.regions}`; `repairBrief` sets `base.proper_noun_allowlist = buildPageProperNounAllowlist(...)` unconditionally for page and dilutor-choice briefs after base selection (copied-prep and synthesized alike, design 8a). Prep's `siteInputs` gains `config` in the signature to compute `regions` once per site.
- D9. `DISPLAY_COPY_RULE` text is extended to name dilutor-title/citation-publisher and region/service-area inputs; `display-copy.md` and `repair-display.md` keep verbatim equality (test-pinned). `SKILL.md:120` and `quickref.md:35` enumerations gain the new inputs.
- D10. Docs: five files touched — `SKILL.md`, `kit/quickref.md`, `subroutines/targeted/display-copy.md`, `subroutines/targeted/repair-display.md`, and none else; `repair-paragraphs.md`/`repair-links.md`/`repair-review.md` and the six `page-kind-*.md` files defer to the field name and stay accurate ("names in the brief's `proper_noun_allowlist`" remains true).

Design-vs-repo discrepancies (notes for review, design wins): (a) only `prepare-briefs.test.ts` imports `unknownProperNoun` — no assembly test does, so "test imports moved" touches one file; (b) the fixture `citations.json` carries no `publisher`, so the publisher lane is exercised only by new fixture inputs; (c) the schema already requires `geography.service_area`, so the type addition mirrors reality.

## Interfaces

```ts
// content-weaver-contract.ts
export function unknownProperNoun(
  text: string,
  allowlist: string[],
  opts?: { skipHeadings?: boolean }
): string | null;

export function buildPageProperNounAllowlist(
  siteAllowlist: string[],
  title: string,
  page: { city?: string; geo_scope?: string },
  extra?: string[],
  named?: {
    dilutors?: { url: string; title: string }[];
    citations?: { url: string; title: string; publisher?: string }[];
    regions?: string[];
  }
): string[];

// link-allocator.ts
export interface FrozenCitation { url: string; title: string; publisher?: string }

// satellite-ledger.ts
geography: { region: string; country: string; service_area?: string[] };

// pool-paths.ts
export function siteRegionNames(
  config: EffectiveSiteConfigShape & { geography: { service_area?: string[] } },
  siteId: string
): string[];

// prepare-briefs.ts
function siteInputs(artifactRoot, siteId, targetCity, dossier, suppliedFacts, config: SatelliteNetworkConfig): SiteInputs
// SiteInputs gains: citations: FrozenCitation[]; regions: string[];
// verify-network.ts SiteCtx gains: dilutorsBySlug, citations, regions.
```

## Waves

### Wave 1 (1 unit)

- U1 `contract-and-records` — owns `scripts/content-weaver-contract.ts` (proper-noun region only: `runEntries`…`assertKnownProperNouns`, `buildPageProperNounAllowlist`), `scripts/link-allocator.ts` (`FrozenCitation`), `_shared/scripts/site-draws.ts` (`readPlanCitations`), `workspaces/.../scripts/satellite-ledger.ts` (`geography`), `workspaces/.../lib/pool-paths.ts` (`EffectiveSiteConfigShape`, `siteRegionNames`), tests `test/content-weaver-contract.test.ts`, `workspaces/.../test/pool-paths.test.ts`. Depends on: none. Shared test resource: none.

### Wave 2 (3 units — all land after U1)

- U2 `prepare-briefs` — owns `scripts/prepare-briefs.ts` (`siteInputs`, `briefJson` call), tests `test/prepare-briefs.test.ts` (import move + new cases), `test/prepare-briefs-live-plan.test.ts` (D6c recomputation inputs). Depends on U1.
- U3 `assemble-page` — owns `scripts/assemble-page.ts` (delete `unknownProperNoun` + helpers + downcase hack, builder union, record loading), test `test/assemble-page.test.ts`. Depends on U1.
- U4 `verify-network` — owns `scripts/verify-network.ts` (`loadSite`/`SiteCtx`, `checkPage`, `repairBrief`), test `test/verify-network.test.ts`. Depends on U1.

### Wave 3 (1 unit — after U1; wave cap pushes it here)

- U5 `home-display-and-docs` — owns `scripts/home-display.ts`, `test/home-display.test.ts`, `SKILL.md`, `kit/quickref.md`, `subroutines/targeted/display-copy.md`, `subroutines/targeted/repair-display.md`. Depends on U1.

U2/U3/U4 have disjoint owned paths, share no fixture resource, and depend only on U1 — they share Wave 2. U5 is a fourth unit; the 3-per-wave cap places it in Wave 3 even though it depends only on U1.

## Criterion proofs

Each proof command exists at `AKROGON_BASE` (`bun test --isolate <file>`); test cases themselves are new in the criterion-test commit. Sizes are per-file `bun test` runs.

### Criterion 1 — dilutor publisher names admitted per page

Proof: `akrogon run-check --name c1 -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
Boundary: real `checkPage`/`assemble` against staged `04-content/dilutors.json`, `00-network/citations.json`, config.
New cases:
- verify: page-01 dilutor title `Cleveland Clinic Treatment Guide` + citations `{url: D, publisher: "KFF Health News"}` for that URL; body naming each passes (no `unknown_proper_noun` repair); body naming `Acme Consortium` still repairs; sibling page-02 sharing no dilutor still fails on `KFF Health News`.
- assemble: same records via brief `dilutors` + `00-network` files; `ASSEMBLY_OK` for the publisher-naming body; `ASSEMBLY_FINDING` for the sibling-isolated name.
Observes: real boundary output `repairs`/`ASSEMBLY_OK`; size minutes; rerun trigger: any edit to builder/scan/dilutor paths.

### Criterion 2 — site region + service_area names admitted

Proof: `akrogon run-check --name c2 -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts`
New cases: config `geography.region: "AZ"`, `service_area: ["Tucson","Albuquerque"]`, site `region: "CO"` where distinguished; body/field naming `Albuquerque` and the effective region passes assembly + verify + display field check; a place absent from region+service_area+all other inputs still fails; `siteRegionNames` unit case in `pool-paths.test.ts` (site `region` wins over network `region`; absent site → service_area only).
Size minutes; rerun trigger: edits to `siteRegionNames`, builder regions input, or the three callers.

### Criterion 3 — one allowlist across prep/assembly/verify/display + rerun

Proof: `akrogon run-check --name c3 -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
New cases:
- prep: `proper_noun_allowlist` contains the dilutor title run, the citation publisher, and service-area entries, scoped per slug (sibling brief lacks the page's dilutor names).
- assemble rerun: a `proper_noun_allowlist` baked without the new inputs still passes a body naming the dilutor publisher + service-area city (assembly recomputes them) — this is the "written brief passes on rerun" leg.
- verify repairBrief overwrite: a copied-prep brief whose stale `proper_noun_allowlist` lacks the new names gets overwritten with builder output (asserted on the written repair brief).
- prep/verify equality: `prepare-briefs-live-plan.test.ts` D6c recomputation updated to the new signature — this test asserts written-brief equality against an independent recomputation.
Size minutes (live-plan test is ~4 min); rerun trigger: allowlist builder, caller wiring, or brief schema edits.

### Criterion 4 — one scan, no heading judgment, display judged as prose

Proof: `akrogon run-check --name c4 -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts`
New cases:
- contract: `unknownProperNoun("## Cleveland Clinic\n\nplain text")` → null; same text with the name in a prose line → `Cleveland Clinic`; `opts.skipHeadings:false` on heading-shaped text → flagged; `assertKnownProperNouns` no longer throws on a heading-only proper noun.
- assembly: body `## Cleveland Clinic` heading + prose paragraph passes (was `unknown_proper_noun` finding before); a prose `Acme Consortium` still fails.
- verify: same through `checkPage` repairs.
- home-display: field text `## Cleveland Clinic` (prose) fails `UNKNOWN_PROPER_NOUN`; a heading-shaped line is judged.
Size seconds-to-minutes; rerun trigger: scan or `body-h1` changes.

`bun test --isolate` ordering note: file-scoped runs share one process unless `--isolate`; the lesson `bun-test-shared-process-ordering` applies, so every proof uses `--isolate`.

## Condition checks (decision → condition → case/red)

- D3 URL-join condition "another page's dilutor alone never admits it": violation variant = builder adds every citation publisher (no URL filter) → sibling-publisher negative case red. Shown by temporary edit, reverted: `check v1-nojoin-red: 1 .../check-v1-nojoin-red-1793870463246-1921129.log` (`a citation publisher whose URL is not a page dilutor contributes nothing` fails).
- D3 "no name guessed from a domain": violation variant = builder adds capitalized URL SLDs → same negative case red. `check v2-domain-red: 1 .../check-v2-domain-red-1793870468784-1922236.log`; reverted.
- D5 "site's effective region": violation variant = network `region` always → `site-co` expected `['CO',...]` got `['AZ',...]`. `check v3-region-red: 1 .../check-v3-region-red-1793870476232-1922819.log`; reverted.
- D2 display-prose condition: violation variant = display call strips `#` lines before the scan → `## Acme Consolidated` field goes unflagged → case red. `check v4-display-red: 1 .../check-v4-display-red-1793870482313-1923006.log`; reverted.
- Naturally red positives (missing feature): `check contract-red2: 1` (5 new cases fail: heading-skip ×2, assertKnownProperNouns heading, builder dilutor/publisher, regions), `check poolpaths-red: 1` (`siteRegionNames` export absent), `check prepare-red: 1` (`unknownProperNoun` export absent), `check assemble-red: 1` (dilutor/publisher/service-area body fails assembly), `check verify-red: 1` (dilutor-publisher, heading-skip, repairBrief-overwrite cases), `check live-plan-red: 1` (`siteRegionNames` export absent). All log paths under `implementation/check-*` in this folder.
- Green guards (no violation demo needed): the home-display heading-shaped-field case is green before and after because display never skipped headings; the sibling-citation-publisher negative is green only under the record-scoped inputs — both violation demos above show it can fail.
- C2 "a place absent still fails": the accepted limitation (pools-only names stay rejected) is asserted by the verify `Grand Junction Ledger` case — red before (unadmitted), green after only because service_area admits `Albuquerque`-prefixed runs, not pools.

## Affected docs

Agent docs: `SKILL.md` (allowlist enumeration), `kit/quickref.md` (rule line), `subroutines/targeted/display-copy.md`, `subroutines/targeted/repair-display.md` (verbatim `DISPLAY_COPY_RULE`). Human docs: none (no `docs/` page enumerates these inputs).

## Open limitation

A place recorded only in geo pools (`neighborhoods`, `qa-geo-scopes`) stays rejected — design's accepted cost; the plan adds a negative case pinning that behavior rather than widening inputs.

## Criterion-test commit

Committed before product code: `5780dd5f0 test(page-noun-builder): criterion tests for shared noun builder and scan` on `page-noun-builder`, one `Test-Change:` trailer per touched test path. Red evidence recorded above and in `implementation/check-*.log`.
