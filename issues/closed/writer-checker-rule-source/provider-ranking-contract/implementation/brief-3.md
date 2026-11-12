# Brief 3 — sitemap loader rewire to the shared check (wave 2, unit U3)

## 1. Goal

Rewire `loadProviderOrder` in
`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
so its dossier rule evaluates through the shared library
`.claude/skills/_shared/libraries/provider-ranking.ts`. Plan decisions D1-D4
of the leaf `plan.md`. Prerequisite already on your HEAD: U1's module is
committed in your base.

## 2. Acceptance criteria

- The `nullCriterion`/membership/`sortedByValue` block (~L490-511) is
  replaced by one call:
  `const violation = checkProviderRanking(geography.providers, geography.ranking);
  if (violation !== null) throw new SitemapGenerationError('PROVIDERS_SCHEMA_INVALID', { reason: violation });`
  placed where the membership check stood (after the permutation and
  client checks, before the null-criterion refusals).
- `loadProviderOrder` keeps verbatim: name-uniqueness check, order
  duplicate-free permutation check, client-exactly-one check, the
  `drawable` filter (maps_read `no_listing` exclusion), the
  `nullCriterionAllowed` null-criterion refusals with their exact reason
  strings (`null google_rating under google_rating criterion` and
  `null google_review_count under google_review_count criterion`),
  `PROVIDER_POOL_TOO_SMALL` and `PROVIDER_SLUG_COLLISION`.
- The sitemap now refuses tied-value orders its old stable sort accepted —
  that is the shared rule; `compareRanked` comes from the library.
- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`
  fully green.

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  — `loadProviderOrder` L459-L530 (the block to replace is `nullCriterion`
  through the `sortedByValue` equality check; everything else stays).
- `.claude/skills/_shared/libraries/provider-ranking.ts` — actual exports
  on your HEAD.
- `.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`
  — green target; do not edit.
- Import form: this file already imports `../../_shared/libraries/...`?
  Check its import block and mirror the repo's specifier style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Add `import { checkProviderRanking } from '../../_shared/libraries/provider-ranking';`
  (or the specifier form this file already uses for `_shared` imports).
- Delete `nullCriterion` helper, the evidence-providers membership block
  (including the `Number.isFinite` clause — the shared check owns
  finiteness now), and the `sortedByValue` equality block.
- Keep `providersByName` (the drawable filter still needs it).
- Owned paths: `scripts/generate-sitemap.ts` only. Prerequisite: U1 in
  base. Shared test resource: none owned.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are the contract; a red or
  wrong planned test returns a mismatch. Exception: none.
- Do not change the `no_listing` drawable filter, `nullCriterionAllowed`
  semantics or either `null <criterion>` reason text: criterion 6 pins
  them. Exception: none.
- Do not touch `build-providers.ts` or `content-weaver-contract.ts`:
  sibling units own them. Exception: none.
- Do not keep the old sortedByValue path beside the shared call: two
  orderings is two rules. Exception: none.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `provider-ranking.ts`; wire the import; replace the block.
3. Run the targeted tests; iterate until green.
4. Commit only `generate-sitemap.ts`.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u3-sitemap -- bun test
  ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`
  — cite the printed `check u3-sitemap:` line.
- Optionally confirm your leg of the shared file:
  `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts`;
  its loader-leg and producer-leg reds belong to sibling units — do not
  chase them. A green `a producer dossier with an unrated competitor loads
  through the sitemap generator` plus green sitemap legs in the
  violation/acceptance cases is your evidence.

## 8. Done-when, evidence and report

`maps-read.test.ts` green and the sitemap legs of
`provider-contract.test.ts` green, single commit on only the script,
report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
