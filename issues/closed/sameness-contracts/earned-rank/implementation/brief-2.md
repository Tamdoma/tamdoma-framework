# Brief 2 — U2 arch-differentiate-satellite-anatomy: drop client-first checks in loadProviderOrder (plan D2)

## 1. Goal

`loadProviderOrder` in `generate-sitemap.ts` accepts a dossier whose evidence ranks the client anywhere; keep every other check. Plan decisions D2, D3. Leaf: earned-rank.

## 2. Numbered acceptance criteria

1. `acceptance.test.ts` `validateProviderPipeline` passes, including the `client-third` mutant: a dossier whose client is `ranking.order[2]` generates a sitemap; topn `providers` equals `ranking.order`; `provider_review` pages stay `order.slice(0, count)`.
2. Kept checks still fire on their existing mutants: permutation, evidence-set, evidence-sorted-order, provider-review-count prefix, slug collision, null-field-per-criterion rules.
3. A client-first dossier produces the same sitemap as before (existing byte-identical assertions).

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `loadProviderOrder` L424-490.
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` `validateProviderPipeline` (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` only.

Inside `loadProviderOrder`, delete exactly two blocks:
1. `if (order[0] !== clientName) throw PROVIDERS_SCHEMA_INVALID 'order[0] is not client.name'` (~L445-447).
2. The `clientEvidence`/`client value is not strictly best` check (~L466-468): `const clientEvidence = evidence.find(...)` plus its `if (!evidence.every(... strictly best ...))` throw. Remove `clientEvidence` if it becomes unused.

Keep verbatim: schema validation, geography lookup, name-uniqueness, permutation check, the exactly-one-client-name check (`names.filter(...) !== 1`), evidence set/finiteness, evidence-sorted-order, per-criterion null-field checks, `order.slice(0, requiredCount)` and slug-collision.

## 5. Do-not, reasons and exceptions

- Do not edit tests, fixtures or prose; a wrong or red planned test is a mismatch returned to A.
- Do not remove the exactly-one-client-name check — it is separate from `order[0]`.
- Do not reorder or reformat untouched code.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons and exceptions restated: product-only diff; plan is the contract; mismatches return, they do not self-fix.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `loadProviderOrder`; delete the two blocks (criteria 1-3).
3. Run the targeted test; confirm green.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name sitemap-provider-pipeline -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`

## 8. Done-when, evidence and report

Commit only `generate-sitemap.ts` (no Test-Change trailer needed). Report the commit ID, the `check sitemap-provider-pipeline:` line, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
