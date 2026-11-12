# Brief 1 — shared provider-ranking library (wave 1, unit U1)

## 1. Goal

Create the single definition of the provider ranking-evidence rule as a new
shared library module: `.claude/skills/_shared/libraries/provider-ranking.ts`.
Plan decisions D1 and D3 of the leaf `plan.md`. Downstream units (producer,
sitemap, loader rewires) import this module; this unit owns it alone.

## 2. Acceptance criteria

- The module exports exactly the needed interface below and the planned test
  file `.claude/skills/_shared/libraries/provider-ranking.test.ts` passes
  completely (currently red: module absent).
- Rule text (decisions A+B of the design, verbatim): which providers need an
  evidence entry under the criterion (`google_rating` needs a rating,
  `google_review_count` needs a count, any other criterion needs all
  providers) and which must have none; every evidence value finite; no
  duplicate or unknown-provider evidence entries; `order` a duplicate-free
  permutation of provider names; ranked providers' listed order equals
  evidence sorted under direction (criterion direction, then review count
  descending on equal `google_rating` values with a missing count counting
  as -Infinity, then provider name); unranked providers keep the order the
  dossier lists them in after all ranked ones; the stored evidence array
  order is never compared.
- Return contract: `checkProviderRanking` returns a reason string naming the
  first violation found, `null` when the rule holds. Reason strings:
  `evidence for unknown provider X`, `duplicate evidence for X`, `evidence
  must have exactly one numeric entry per rankable provider`, `evidence value
  for X is not finite`, `ranking.order has duplicates`, `ranking.order is not
  a permutation of provider names`, `ranking.order does not equal evidence
  sorted under direction`. Check order: unknown provider, duplicate,
  membership, non-finite, order duplicates, permutation, sorted-equality —
  unknown/duplicate keep producer detection order (its loop reads entries
  first), the rest follow the producer's check order.
- `rankableProviderNames` and `compareRanked` are verbatim moves of the
  producer's `expectedEvidenceProviders` (build-providers.ts ~L235) and
  `compareRanked` (~L222); the moved code is the single source, so matching
  producer behavior is the acceptance.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` L222-L296
  (the two functions to move verbatim and the validator they feed — the
  reference behavior).
- `.claude/skills/_shared/libraries/provider-ranking.test.ts` (the planned
  test; it defines acceptance).
- `.claude/skills/_shared/libraries/ranked-window.ts` (the home/precedent:
  plain exports, header comment naming what the file owns).
- `.claude/skills/_shared/libraries/ranked-list.ts` (type style).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Create `.claude/skills/_shared/libraries/provider-ranking.ts`:

```ts
export interface RankingProviderLike {
  name: string;
  google_rating: { value: number } | null;
  google_review_count: { value: number } | null;
}
export interface RankingEvidenceEntry { provider: string; value: number }
export interface RankingLike {
  criterion: string;
  direction: 'desc' | 'asc';
  evidence: RankingEvidenceEntry[];
  order: string[];
}
export function rankableProviderNames(
  providers: readonly RankingProviderLike[],
  criterion: string,
): string[];
export function compareRanked(
  left: RankingEvidenceEntry,
  right: RankingEvidenceEntry,
  direction: 'desc' | 'asc',
  secondary: (provider: string) => number,
): number;
export function checkProviderRanking(
  providers: readonly RankingProviderLike[],
  ranking: RankingLike,
): string | null;
```

- The `secondary` callback inside `checkProviderRanking` is the producer's
  local one verbatim: criterion `google_rating` returns the provider's
  `google_review_count` value, `null`/absent counting as
  `Number.NEGATIVE_INFINITY`; any other criterion returns 0.
- Expected order inside the check: `[...evidence].sort(compareRanked)`
  mapped to provider names, then the `order` names not in the evidence set
  (lowercased match, as the producer does).
- Pure function; no I/O, no schema validation (callers keep theirs), no
  imports needed.
- Owned paths: `.claude/skills/_shared/libraries/provider-ranking.ts` only.
  No prerequisite units; shared test resource: none (the test file it
  satisfies already exists on the branch).

## 5. Do-not, reasons and exceptions

- Do not edit `provider-ranking.test.ts` or any other test: the planned test
  is the contract; a red or wrong planned test returns a mismatch to the
  plan author, never a test fix. Exception: none.
- Do not touch build-providers.ts, generate-sitemap.ts or
  content-weaver-contract.ts: units 2-4 own those files; touching them makes
  your commit conflict with theirs. Exception: none.
- Do not add callers, helpers, schema types or exports beyond the interface
  above: callers define their own envelopes and no planned consumer exists
  for anything extra. Exception: a shape the interface cannot express,
  returned as a mismatch.
- Do not add a fallback order or second comparator: the whole point is one
  definition; an alternative path is a second rule. Exception: none.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` under flock if needed:
   `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Create `provider-ranking.ts` per the interface and rule above.
3. Run the test (section 7); iterate until green.
4. Commit only `provider-ranking.ts`.

Advisory: about 1 file and under 8 turns.

## 7. Commands

- `bun test ./.claude/skills/_shared/libraries/provider-ranking.test.ts` —
  keep output with `akrogon run-check --name u1-lib -- bun test
  ./.claude/skills/_shared/libraries/provider-ranking.test.ts`, cite the
  printed `check u1-lib:` line.

## 8. Done-when, evidence and report

Green `provider-ranking.test.ts` (all cases pass), one commit containing
only the new module, report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
