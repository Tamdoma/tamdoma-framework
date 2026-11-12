# Brief 3 report — sitemap loader rewire (U3)

## 8. Done-when, evidence and report

Changed files and reasons:
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  — added the `checkProviderRanking` import (mirroring the existing
  `../../_shared/libraries/artifact-contract` specifier form); replaced the
  `nullCriterion` helper, the evidence membership/`Number.isFinite` block and
  the `sortedByValue` equality block with one
  `checkProviderRanking(geography.providers, geography.ranking)` call placed
  where the membership check stood, throwing
  `SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: violation })`.
  Kept verbatim: name-uniqueness, permutation, client-exactly-one checks, the
  `no_listing` drawable filter, both `null <criterion>` refusals with exact
  reason strings, `PROVIDER_POOL_TOO_SMALL`, `PROVIDER_SLUG_COLLISION`.

Tests run:
- `akrogon run-check --name u3-sitemap -- bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`
  — 4 pass / 0 fail;
  `check u3-sitemap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-u3-sitemap-1794405207787-604566.log`
- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts`
  — 4 pass / 5 fail. All sitemap legs green: the unrated-competitor dossier
  loads through `generateSitemap`, every `generateSitemap` assertion inside the
  violation/acceptance/mock cases passes (including the
  `PROVIDERS_SCHEMA_INVALID` code and `forced violation` text assertions). The
  5 test-level reds fail on sibling-owned legs: `loadProvidersDossier`
  (test L94, L133, L146 — U4) and `validateProviders` (test L126, L167 — U2).

Known limitations:
- `provider-contract.test.ts` cannot go fully green until U2 (producer) and U4
  (loader) land their rewires; their reds are not chaseable from this unit.

Unverified criteria:
- End-to-end agreement across all three scripts: verifiable only after U2/U4
  land. The sitemap leg alone is verified — shared check owns evidence
  membership, finiteness, duplicates, permutation consistency and
  `compareRanked` ordering (tied-value orders a plain stable sort accepted are
  now refused).
