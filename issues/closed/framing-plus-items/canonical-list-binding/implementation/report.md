# Implementation report — canonical-list-binding

- Base: `bc8ea67550` (origin/main at pass start)
- Committed head: `f2dd82946725586c4bd026abb9d507ca58a39f0b`
- Refresh: fetched `origin/main` = `bc8ea67550`; the leaf branch already sat on it, so no rebase movement and no proof rerun owed.
- Mode: delegated (`implement: subagents`), wave 1 = U1+U2 in parallel, wave 2 = U3.

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/skills/_shared/libraries/binding-resolution/index.js` | U1: `propBinding` gains the `{ projection: '<name>' }` kind after both ref branches and before literal; `resolvePropValue` returns the empty triple for projections (D1) |
| `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts` | U2, NEW: `normalizeRoute` (verbatim move), `buildOfficeTownList`, `PROJECTION_BUILDERS`, `PlanRouteEntry` (D2, D4) |
| `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` | U2: `DeriveContext` gains optional `check`/`pagePlan`/`pageRoute`; phase-0 projection classification with the four refusals; write-mode built-items write in binding.props order; `shownErrors` check-mode coverage skip (D2, D5) |
| `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` | U3: `--page-plan` parsing and validation (`INVALID_INPUT` on missing/unparseable/no-routes-array); `normalizeRoute` imported from projections.ts; derive context population; cast extension (D3, D7) |
| `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` | U3: `--page-plan` accepted and forwarded to every extractor spawn when bound (D3) |
| `.claude/skills/dev-build-astro/scripts/build-entry.ts` | U3: `--page-plan` accepted and forwarded to the website-lane derivation when bound (D3) |
| `.claude/hooks/tests/projection-builder.test.ts` | First test exception: import specifier corrected (`../../.claude/skills/...` resolved to a nonexistent nested path — planner error caught by the U2 worker before verification; committed separately as `216e21646` with `Test-Change` trailer, no expectation changed) |

## Worker returns (folded)

- **U1** (`b6068a3e7e`, cherry-picked as `e518c4f92e`): 5 insertions/1 deletion in the parser; probe output matched all six expected lines (`check u1-parser-probe: 0`, log in this folder). Full return in `u1-worker-report.md`.
- **U2** (`f75739b831`, cherry-picked as `4629f07b96`): builder test 6 pass/0 fail/911 expects; derive probe exit 0 with all 8 expected lines (`check u2-derive-probe: 0`). Noted behavior: `PROJECTION_ROUTE_UNMATCHED` also fires when `pageRoute` is undefined in write mode — consistent with the criterion (an absent route cannot match a geo entry). Full return in `u2-report.md`.
- **U3** (`f0c354d109`, cherry-picked as `f2dd829467`): extraction tests 17/17, criterion-4 build-entry test pass, typecheck exit 0. Full return in `report-u3.md`.
- One mismatch return: U2 reported the planned test's unresolvable import specifier; corrected by A under the first test exception (see changed-files table).

No paid or live stages: no budget lines. No env blockers (`env_names: []`).

## Proof results

| Proof | Command | Commit | Result |
|---|---|---|---|
| Red evidence (pre-implementation) | `projection-builder` / `projection-extraction` / `page-data-build-entry` tests | `2d98f6fb4c` | Red as captured in `check-plan-red-*.log` (builder: module not found; extraction: 9 fail; build-entry: literal object not built) |
| Criteria 1–3 (builder + extraction) | `akrogon run-check --name final-criteria-123 -- bun test ./.claude/hooks/tests/projection-builder.test.ts ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000` | `f2dd829467` | `check final-criteria-123: 0` — 17 pass, 0 fail, 960 expects (all four criteria plus every refusal case) |
| Criterion 4 (build-entry end to end) | `akrogon run-check --name final-criterion-4 -- bun test ./.claude/hooks/tests/page-data-build-entry.test.ts --timeout 280000` | `f2dd829467` | `check final-criterion-4: 0` — 18 pass, 0 fail in the whole file (the filtered criterion-4-only run also passed in the U3 worktree, `check u3-build-entry: 0`) |
| Regression: extractor suites | `akrogon run-check --name regression-extract-family -- bun run test:extract-template-family` | `f2dd829467` | `check regression-extract-family: 0` — 54 pass, 0 fail, 5386 expects |
| Regression: composition spine | `akrogon run-check --name regression-composition-spine -- bun test ./.claude/hooks/tests/composition-spine.test.ts` | `f2dd829467` | `check regression-composition-spine: 0` — 105 pass, 0 fail |
| Regression: check-extracted-entries | `akrogon run-check --name regression-check-extracted -- bun run test:check-extracted-entries` | `f2dd829467` | `check regression-check-extracted: 0` — fixtures verified |
| Cheap checks | `akrogon run-check --name framework-verify-cheap -- bun run framework:verify:cheap` | `f2dd829467` | `check framework-verify-cheap: 0` — lint, typechecks, validators, scan and the cheap test suites all pass |
| `akrogon verify` (leaf receipt) | `akrogon verify` in the leaf worktree | `f2dd829467` | `verify leaf f2dd82946725586c4bd026abb9d507ca58a39f0b: green` — setup 0, cheap 0 |

Proof ordering note: targeted and regression runs above landed on the same head `f2dd829467` that `akrogon verify` passed on; the refresh moved nothing, so no result is carried over from an older head.

## Criterion linkage

- Criterion 1 (geo_area town lists over the buffalo plan): `projection-builder.test.ts` describe "criterion 1" — green in `check final-criteria-123`.
- Criterion 2 (geo_service exclusion parity): `projection-builder.test.ts` describe "criterion 2" — green in `check final-criteria-123`.
- Criterion 3 (writer text plus built items; refusal matrix in both modes): `projection-extraction.test.ts` describes "criterion 3 pass" / "criterion 3 refusals in write mode" / "criterion 3 refusals in check mode" — green in `check final-criteria-123`.
- Criterion 4 (build-entry end-to-end service and drains pages, `[{Rye}]`): `page-data-build-entry.test.ts` describe "criterion 4" — green in `check final-criterion-4`.
- Criterion 5 (independently editable authority, no derivation copies): satisfied by construction — title/href copy the plan's verbatim strings inside the builder (`projections.ts` `buildOfficeTownList`), composition/blueprint text untouched (diff contains no composition or kit files), verified by inspection of the landed diff across all three unit commits.

## Known limitations

- `DeriveContext.check`/`pagePlan`/`pageRoute` are optional fields populated only by the extractor; direct library consumers that skip them get the write-mode-only refusals as designed (check mode is an extractor-level construct today).
- `PROJECTION_ROUTE_UNMATCHED` fires in write mode when the page carries no route at all (absent route reads as unmatchable) — within the criterion's letter, which only requires naming page, section and prop for non-matches.
- Parser comment names the writer for context that is really the derivation; cosmetic only.
- Dead defensive arm in derive.ts: the `parsed.kind === 'projection'` branch in the non-projection path is unreachable because projection shapes are intercepted on the raw value first; it preserves consistency if the interception order ever changes. Left as-is rather than widening the diff.

## Unverified criteria

None. All four numbered criteria plus criterion 5 verified as above.

## Corrected proof commands / red-retry judgments

None — no red result needed a retry or known-red judgment in this pass; the only pre-green reds were the planned red-first state.

## check.fix repair round 1 (2026-11-25)

Reviewed head before repair: `f2dd82946725586c4bd026abb9d507ca58a39f0b` on base `bc8ea67550`. Refresh: main advanced to `9fc908d221` (the h1-from-seo-plan leaf landed, renaming `--meta-lookup` to `--meta-mapping` across the same three scripts); the branch rebased with conflicts in `page-data-build-entry.test.ts`, `derive.ts` (`DeriveContext` fields), and all three scripts — resolved keeping both sides, preserving the h1 changes as review-B instructed. Rebased head after repair: `ff008d31181890460144ee0f0c569ae8edc12e91` on base `9fc908d221`.

### F1 — inherited projection keys pass the registry lookup

- Red first: `check fix-red-extraction: 1` — the two new inherited-key cases (write and check mode) fail on the rebased head; all 11 pre-existing cases pass unchanged.
- Repair (`ff008d311`): the `PROJECTION_BUILDERS` lookup in derive.ts reads own keys only (`hasOwnProperty`); one comment names why.
- Green: `check fix-green-extraction: 0` — 13/13 pass; final head rerun `check fix-final-criteria-123: 0` (19 pass across both files).

### F2 — relative `--page-plan` resolves against the child derivation cwd

- Red first: `check fix-red-build-entry: 1` — criterion 4 with the invocation moved to the fixture workspace and the plan passed as the relative `page-plan.yaml` fails with `HALT: INVALID_INPUT: --page-plan file not found: page-plan.yaml`, reproducing B's probe output exactly.
- Repair (`ff008d311`): `build-entry.ts` resolves the plan path against the entry's invocation directory before forwarding it to the derivation step.
- Green: `check fix-green-build-entry: 0`; final head rerun `check fix-final-criterion-4: 0` — 23/23 pass in the whole file (including the inherited h1 suite), 107 expects, ~25s wall time.

### Regression test commits

- `6d6f02e74d` — the two red-first regression cases with `Test-Change` trailers (B's cited sources: `check-b-projection-name-cli-*.log` and `check-b-workspace-plan-cli-*.log`).

### Round-end verification

- `akrogon verify` receipt: `verify leaf ff008d31181890460144ee0f0c569ae8edc12e91: green` — setup 0, cheap 0 on the committed head.
- No Nits repaired (none required work); A's three review Nits stand as recorded.
