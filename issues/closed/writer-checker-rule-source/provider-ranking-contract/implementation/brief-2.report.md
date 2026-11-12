# Brief 2 report — U2 producer rewire

Changed files and reasons: `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — deleted local `compareRanked` and `expectedEvidenceProviders`; imported `checkProviderRanking` and `compareRanked` from `../../_shared/libraries/provider-ranking` (`rankableProviderNames` not needed); replaced the evidence-entry loop, rankable-membership and sorted-equality blocks in `validateProviders` with one `checkProviderRanking(geography.providers, geography.ranking)` call that throws through `schemaInvalid` with the `${city}: ` prefix. All non-rule checks (schema, GBP, maps_read, name uniqueness, client-exactly-one, order duplicates + permutation) and `rankGeography`/`rankWithOverride` behavior unchanged.

Tests run: `akrogon run-check --name u2-producer -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` — 71 pass / 0 fail; `check u2-producer: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-u2-producer-1794405197425-593967.log`. Also ran the cross-unit `provider-contract.test.ts`: 5 pass / 4 fail — every failure sits in the `generateSitemap`/`loadProvidersDossier` legs (sibling-owned); all `validateProviders` legs pass, including "refuse a non-finite evidence value".

Known limitations: none known.

Unverified criteria: none — producer-side criteria all verified; the cross-unit file remains red only on sibling-owned legs by design until U3/U4 land.
