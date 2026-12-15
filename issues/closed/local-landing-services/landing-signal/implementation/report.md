# Implementation report: landing-signal

Base: `190ab94ce2b7e2462dcc703436e0aaf96d3683b3` (origin/main at both refreshes; neither refresh moved the branch, head unchanged by rebase). Committed head: `e2f362b25847f6734c8d7473348951b886f12fe7`.

Commits on the leaf branch over base:

- `e11442dbb2` planner test commit (landing criteria steps, red before implementation; pre-existing at pass start).
- `4bf0ab524f` test correction, own commit with `Test-Change:` trailer (see below).
- `1b27735ad0` implementation and docs.
- `e2f362b258` test census reason file.

## Changed files and reasons

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: `landing` added to `MARK_CLASSES`; `readMarks(file, current, kind)` refuses a `landing` mark with `MARKS_INVALID` naming `<read>#<position>` unless kind is `city` and the read's current pages hold a `city/<city>/<service>` key (D2); `PLAN_ENTRY_SHAPE` gains `landing_services`; new `landingServices(inputs)` bands page-1 landing counts per office service over ok reads with the merge settings, row above `keep_max_shared`, band `landing` at `merge_min_shared` or more else `model` (D3); new `landingProblems` refuses `LANDING_SERVICES_MISMATCH` naming the route per `gbp_landing_page` entry (D5).
- `.claude/skills/arch-create-ia/scripts/plan-pages.ts`: prints `landing_services` on the local route only, like `cells` (D4).
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts`: header code list gains `LANDING_SERVICES_MISMATCH`.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts`: `buildParseList` takes competitor and landing results together in position order under the existing per-side caps, each index entry carrying its real mark (D7); passes report-current pages and report kind to `readMarks` (D2). The stamp script already preserves non-stamped keys, so `landing_services` reaches `readStampedPlan` through the plan entry shape alone (D8).
- `.claude/skills/arch-create-ia/subroutines/detection/competitors.md`: defines `landing`, states the office home read keeps `competitor`, and that a shared rival home page no longer counts toward merges.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` and `.claude/skills/arch-create-ia/kit/contracts.md`: state the IA model writes `landing_services` from the printed rows on each `gbp_landing_page` entry, that its bands share the merge settings, and (local-pages, D6) that an accepted model-band service carries its reason under Handoff Notes Decisions. `contracts.md` gains the `landing_services` plan key row.
- `.claude/skills/arch-create-ia/SKILL.md`: `landing_services` listed among the selection keys, `LANDING_SERVICES_MISMATCH` among the check codes.
- `.claude/test-growth/landing-signal.md`: census reason for the planner's +179 test lines.
- `.claude/hooks/tests/ia-spine.test.ts`: one expectation corrected (below); no other test change by this seat.

## Test correction (exception: one wrong expectation)

Criterion 4's planned expectation listed omitted lines in position order (`#9` before `#10`). The kept helper `omittedOf` (ia-spine.test.ts) sorts matches lexicographically, so `#10` always sorts before `#9` and the planned expectation was unreachable. `build-parse-list` prints omitted lines in position order (confirmed directly: `OMITTED r1 position 9` before `position 10`). Corrected the expectation to the helper's sorted order in commit `4bf0ab524f` with a `Test-Change:` trailer citing the helper and criterion 4. No expectation about which results are kept or omitted changed.

## Proof results

- Criterion 1 (landing rows, bands, page 2 excluded, merges unchanged, no key on other routes): `akrogon run-check --name landing-criteria-head -- bun test ./.claude/hooks/tests/ia-spine.test.ts --timeout=10000 --test-name-pattern landing-c` on `1b27735ad0` — 4 pass, 0 fail. Log: `implementation/check-landing-criteria-head-1797270022157-2378095.log`.
- Criterion 2 (home-read and non-city landing refusal `MARKS_INVALID` naming the mark; accepted on a city service read): same runs — pass. First red run of this pattern on the uncommitted tree (3 pass, c4 order expectation only) at `implementation/check-landing-criteria-1797269806334-2342244.log`.
- Criterion 3 (`LANDING_SERVICES_MISMATCH` for missing landing-band and outside-band services, pass with landing plus model bands, stamped plan carries `landing_services`): same runs — pass.
- Criterion 4 (wireframe parse list holds page-1 and page-2 landing beside competitors, real mark per index entry, combined cap): same runs — pass after the expectation correction above.
- Criterion 5 (wording of competitors.md, local-pages.md, kit/contracts.md): not run by this seat. The reviewing seat reads the three files in the leaf diff against the decision, per plan.md Non-test evidence.
- Full kept suite regression: `akrogon run-check --name ia-spine-full -- bun test ./.claude/hooks/tests/ia-spine.test.ts --timeout=10000` on the same tree content as `1b27735ad0` — 155 pass, 0 fail, 21.18s. Log: `implementation/check-ia-spine-full-1797269898532-2361199.log`. Content unchanged since that run except the census reason file, which no test reads.
- Configured checks: `akrogon verify` on `1b27735ad0` — red, sole failure `check:test-census` (+179 lines, no reason file); log `implementation/check-cheap-1797270037778-2551597.log`. Repaired by the reason file; `akrogon run-check --name test-census -- bun run check:test-census` on `e2f362b258` — `test-census: ok`, log `implementation/check-test-census-1797270066500-2557905.log`. `akrogon verify` on `e2f362b258` — green (`verify leaf e2f362b25847f6734c8d7473348951b886f12fe7: green`, cheap log `implementation/check-cheap-1797270080874-2559184.log`, about 10s). No `merge_checks` run by this seat. No advisory checks configured.

## Known limitations and unverified criteria

- Criterion 5 is unverified by this seat; it is the reviewing seat's reading.
- D1 confirmed with no code change: a read with zero competitor marks is thin, expects no titles, and `title-suggestions.md` already lists it under `none` with reason `no_titles` (plan.md D1).
- No plan.md `## Implementation notes` entry was needed: D1-D8 in plan.md decided every open point, and no locked decision changed.
- No live or paid call ran in this pass. No grants, inputs or env values were consumed.
