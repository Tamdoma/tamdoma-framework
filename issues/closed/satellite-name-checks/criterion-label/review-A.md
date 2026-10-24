# Review A — criterion-label

Base `51285a0b0`; reviewed head `7e0338a0416ca6943e1943f6b2c3d3c98a994d95`. Diff: 31 files, +470/-32 (six implementation commits over the two planned-red test commits).

## Scope checked

- `build-providers.ts` diff: `Ranking`/`OperatorRanking` gain `label`; the halt sits after `validateConfig` and before `assertGbpValid` + the inactive return, and uses `schemaInvalid` (`PROVIDERS_SCHEMA_INVALID`); `rankGeography` writes `"Google rating"`, `rankWithOverride` copies `operatorRanking.label`. Matches D2.
- `content-weaver-contract.ts` diff: `parseRanking` exported with the three-way derive map plus criterion-verbatim fallback and stored-label trim; `validateDossierRanking` rejects non-string/blank label; `loadProvidersDossier` maps every geography's ranking through `parseRanking` after validation; `runReviewPageChecks` derives the label once and `assertMethodologyNote` matches on it case-sensitively. Matches D3–D5. `resolveBinding`'s `dossier_ref.key` comparison untouched (criterion 6).
- `verify-network.ts` diff: one-line `provider_context: site.geography` override after the prep spread, same precedence as the hub `children` refresh. D6.
- Both schema copies: optional `label` `{"type":"string","pattern":"\\S"}`, `additionalProperties: false` intact, `_schema_version` untouched. `generate-sitemap.ts` `Ranking` gains `label?: string`; its `validateProvidersSchema` uses the edited differentiate-schema copy, so labeled dossiers pass. D1/D7.
- Six subroutine docs: `label` enumerated in the `ranking` input and `ranking.label` named for the note/verdict; `write-satellite-batch/SKILL.md` `dossier_ref.key` wording deliberately unchanged (keys on criterion). D8.
- Fixture inputs carry the label; `operator-ranking-malformed.json` untouched. D9.

## Doc pass

Changed-behavior docs updated by the implementation itself: `arch-discover-providers` SKILL.md/quickref/build-providers-file.md name `operator_ranking`'s label and the halt; the six targeted subroutines name `ranking.label`. `.claude/skills/AREA.md` names none of the changed paths (checked against the changed-file list). Grep for leftover `ranking.criterion` writer instruction is clean; the only remaining `google_rating` mentions in the page-kind files are `provider_records[]` fact field names, which are still literal field names. No documented behavior left stale.

## Test-Change trailers

16 changed paths match the `src/test-files.ts` rule; trailers cover every one across `c830c2219` and `7e0338a04` (assemble-page.test.ts cited twice, once per commit).

## Evidence

`implementation/report.md` reruns every planned proof on the merged head through `akrogon run-check`; all green (`criterion-1238-build-providers` 35 pass, `criterion-234-contract` 16, `criterion-4-assemble` 42, `criterion-45-verify` 45, `criterion-5-prepare` 30, `criterion-4-review-contracts` 11, `criterion-7-writer-docs-final` 12, `criterion-46-e2e-rerun` 10). `akrogon verify` on this head: `verify leaf 7e0338a0416ca6943e1943f6b2c3d3c98a994d95: green` (`check-cheap-1792582866378-2229922.log`). The one mid-pass red (stale `anchor_judgments_body_sha256` after the D9 body re-record) was a leaf-caused defect fixed and rerun green on the reviewed head.

## Findings

None. No Fixes, no Nits.

## Verdict

ready
