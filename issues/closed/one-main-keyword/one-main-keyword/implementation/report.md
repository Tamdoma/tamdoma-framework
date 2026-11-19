# Implementation report: one-main-keyword

Slot A, implement, 2026-11-19. Serial-solo (D13): A implemented U1 then U2 with no workers.

- Base: `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953` (origin/main). Committed head: `4bf7f2068a25a6dac63dfb5bf48adfec4f10aed6`.
- Refresh at pass start moved the branch: prior base `1b553644e`, new base `a8cf0aa87`; prior head `3f1a4e96b`, new head `4b5446371` (the planning test commit, replayed with no conflict). Main touched no leaf path. The end refresh found main unchanged.
- Grants: none. No paid call, model session or live run. All proofs replay committed recordings and hand inputs.

## Commits

| Commit | Unit | What |
|---|---|---|
| `4b5446371` | plan | Red-first criterion cases (planning). |
| `bc0800c42` | U1 | `main_keywords` build rule, `main_keyword` pin, `MAIN_KEYWORD_REFUSED`, `MAIN_KEYWORD_MISSING`, Buffalo `phrases.yaml` rebuild. |
| `97444fb6c` | U2 | `placeCells` and the plan-pages print, hand title input `main_keywords`. |
| `4bf7f2068` | docs | Keyword Cells contract and the six other doc lines. |

## Changed files

- `arch-research-keywords/scripts/keyword-research.ts`: `bannedWord` (D2), `OVERRIDES_SHAPE.main_keyword`, `pinHeadTerms` keeps the overrides (D6), `planMainKeywordPins` (D4), `PLAN_SHAPE.main_keyword_pins` (D5), `PHRASES_SHAPE.main_keywords` and the `mainKeyword` rule in `buildPhrases` (D1, D3), two new codes.
- `arch-research-keywords/scripts/plan-keywords.ts`: calls `planMainKeywordPins` in the plan expression before any write. Writes `main_keyword_pins` only when non-empty.
- `arch-research-keywords/scripts/build-phrases.ts`: header names `main_keywords` and `MAIN_KEYWORD_MISSING`.
- `arch-create-ia/scripts/ia-plan.ts`: `placeCells` (D9) with the FIELD_INVALID refusal (D10).
- `arch-create-ia/scripts/plan-pages.ts`: prints `placeCells` on `kind === 'city'`.
- `fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`: D11 rebuild, `main_keywords` added, 25 added and 0 removed lines against `1b553644e`.
- `fixtures/ia-spine/ia-hand/titles/phrases.yaml`: `main_keywords` (D10, refined in plan.md Implementation notes).
- Docs: `arch-create-ia/kit/contracts.md` Keyword Cells, `arch-create-ia/subroutines/mapping/local-pages.md`, `arch-create-ia/SKILL.md`, `arch-research-keywords/SKILL.md`, `subroutines/prep/local-offerings.md`, `subroutines/output/write-phrases.md`, `fixtures/ia-spine/README.md`. `group-terms.md` unchanged.

## Proof on `4bf7f2068`

Logs are under `implementation/`.

| Criterion | Command | Result |
|---|---|---|
| 1 | `akrogon run-check --name final-omk-c1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t omk-c1` | 0, 3 pass. `check-final-omk-c1-1795056731068-4078396.log` |
| 2 | `... --name final-omk-c2 ... -t omk-c2` | 0, 1 pass. `check-final-omk-c2-1795056731824-4079326.log` |
| 3 | `... --name final-omk-c3 ... -t omk-c3` | 0, 1 pass. `check-final-omk-c3-1795056732314-4080042.log` |
| 3 | `akrogon run-check --name final-omk-c3-base -- git --no-pager diff --numstat 1b553644e... -- .../buffalo/run/phrases.yaml` | 0, `25 0` (no line removed). `check-final-omk-c3-base-1795056732861-4080808.log` |
| 3 | `-t 'plan-reads rebuilds the recorded reads plan'` (in the whole-file run) | pass |
| 4 | `... --name final-omk-c4 ... -t omk-c4` | 0, 2 pass. `check-final-omk-c4-1795056732710-4080444.log` |
| 5 | `akrogon run-check --name final-c5-group-terms -- git --no-pager diff --exit-code 1b553644e -- .../mapping/group-terms.md` | 0, empty. Contract text read by B. `check-final-c5-group-terms-1795056733011-4080952.log` |
| regression | `akrogon run-check --name final-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | 0, 138 pass, 0 fail. `check-final-ia-spine-1795056753573-4081105.log` |
| regression | `akrogon run-check --name final-typecheck -- bun run hooks:typecheck` | 0. `check-final-typecheck-1795056761522-4095047.log` |
| checks | `akrogon verify` | `verify cheap: 0 check-cheap-1795056788356-4096429.log`, `verify leaf 4bf7f2068...: green`, wall 25s |

## Deliberate breaks

Each break was a working-tree edit on `97444fb6c`, run once, and then discarded with `git checkout`.

| Break | Edit | Result |
|---|---|---|
| near-me ban removed | `bannedWord` list `['near me', ...cities]` → `[...cities]` | omk-c1 3 fail. `check-break-near-me-1795056631824-4044798.log` |
| first office instead of sum | main keyword sort by `groupVolume(volumes, codes[0]!, ·)` | omk-c1 1 fail (hand groups). `check-break-first-office-1795056648474-4050550.log` |
| pin dropped on write-back | `pinHeadTerms` returns `{pins}` only | omk-c2 1 fail. `check-break-pin-dropped-1795056649139-4051178.log` |
| `/` cell on one office city | `landings > 1` → `landings > 0` | omk-c4 1 fail (one-city case). `check-break-home-one-city-1795056649607-4051665.log` |

The first try at the first-office break, `check-break-first-office-1795056632494-4045045.log`, used an undefined name and failed with a `ReferenceError`. It is not evidence and was rerun as above.

## Removals and test changes

No check, gate or test was removed. No planned test was edited during implement. Fixture changes carry `Test-Change:` trailers in `bc0800c42`, `97444fb6c` and `4bf7f2068`.

## Known limitations

- D7: a targeted run never recomputes `main_keywords`. A full run does.
- N1: when a region has volume, `homepage.term` is the region phrase, so office landing cells read "<region phrase> <city>". market-region-pick owns the fix.
- D12: no stage 2 re-record. The SKILL.md and subroutine lines this leaf adds are on the overrides and halt paths only. B may judge this.
- Geo service cells are not printed. The model composes them from `main_keywords` and the `geo_cells` areas, as the contract states.

## Unverified criteria

None. Criterion 5 is read by the reviewing seat.
