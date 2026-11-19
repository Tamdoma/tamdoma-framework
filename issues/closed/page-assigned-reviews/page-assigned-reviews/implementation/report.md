# Implementation report: page-assigned-reviews

Slot A, implement, 2026-11-19. Mode: `subagents`, one wave of three units (U1, U2, U3), three workers in parallel.

- Base: `1b553644e` (`AKROGON_BASE`, equals `origin/main` at both refreshes; no refresh moved the branch).
- Test commit: `ba73ef263` (planning).
- Committed head: `14d800fe1`.

## Commits

| Commit | Unit | Worker commit | Summary |
|---|---|---|---|
| `fb87b0021` | U1 | `eddde13ec` | `carry-page-reviews.ts`, prep Step 5d, Step 2.6b, contracts, discovery, data categories, record row shape |
| `98835bee7` | U2 | `51db8e190` | proper-noun scan leaves out carried quotes and reviewers |
| `14d800fe1` | U3 | `fa938b286` | writer-brief § 2 rule, website lane byte-identical line |

Worker worktrees `page-assigned-reviews-u1`, `-u2`, `-u3` were created at `ba73ef263` and removed after each pick.

## Changed files and reasons

- `.claude/skills/write-content/scripts/carry-page-reviews.ts` (new): D1-D5. Parses the record, checks every route label against every spec, replaces `inputs.reviews` with the route's rows or `[]`, writes nothing on a stop.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: D6. Step 5d after 5c, Rewrite Mode item 2 lists 5d, Step 2.6b allows `reviews[]`, local template shows `reviews`.
- `.claude/skills/write-content/kit/contracts.md`: D11. `inputs.reviews` in Required Unit Spec Fields.
- `.claude/skills/_shared/business-data-discovery.md`: D11. Page reviews row, read by the script only.
- `.claude/skills/write-content/SKILL.md`: D11. Data category `customers/google-reviews-by-page`, read by the script only.
- `.claude/skills/admin-add-business-records/SKILL.md`: D11. Row shape and label meanings.
- `.claude/skills/test-verify/scripts/proper-noun-core.ts`: D7, D8. `ProperNounSpec.carried`; carried strings blanked to equal-length spaces, longest first, before the scan.
- `.claude/skills/test-verify/scripts/check-writing-pages.ts`: D7, D9. `readSpec` parses `inputs.reviews` (absent: `[]`; malformed: exit 2); landing index carries `[]`.
- `.claude/skills/write-content/libraries/writer-brief.md`: D10. § 2 review rule.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`: D11. Step 6 keeps carried quotes and reviewers byte-identical.

## Criteria and proof

All proofs ran on `14d800fe1` unless noted.

| Criterion | Proof | Result |
|---|---|---|
| C1 route rows land only on their route, byte for byte; stops; rewrite | `akrogon run-check --name land-u1 -- bun test --isolate ./.claude/hooks/tests/page-reviews-carriage.test.ts` on `fb87b0021` | `check land-u1: 0 .../implementation/check-land-u1-1795053945538-2694882.log`, 7 pass 0 fail. Later commits do not touch the script or test. |
| C2 one-character change turns the test red | temporary edit `quote.replace(".", ",")` in `parseReview`, reverted; same command on `14d800fe1` | `check c2-break-real: 1 .../implementation/check-c2-break-real-1795053970670-2701514.log`, 5 pass 2 fail. Worktree clean after revert. |
| C3 prep, contracts, discovery, categories, row shape | read by the reviewing seat | diffs in `fb87b0021` |
| C4 writer rule on a rendered location worker | `akrogon run-check --name c4-render -- sh -c 'for p in 1..10; do bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 <handoff> --page $p ...'`, handoff `implementation/c4-render-handoff.json` (one `location-page` item) | `check c4-render: 0 .../implementation/check-c4-render-1795053979024-2703002.log`. Line 722 `## Library: libraries/writer-brief.md`, line 740 the review rule, line 796 `## Subroutine: units/location-page`. Read by the reviewing seat. |
| C5 carried text out of the proper-noun scan | `akrogon run-check --name land-u2 -- bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts` on `98835bee7` | `check land-u2: 0 .../implementation/check-land-u2-1795053957424-2695258.log`, 231 pass 0 fail. The deliberate breaks are recorded in `plan.md`. U3 touches neither file. |
| C6 lane keeps carried quotes byte-identical | read by the reviewing seat | `14d800fe1` |
| C7 synthetic fixtures | read by the reviewing seat | `ba73ef263`, test header comments |
| Writer context consumer | `akrogon run-check --name land-u3 -- bun test --isolate ./.claude/hooks/tests/website-writer-context.test.ts` | `check land-u3: 0 .../implementation/check-land-u3-1795053962374-2698963.log`, 27 pass |
| `checks.cheap` | `akrogon verify` on `14d800fe1` | `verify leaf 14d800fe17fa9b007af0734ca23ad4ffb629e353: green`, wall time 24 s (03:06:22 to 03:06:46) |

Worker logs: `check-u1-carriage-1795053914506-2683361.log`, `check-u1-typecheck-1795053879146-2674169.log`, `check-u1-lint-1795053879369-2675839.log`, `check-u2-checker-1795053871974-2673147.log`, `check-u2-spine-1795053882741-2673637.log`, `check-u2-typecheck-1795053896180-2678162.log`, `check-u2-lint-1795053896396-2681213.log`, `check-u3-writer-context-1795053856778-2669407.log`, all exit 0.

## Model-choice reading

As recorded in `plan.md`: whether a writer quotes the right review in the right section is the model's choice. The rule is in writer-brief § 2 and on the C4 render. No test holds an expected writer output.

## Known limitations

- A reviewer string is left out everywhere on the page, so the same reviewer name used elsewhere on that page is not scanned (design point 5).
- A row not written `<1-5> stars` (for example `1 star`) stops Step 5d until the record is fixed.
- A `SPEC_INVALID` stop ends with the same "edit <record> by hand" hint as record errors, although the fix is in the spec.
- A spec file that is not valid YAML throws the shared YAML loader's error, not exit 1.
- A malformed `inputs.reviews` exits 2 in `check-writing-pages.ts`; no test covers that path.
- Buffalo's record must be relabelled to routes in the consumer repo (design consequence, outside this leaf).

## Unverified criteria

- C4's result, a written page quoting a carried review, is shown only by a later real run.
- C3, C6 and C7 are read by the reviewing seat.

## Grants

None used. No paid or live operation.

## check.fix · 2026-11-19 (from red merge)

Input: the `review-B.md` merge findings. There is no `Handed to A` list, so the red merge output is the finding.

- **Rejected run.** Attempt `56a53fcc-ed43-4b84-8bd6-98f3ca0c3a22`, base `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`, head `61dd122e3cabe36185fa17ba4d976ba6e5859b1d`.
  - Recorded command: `akrogon verify --attempt 56a53fcc-...`, exit 1, `implementation/check-verify-1795056850025-3648641.log`.
  - Failing output: `hooks:selftest` reported `child sandbox propagation drift` at `.claude/hooks/tests/check-writing-pages.test.ts:455`.
- **Refresh.** `origin/main` is still `a8cf0aa87`, so the branch did not move. Prior reviewed base and head: `1b553644e` and `8b57b2a5c`, rebased at merge to `a8cf0aa87` and `61dd122e3`. Handed-off base and head: `a8cf0aa87` and `4a1397f42`.
- **Reproducing command:** `bun test --isolate ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`.
  - Red on `61dd122e3`: `check fix-repro-red: 1 .../implementation/check-fix-repro-red-1795056901919-4141545.log`, 5 pass 1 fail. The offender is the carried-review fixture spawn.
- **Repair.** Commit `4a1397f42` changes the fixture setup only. The carried-review CLI fixture's child run now binds `TAMDOMA_TEST_SPEC_ROOT` to its own temporary `.spec`, so the run stays isolated as the hermeticity guard requires. No expectation changed. The `Test-Change:` trailer cites the merge failure.
- **Rerun on `4a1397f42`:**
  - Reproducing command: `check fix-repro-rerun: 0 .../implementation/check-fix-repro-rerun-1795056932964-4181596.log`, 6 pass.
  - C5: `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts` gives `check fix-c5-checker: 0 .../implementation/check-fix-c5-checker-1795056920872-4161148.log`, 44 pass. This ran on the same file content before the commit.
  - C1/C2: `bun test --isolate ./.claude/hooks/tests/page-reviews-carriage.test.ts` gives `check fix-c1-c2-carriage: 0 .../implementation/check-fix-c1-c2-carriage-1795056932459-4180027.log`, 9 pass.
  - The client-voice spine and the C3, C4, C6 and C7 evidence are kept. Their inputs did not change.
- **Consent failure, outside the diff.** `bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` gives `check fix-consent: 0 .../implementation/check-fix-consent-1795056975714-4182312.log`, 16 pass. The merge-time `browser_already_running` did not reproduce.
- **`akrogon verify`:** `verify leaf 4a1397f4256c3d6ffd8d925278ef87fcae7e5809: green`, `.../implementation/check-cheap-1795057018904-52028.log`, wall time 40 s (03:56:20 to 03:57:00).
