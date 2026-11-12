# Brief 2 — producer rewire to the shared check (wave 2, unit U2)

## 1. Goal

Rewire `.claude/skills/arch-discover-providers/scripts/build-providers.ts` so
its evidence/rule checks evaluate through the shared library
`.claude/skills/_shared/libraries/provider-ranking.ts` instead of its local
copies. Plan decisions D1-D3 of the leaf `plan.md`. Prerequisite already on
your HEAD: U1's `provider-ranking.ts` is committed in the base your worktree
was created from.

## 2. Acceptance criteria

- `build-providers.ts` has no local `compareRanked` or
  `expectedEvidenceProviders` functions; it imports `compareRanked`,
  `rankableProviderNames` (only if needed — see step 3) and
  `checkProviderRanking` from `../../_shared/libraries/provider-ranking`.
- `validateProviders` keeps every non-rule check verbatim (schema, GBP,
  `maps_read` consistency, name uniqueness, client-exactly-one, `order`
  duplicates + permutation) and replaces the evidence-entry loop, the
  rankable-membership block and the sorted-equality block with one call:
  `const violation = checkProviderRanking(geography.providers, geography.ranking);
  if (violation !== null) schemaInvalid(`${geography.target_city}: ${violation}`);`
  Every refusal still throws through `schemaInvalid` /
  `PROVIDERS_SCHEMA_INVALID` with the `${city}: ` prefix.
- `rankGeography` and `rankWithOverride` keep their current behavior; they
  call the imported `compareRanked` unchanged.
- `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`
  fully green, including the four new provider-contract rows.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` —
  `compareRanked` L222, `expectedEvidenceProviders` L235,
  `validateProviders` L246-L297 (the block to replace), `rankGeography`
  ~L343-360, `rankWithOverride` ~L400-412. The local functions are verbatim
  sources of the shared ones; the shared file on your HEAD is authoritative.
- `.claude/skills/_shared/libraries/provider-ranking.ts` — read its actual
  exports before wiring.
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` —
  the green target; do not edit it.
- `.claude/skills/arch-discover-providers/scripts/` neighboring file style
  (relative `../../_shared/` imports exist in other skills, e.g.
  `write-satellite-content/scripts/verify-network.ts` line 54).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Delete local `compareRanked` and `expectedEvidenceProviders`.
- Add the import (relative specifier
  `../../_shared/libraries/provider-ranking`, no `.ts` suffix unless the
  repo's own imports use it — check how verify-network.ts imports
  `../../_shared/libraries/ranked-window` and copy that form).
- In `validateProviders`: remove the `seen`/entry loop, `expected`,
  `secondary`, `sorted`, `expectedOrder` and the order-equality if; replace
  with the `checkProviderRanking` call above, placed where the evidence
  block stood (after name/client/order-permutation checks, matching the
  producer's detection order).
- Owned paths: `.claude/skills/arch-discover-providers/scripts/build-providers.ts`
  only. Prerequisite: U1 landed (it is in your base commit). Shared test
  resource: none owned.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are the contract; a red or wrong
  planned test returns a mismatch. Exception: none.
- Do not change `CLIENT_NOT_RANKABLE`, `assertMapsReads`,
  `assertMapsReadConsistent`, GBP, permutation, name-uniqueness or
  client-exactly-one logic or messages: criterion 6's preserved behaviors
  and texts are pinned elsewhere. Exception: none.
- Do not touch `generate-sitemap.ts` or `content-weaver-contract.ts` —
  sibling units own them. Exception: none.
- Do not keep a private fallback comparison or membership helper: a second
  path is a second rule. Exception: none.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read `provider-ranking.ts` exports; wire the import; replace the blocks.
3. Run the targeted test; iterate until green.
4. Commit only `build-providers.ts`.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-producer -- bun test
  ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`
  — cite the printed `check u2-producer:` line.
- Note: `.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts`
  is A's shared cross-unit proof and may still be red in your worktree on
  the sitemap/loader legs — sibling units own those; do not chase their
  legs. If its producer-side cases ('refuse a non-finite evidence value'
  producer leg) stay red after your change, that is your bug: fix it.

## 8. Done-when, evidence and report

`build-providers.test.ts` green, single commit on only the script, report
below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
