# Implementation report: category-total-credit

Slot A, implement, 2026-11-06. Delegated mode (`implement: subagents`), wave 1 = U1 + U2 (disjoint paths).

## Changes

- `3718c845c3` (plan.synthesis) — tests + fixture committed red-first.
- `1e1a63deee` (u1) — `scripts/content-weaver-contract.ts`: `rankingCategoryTotals`, `categoryTotalOwners`, `maskCategoryTotalFigures` inside `assertClaimBindings`; sentences/sections computed on unmasked `reviewText`, `printedBySentence` rebuilt from masked text. `assertFieldClaimCoverage` untouched.
- `f47bd04ac1` (u2) — `kit/quickref.md`: one bullet under `## Writing brief` with the three category-total clauses (D10).
- `577dc588b2` (u1 repair, red checks sub-brief `brief-1-repair.md`) — `maskCategoryTotalFigures` dropped `parseRanking` (which throws `providersInvalid` on non-derivable criteria) for `deriveRankingLabel` with a null-tolerant label; `assertClaimBindings` stays label-agnostic as before. Caught by the suite: 144 previously-green tests failed `providers_schema_invalid: ranking criterion  requires a label` (`check wave1-u1-tests: 1`); u1's own targeted tests had passed because every fixture geography derives a label.

## Commands and results

- `check wave1-u1-tests: 1` — `bun run test:satellite-content` on `1e1a63deee`: 620 pass / 144 fail (regression above).
- `check u2-quickref: 0` (u2 worktree) — bullet printed at quickref.md:48.
- `check u1-repair-unit: 0`, `check u1-repair-network: 0`, `check u1-repair-suite: 0` (u1 worktree) — 19 / 144 / 764 pass.
- `check total-credit-unit: 0` on `577dc588b2` — criteria 1–3, 19 pass 0 fail.
- `check total-credit-callers: 0` on `577dc588b2` — criterion 4, 3 pass 0 fail (assemble `ASSEMBLY_OK` + `claim_binding_wrong_provider: 15`; checkPage clean + `claim_binding_wrong_provider: 15` repair item).
- `check u2-quickref` evidence covers criterion 5: bullet exists at quickref.md line 48.
- `akrogon verify` on committed head `577dc588b2d0744f3b46e66462395493e8166420`: **green**.

## Base and head

- Base: `b30897538c0b2fe2bfe6607addd142c1a1d95fb5` (origin/main, unchanged — fetch before first unit showed no movement; no rebase needed).
- Head: `577dc588b2d0744f3b46e66462395493e8166420`.

## Worker returns

- u1 (`sa-1`, then repair `sa-3`): implemented D1–D4; both targeted commands green; suite regression found and repaired (deriveRankingLabel). Returns folded above.
- u2 (`sa-2`): quickref bullet; clean.

## Criterion → evidence

- C1 recorded replay: `check total-credit-unit: 0` on `577dc588b2`.
- C2 refusal battery: same run (7 refusal cases pass).
- C3 no-total ranking: same run.
- C4 both callers: `check total-credit-callers: 0` on `577dc588b2`.
- C5 quickref bullet: `check u2-quickref: 0`; line 48.

## Known limitations / unverified criteria

- None. Plan's recorded limitation stands (frozen `expected.json` was derived with a prototype; mitigated by refusal battery + violation runs at planning).
- No paid or live operations; no `grants[]` consumed; zero launches.
