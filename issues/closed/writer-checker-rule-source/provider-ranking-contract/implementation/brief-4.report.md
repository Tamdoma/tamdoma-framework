# Brief 4 report — weaver dossier loader rewire (U4)

Commit: 6cf53af7dafa93f54ec50c8f99917a0f6608b019

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  — added `import { checkProviderRanking } from "../../_shared/libraries/provider-ranking";`;
    replaced the `missing evidence entry`/`extra evidence entry` membership
    block and the `valueByName`/`orderedValues`/`sorted` monotone block
    with `const violation = checkProviderRanking(geography.providers, geography.ranking);`
    and `if (violation !== null) providersInvalid(`geography ${geography.target_city} ${violation}`);`
    placed after the duplicate-free-permutation check. Permutation check,
    provider-name uniqueness, client-record check and all of
    `validateDossierRanking`'s entry-shape checks kept verbatim. No widening
    of the library types needed; `DossierProvider`/`DossierRanking` are
    structurally assignable.

## Tests run

- `akrogon run-check --name u4-loader -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
  → 77 pass, 0 fail.
  `check u4-loader: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-u4-loader-1794405185854-582007.log`
- `akrogon run-check --name u4-assemble -- bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
  → 121 pass, 0 fail, 410 expect() calls.
  `check u4-assemble: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-u4-assemble-1794405188359-583525.log`
- Cross-leg evidence: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'unrated competitor flows'`
  → 1 pass, 0 fail, 16 expect() calls. The unrated competitor flows
  dossier → prep → assembly → verification → render end to end; nothing
  fails at render grafting.

## Known limitations

None known.

## Unverified criteria

None.
