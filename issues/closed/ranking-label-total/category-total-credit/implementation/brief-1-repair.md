# Sub-brief 1 repair — parseRanking throws on label-less criteria

## 1. Goal

Repair your unit's regression: `assertClaimBindings` must stay label-agnostic. Your `maskCategoryTotalFigures` calls `parseRanking(geography.ranking)`, which throws `providersInvalid("ranking criterion X requires a label")` for any geography whose criterion cannot derive a label (e.g. `criterion: ""` or a criterion with no identifier head and no stored label). Pre-change, claim checks never parsed the ranking, so those geographies ran clean. 144 previously-green tests now fail with `providers_schema_invalid` (log excerpt: `ASSEMBLY_FINDING links page-01 paragraph-0 providers_schema_invalid: ranking criterion  requires a label`).

## 2. Acceptance criteria

1. `assertClaimBindings` never throws `providersInvalid` for a criterion that cannot derive a label.
2. Totals still derive from `geography.ranking.criterion` and its label: use `deriveRankingLabel(geography.ranking.criterion, geography.ranking.label)`; when it returns `null` the label contributes no text. The criterion text is scanned regardless.
3. All category-total-credit tests still pass; the previously-green suite is green again.

You write and edit no test.

## 3. Read-first list

- `scripts/content-weaver-contract.ts` — your `maskCategoryTotalFigures`, `rankingCategoryTotals` (~line 1068), `deriveRankingLabel` (~525), `parseRanking` (~541), `providersInvalid`.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- In `maskCategoryTotalFigures`: drop the `parseRanking` call. Build the scan texts as `[geography.ranking.criterion, derivedLabel]` with `derivedLabel = deriveRankingLabel(...)` and skip a null label.
- Optionally simplify `rankingCategoryTotals` to take the texts so it stops re-parsing — keep the diff small.
- Owned paths: `scripts/content-weaver-contract.ts` only. Nothing else changes.

## 5. Do-not, reasons and exceptions

- Do not edit tests or fixtures — a red planned test is a mismatch to A.
- Do not weaken D1–D4 — criterion text still derives totals even when the label is null.
- Do not touch `assertFieldClaimCoverage`, `parseRanking` or `deriveRankingLabel` themselves — they are correct; only your call site is wrong.
- Reason: the regression is the call site; the exception is a revised brief from A.

## 6. Ordered steps

1. Make the §4 change.
2. Run §7 commands; also `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` to confirm the label-less geographies pass again.
3. Commit only `scripts/content-weaver-contract.ts` on top of your existing commit in this worktree, `fix(write-satellite-content):` subject, report the new commit id.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```
akrogon run-check --name u1-repair-unit -- bun test --isolate ./.claude/skills/write-satellite-content/test/category-total-credit.test.ts
akrogon run-check --name u1-repair-network -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts
akrogon run-check --name u1-repair-suite -- bun run test:satellite-content
```

Green = 0 fail on all three.

## 8. Done-when, evidence and report

§2 holds, all §7 green. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
