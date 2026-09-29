# Plan: subject-allowlist

Direct synthesis (debate off). No brief/design conflict.

## Decisions

- D1: Prep owns the fix; assembly's proper-noun rule is untouched. Foreclosed by design: assembly exemption, rule loosening, live-replay workaround.
- D2: Per-page subject entities are (a) capitalized multi-word runs extracted from the brief title (sitemap `display_title`; authored/frontmatter title on update-cycle paths), plus (b) the sitemap page's `city` verbatim and (c) the sitemap page's `geo_scope` verbatim. Geography's contribution stays the existing site-wide entries (`target_city`, provider cities); no new geography lookup. Provider names are already site-wide; no action.
- D3: Title extraction uses assembly's own pattern `/\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+/` so anything assembly would flag from the title is covered, including composite titles ("Best Plumbers in Rita Ranch" covers "Rita Ranch" without whole-title matching). Single capitalized words need no entry (assembly never flags them). `city`/`geo_scope` are added verbatim regardless of word count.
- D4: New exported pure helper in `content-weaver-contract.ts` (name implementer's choice, e.g. `extractPageSubjectEntities(title, { city, geo_scope })`). `buildReviewProperNounAllowlist` keeps its signature and behavior as the site-wide base; the merge happens in prep.
- D5: `briefJson` in `prepare-briefs.ts` merges per-page entities over the site allowlist (the single write site, now line 712). Extend `SitemapPage` with optional `city`/`geo_scope`; reuse the existing sitemap lookup in `briefJson` (same pattern as `contact_pair`). Update-cycle new-article/frontmatter paths extract from `fields.title`.
- D6: Merge dedupes via Set, trims, skips empties, keeps longest-first sort.
- D7: Criterion-4 test lives in `prepare-briefs.test.ts`: real `prepare-briefs.ts` on a tmp repo seeded from the fixture-network control config (existing `writeSite` pattern), with a place-titled `service_city` page (`display_title`/`city` "Rita Ranch") plus a sibling page. Rationale: the fixture tree carries no plan outputs (no `03-ia` under `fixture-network/sites/`; sitemaps are generated at runtime), so the prep-pattern harness with fixture config is the real-prep home; precedent is the D11 subject test in the same file.
- D8: The test asserts with assembly as oracle (`unknownProperNoun`/`assertKnownProperNouns`): subject-naming body assembles clean (AC1), sibling brief lacks the subject (AC2), a foreign multi-word proper noun still flags on both pages (AC3).
- D9: One doc line: extend the allowlist sentence in `write-satellite-content/SKILL.md` with page-subject entities.

## Read first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`buildReviewProperNounAllowlist`:981, `assertKnownProperNouns`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`siteInputs`, `briefJson` allowlist write)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (`unknownProperNoun`:185; oracle only, do not edit)
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (`writeSite` harness, D11 test:408)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (unchanged contract)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json` (page `city`/`geo_scope`) and `scripts/generate-sitemap.ts:641` (`city` = neighborhood pool value)
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` blocker #10 (failure chain)
- `learnings/LESSONS.md`: 2026-09-13 bun-test-path-needs-dot-slash (`./` prefix), 2026-09-13 leaf-artifacts-authoritative-checkout

## Interfaces

- `page-brief.schema.json`: unchanged; only allowlist contents grow.
- `buildReviewProperNounAllowlist(geography, persona, suppliedFacts)`: unchanged signature and behavior (site-wide base).
- New helper `extractPageSubjectEntities(title: string, page: { city?: string; geo_scope?: string }): string[]`: pure, trimmed, deduped, longest-first.
- Prep: `SitemapPage` gains optional `city`, `geo_scope`; `briefJson` writes `merge(siteAllowlist, subjectEntities)` per page.
- Assembly (`assertKnownProperNouns`, `unknownProperNoun`): unchanged; test oracle only.

## Acceptance criteria

- AC1 (brief 1): prep on a repo with a `service_city` page titled "Rita Ranch" (`city` "Rita Ranch") yields that page's brief allowlist containing "Rita Ranch"; a body naming it passes the assembly proper-noun check.
- AC2 (brief 2): a sibling page's brief allowlist does not contain "Rita Ranch".
- AC3 (brief 3): a foreign multi-word proper noun (e.g. "Copper Canyon") still raises `unknown_proper_noun` on both pages.
- AC4 (brief 4): one test runs real `prepare-briefs.ts` and asserts AC1-AC3 non-vacuously (fails before the fix).
- AC5 (brief 5): write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, `bun run framework:verify` pass.
- AC6: `page-brief.schema.json` unchanged; assembly rule unchanged (diff touches neither `assertKnownProperNouns` nor `unknownProperNoun`); offline fixtures only, no paid API.

## Checklist

1. `content-weaver-contract.ts` — add subject-entity helper. Criterion: AC1/AC3 extraction behavior at unit level; existing allowlist tests green.
2. `content-weaver-contract.test.ts` — unit cases for the helper (multi-word title runs, verbatim city/geo_scope, dedupe/sort, empty title). Criterion: cases fail without the helper, pass with it.
3. `prepare-briefs.ts` — extend `SitemapPage`, merge per-page entities in `briefJson`. Criterion: AC1/AC2 brief contents; every brief still schema-valid.
4. `prepare-briefs.test.ts` — extend `PageSpec`/`writeSite` with `city`/`geo_scope`; add the AC1-AC4 real-prep test with assembly oracle and foreign-noun control. Criterion: AC4; red before, green after.
5. `.claude/skills/write-satellite-content/SKILL.md:110` — extend the allowlist sentence with page-subject entities. Criterion: sentence names title/geo subject entities as an allowlist source.
6. Verification set — run AC5 commands plus `git diff --name-only` proof that assembly and schema files are untouched.

## Verification

```bash
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
bun test ./.claude/skills/write-satellite-content/test/
bun run test:satellite-fixture-network
bun run hooks:typecheck
bun run framework:verify
git diff --name-only | grep -Ev '^(content-weaver-contract|prepare-briefs|SKILL\.md|.*test.*)$' || true
```

`bun test` paths use the `./` prefix (bare paths match zero tests green). Credentials: none; the design names no variables, so no env check applies.

## Docs affected

- `.claude/skills/write-satellite-content/SKILL.md:110` — allowlist build sentence gains page-subject entities as a source.

## Open limitation

`verify-network.ts` repair-brief fallback (no prep brief on disk) still synthesizes a site-wide allowlist without subject entities; the normal repair path copies the prep brief so it is covered. Fallback fix is out of scope per design ownership (`content-weaver-contract.ts`, `prepare-briefs.ts` only).

## Dependencies

None.
