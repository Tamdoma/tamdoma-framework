# Review A: category-total-credit

Slot A, check.review, 2026-11-06. Base `b30897538c0b2fe2bfe6607addd142c1a1d95fb5`, reviewed head `577dc588b2d0744f3b46e66462395493e8166420`.

## Evidence

- `akrogon verify` on head: green (implement pass; receipt stands — no code change since).
- `check total-credit-unit: 0` on head — 19 pass covering criteria 1–3 (recorded replay vs frozen `expected.json`, refusal battery, no-total variant).
- `check total-credit-callers: 0` on head — criterion 4 through `assemble` and `checkPage`.
- Diff read in full: `assertClaimBindings` mask site, `maskCategoryTotalFigures`/`rankingCategoryTotals`/`categoryTotalOwners`, `printedBySentence` rebuilt from masked text, `assertFieldClaimCoverage` untouched, quickref bullet at line 48.

## Judged against plan/design

- D1 totals derive only from criterion/label `of N`/`of the N`; D9 no-total ranking exempts nothing (test green).
- D2 owners partitioned by provider across the same sources as `dossierNumberSet` — correct, no `parseRanking` re-parse after the repair (label-agnostic preserved, `deriveRankingLabel` null path).
- D3 exemption is occurrence-level: verbatim criterion/label spans in `prose`, or `of `-form with no owner name in the containing sentence span or containing heading span. Owner-name detection on `prose` (names masked in `reviewText`) is correct and matches the plan.
- D3 masking is digit-only, offset-preserving; `sentences`/`sections` computed pre-mask stay valid; `printedBySentence` uses masked spans — correct.
- `resolveBinding` still runs on all supplied bindings before masking (UNKNOWN_FACT battery green).
- D4 `assertFieldClaimCoverage` not touched (battery green). D6: no kind gating, rule inside `assertClaimBindings` — every caller inherits.
- D10 quickref bullet carries all three clauses.
- Committed fixture replays recorded pages; bindings marked rebuilt; `expected.json` frozen before implementation; README names capture command/commit.

## Documentation surface

quickref.md gained the writer rule (the only doc describing the changed behavior); subroutine prose binds every *dossier* figure — a total printed as a total is not a provider figure, so no doc went stale. No AREA.md in the diff.

## Findings

- N1 (Nit): `test/verify-network.test.ts` — the `category-total-credit through checkPage` describe carries its comment block twice; one copy sits orphaned inside the preceding `ranked row data exclusion` describe's closing lines, so the comment appears to annotate the wrong describe. Deferred: no behavioral consequence; a reader could be briefly misled about which describe the comment belongs to. Evidence to promote: none plausible — pure cosmetics.
- No Fixes. All refusal battery cases pass on head; the label-agnostic regression (`parseRanking` → `providersInvalid` on non-derivable criteria) was caught mid-implement and repaired in `577dc588b2` with the suite green.

## Verdict

nits — one cosmetic nit, no blocking findings.

Launch/count audit: no covered operations or paid launches exist in this leaf; counts match `check-<name>-*.log` files (all local runs).
