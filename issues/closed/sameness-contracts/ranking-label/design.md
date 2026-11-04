# Design: ranking-label

## Binding decisions, verbatim

From issues/chart/sameness-contracts/forks/ranking.md, Taken. A's pick under autopilot 2026-11-02 (not operator words).

- Q1 · 1a: delete the raw-key fallthrough in `parseRanking`; a label-less ranking loads only for google_rating and google_review_count (their fixed names stay); any other label-less criterion halts naming the dossier path and geography. Frozen dossiers are fixed as data by adding `label`; printed bodies stay frozen. Rejected: humanize the key (B,C), require label for every criterion and drop the Google names (B; halts working pre-#328 networks with no visible defect).
- Standing dissent: B on Q1 (one label authority).

Exclusions: client rank, order and printed lists (earned-rank); the builder's own label writing in `build-providers.ts` (already writes "Google rating" by default and requires a label for operator rankings), the schema's optional label, and repairing existing bodies that already print a key (frozen output, fork Q1).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a bug fix with a red-first reproduction: criterion 1's dossier loads and leaks the key on main and halts after. Criteria 2 and 3 are its passing neighbours. Proofs in the existing `write-satellite-content/test/content-weaver-contract.test.ts` dossier fixtures. No model or outside call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `parseRanking` loses the raw-key fallthrough. The halt fires in the load path, `loadProvidersDossier` → `validateDossierGeography` → `validateDossierRanking`, under the existing `PROVIDERS_SCHEMA_INVALID` code, once per load and before briefs. Today `providersInvalid` and `validateDossierRanking` do not receive the dossier path, so the load path passes `providersPath` and `target_city` down to the halt message. (A,D)
- Tests: `write-satellite-content/test/content-weaver-contract.test.ts` and `test/ranking-label-contract.test.ts`, whose `parseRanking` case expects the raw key `response_time_minutes` as the label and changes to expect the halt. (A,D)

Consumers of changed state:
- `prepare-briefs.ts` (`provider_context`), `sourcedProperNouns`, the methodology-note check: read `ranking.label`; unchanged.
- `generate-sitemap.ts` `loadProviderOrder` and `build-providers.ts` `validateProviders`: do not read the label; unchanged.

Excluded: humanizing keys, a snake_case prose detector, schema changes.
