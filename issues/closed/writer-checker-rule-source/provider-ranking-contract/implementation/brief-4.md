# Brief 4 — weaver dossier loader rewire to the shared check (wave 2, unit U4)

## 1. Goal

Rewire `validateDossierGeography` in
`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
so its dossier rule evaluates through the shared library
`.claude/skills/_shared/libraries/provider-ranking.ts`. Plan decisions D1-D5
of the leaf `plan.md`. This is the single edit that makes the unrated-
competitor dossier load in all three scripts (report #584). Prerequisite
already on your HEAD: U1's module is committed in your base.

## 2. Acceptance criteria

- The `missing evidence entry`/`extra evidence entry` membership block and
  the `valueByName`/`orderedValues`/`sorted` monotone block (~L599-614)
  are replaced by one call:
  `const violation = checkProviderRanking(geography.providers, geography.ranking);
  if (violation !== null) providersInvalid(`geography ${geography.target_city} ${violation}`);`
  placed where the membership check stood (after the order permutation
  check).
- `validateDossierRanking`'s entry-shape checks (entry fields, value
  `typeof 'number'`, `observed_at` pattern) and the order
  duplicate-free-permutation check stay verbatim. Note the shared check
  owns finiteness (`Number.isFinite`); the shape check keeps `typeof`.
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
  fully green and `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
  fully green.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  — `validateDossierGeography` ~L578-615 (replace membership + monotone
  blocks; keep permutation, uniqueness, client checks),
  `providersInvalid` ~L480, `DossierGeography`/`DossierProvider` types,
  `resolveBinding` ~L858 (unchanged — the unrated-rating refusal lives
  there).
- `.claude/skills/_shared/libraries/provider-ranking.ts` — actual exports
  on your HEAD; import specifier mirrors how `verify-network.ts` imports
  `../../_shared/libraries/ranked-window` (line 54).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
  and `assemble-page.test.ts` — green targets; do not edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Add `import { checkProviderRanking } from '../../_shared/libraries/provider-ranking';`
  (match the file's existing specifier style for `_shared` imports).
- Delete the `evidenceNames`/`missing evidence entry`/`extra evidence
  entry` block and the `valueByName`/`orderedValues`/`descending`/`sorted`
  block; the permutation check above them stays.
- `DossierProvider`/`DossierRanking` must be structurally assignable to
  the library's `RankingProviderLike`/`RankingLike` — they are (Sourced
  narrows to `{value: number}`); if TypeScript disagrees, widen the
  library types, not a cast.
- Owned paths: `scripts/content-weaver-contract.ts` only. Prerequisite: U1
  in base. Shared test resource: none owned.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are the contract; a red or
  wrong planned test returns a mismatch. Exception: none.
- Do not change `resolveBinding`, `assertClaimBindings`, the label
  derivation, `providersInvalid` or any other dossier check: criterion 4's
  refusal lives in `resolveBinding` and siblings own neighboring code.
  Exception: none.
- Do not touch `build-providers.ts` or `generate-sitemap.ts`: sibling
  units own them. Exception: none.
- Do not keep a local membership/order check beside the shared call: a
  second check is a second rule. Exception: none.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `provider-ranking.ts`; wire the import; replace the blocks.
3. Run both targeted test files; iterate until green.
4. Commit only `content-weaver-contract.ts`.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u4-loader -- bun test
  ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
  — cite the printed `check u4-loader:` line.
- `akrogon run-check --name u4-assemble -- bun test
  ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
  — cite the printed `check u4-assemble:` line.
- Your cross-leg evidence: `bun test
  ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t
  'unrated competitor flows'` should now pass every leg through verify and
  may still fail only at render grafting if anything — report exactly
  where it lands, passing or not.

## 8. Done-when, evidence and report

Both targeted files green, the chain-test leg status reported, single
commit on only the script, report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
