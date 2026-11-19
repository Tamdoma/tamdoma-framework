# Implementation report: child-links-from-the-tree

Slot A, implement, 2026-11-19. Serial-solo (plan D11): A implemented both units with no workers.

## Refresh

- Prior base `6e5e7585493288c9f97d6b5825984a6186b0a403`, prior head `2fbcc901fac32306fc0ee1e4a474a55681d8ce7f`.
- New base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d` (origin/main), rebased test commit `22644f77d`. Clean rebase.
- Main added the stamped `borrows` key (`ia-plan.ts`, `plan-units.ts`, scope fixtures). The appended Alden entry in the hand set carries `borrows: /locations/buffalo-ny`. The planned cases stayed red for the same cause on the new base: 7 fail, `OVERRIDE_STALE` (`check-rebased-red-clt-1795063772869-3753151.log`).
- A second fetch before the proofs found origin/main unchanged at `0b944b0f8`.

Final head `0be5910486ffdc31d7419c36cc1fc49bbcbe70e6`.

## Commits

| Commit | Unit | Files |
|---|---|---|
| `22644f77d` | tests (plan) | `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/extract-template-family-spine.test.ts` |
| `301e58d0a` | U1 | `.claude/skills/arch-create-wireframe/libraries/section-patterns.md` |
| `0be591048` | U2 | `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` |

## Changed files and reasons

- `section-patterns.md`: new `## Child Pages` table holding the one-line `child-links` row (D1). It covers the row source, the table form with a header row, the heading rule for `plb`, `sab` and absent `office_type`, the `rel: parent` heading, and operator-only entry.
- `carry-wireframe-briefs.ts`:
  - reads the plan through `readStampedPlan` (D2);
  - writes child rows in plan order from the whole plan, or the tree parent's row tagged `rel: parent` (D3, D4);
  - drops existing rows to those targets or tagged `child-links` (D5);
  - writes `inputs.office_type` from the `gbp_landing_page` `offices[]` entry of the page brief's office (D6);
  - adds the refusals `TREE_PARENT_UNKNOWN` and `OFFICE_UNKNOWN`;
  - documents the row fields in the header comment (D8).

  The lock link is now one typed value (`lockLink`) that the parent row reads its href from. This fixes the temporary build's `skills:typecheck` errors: no `Map.groupBy`, and records typed `YamlRecord[]`.
- `extract-unit-specs.md` Step 5c: one sentence naming the child-links rows and `office_type`, plus the three new exit codes (D8).

No other doc is affected. Changing the purpose text in `section-patterns.md` makes stage 6 formally stale, as the plan records. claims-need-a-record owns the re-record.

## Proofs on head `0be591048`

| Criterion | Command | Result | Log |
|---|---|---|---|
| C1 | `bun test ./.claude/hooks/tests/ia-spine.test.ts` | 173 pass, 0 fail | `check-c1-ia-spine-1795063865788-3763294.log` |
| C2 | `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` | 3 pass, 0 fail | `check-c2-extract-1795063866356-3774438.log` |
| C3 | `bun test ./.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts ./.claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts` | 2 pass, 0 fail | `check-c3-nav-closure-1795063866773-3774590.log` |
| C3 | `git --no-pager diff --stat 0b944b0f8...HEAD` | 5 files: the two test files, `section-patterns.md`, `carry-wireframe-briefs.ts`, `extract-unit-specs.md`. No gate script and no `verification-gates.json` change. | inline |
| C4 record | `[clt-c4]` cases inside the C1 run | pass | as C1 |
| C4 render | `akrogon run-check --name wb-render-child-links -- sh -c "for i in $(seq 1 10); do bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 <leaf>/implementation/wb-handoff.json --page $i \|\| exit 1; done"` | exit 0. The render holds "The writer never enumerates child pages (`CANONICAL_SOURCE_VIOLATION` applies at spec level)" | `check-wb-render-child-links-1795063873947-3775210.log`, handoff `wb-handoff.json` |
| checks | `akrogon verify` | `verify leaf 0be5910486ffdc31d7419c36cc1fc49bbcbe70e6: green`, about 24 s | verify receipt |
| siblings | `bun test` over `build-routes`, `custom-page-registration`, `client-voice-spine`, `blueprint-team-record`, `handoff-resolver`, `website-writer-context` (they read `extract-unit-specs.md`, lesson 2026-11-12) | 360 pass, 0 fail | `check-siblings-extract-unit-specs-1795063921170-3787863.log` |

Intermediate: `clt-`, `wcp-` and `e2e-` cases 15 pass (`check-impl-clt-1795063819183-3759516.log`), and `skills:typecheck` exit 0 (`check-impl-skills-typecheck-1795063824233-3760405.log`), both before the commits.

The condition cases' red evidence comes from plan.synthesis (see plan.md C1 and C4 tables). The product commits follow the test commit.

## For B (C4 model choice)

- Read the `child-links` row in `section-patterns.md` for the heading rule per `office_type`, the table form and the row source.
- Read the render log above. The kit ban still sits beside the section brief, and stays until writers-write-full-unique-pages lands.
- `[clt-c4]` proves the carried `sections.child-links.brief.resolution_brief` equals the pattern purpose, and that `office_type` is `plb`, absent or `sab` as the plan states.

## Known limitations and unverified criteria

- Not proven: the composition binding of `child-links` to role `child-listing`, its render position before the footer, and any writer output (no recorded writer case enables `child-links`).
- No built site was produced, so nav-closure reachability through the new links is not observed on real output.
- No paid or live call. No grant used. No test was changed after planning.
