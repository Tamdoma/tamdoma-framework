# Review A: child-links-from-the-tree

check.review, slot A, 2026-11-19. Base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`, reviewed head `0be5910486ffdc31d7419c36cc1fc49bbcbe70e6`.

Verdict: `nits`.

## Scope read

- brief.md, design.md, plan.md (D1-D11, C1-C4), implementation/report.md.
- Diff `0b944b0f8...HEAD`: 5 files. Two test files (cases added), `section-patterns.md`, `carry-wireframe-briefs.ts` and `extract-unit-specs.md` Step 5c.
- No `AREA.md` is in the diff. The repo has no `grounding.index`.

## Verification evidence (all on head `0be591048`, no rerun needed)

- C1 and C4 record: `bun test ./.claude/hooks/tests/ia-spine.test.ts` 173 pass, 0 fail (`implementation/check-c1-ia-spine-1795063865788-3763294.log`). The `[clt-c1]` and `[clt-c4]` cases ran after the last change to the carry, the pattern row and the hand-set helpers.
- C2: `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` 3 pass (`implementation/check-c2-extract-1795063866356-3774438.log`).
- C3: the nav-closure tests pass, 2 pass (`implementation/check-c3-nav-closure-1795063866773-3774590.log`). `verification-gates.json` still holds `nav-closure` with `blocking: true` on routes `default`, `build-verify` and `page-assembly-finalize`, and is unchanged in the diff. The diff adds no gate script.
- checks: `akrogon verify` green on `0be591048`.
- Sibling readers of Step 5c: 360 pass (`implementation/check-siblings-extract-unit-specs-1795063921170-3787863.log`).
- Red-first and break evidence: plan.md C1, C2 and C4 tables, one break per run. On the rebased base the cases stayed red for the planned cause (`implementation/check-rebased-red-clt-1795063772869-3753151.log`).
- Count audit: no grant, no paid or live launch. The `check-*.log` files match the commands in plan.md and the report.

## Against plan and brief

- D1: the row is one line with no `|`. It is placed before `## Footer`. It holds the row source, the table form with a header row, the `plb`, `sab` and absent heading rules, the `rel: parent` heading and operator-only entry.
- D2: `readStampedPlan` adds no refusal in practice. `plan-units.ts:25` and `map-unit-types.ts:104` already read the stamped plan upstream of carry.
- D3, D4, D5: children come from the whole plan, in plan order. The parent row takes the lock href only when the lock parent is the tree parent. Rows to targets or tagged `child-links` are dropped before adding, so each `to_route` appears once.
- D6: `office_type` is read only from `gbp_landing_page` `offices[]`. The page brief's `office` comes from `plan-units.ts:36` `officeOf`. That is the entry's `office`, its own `offices[0]`, or its landing parent's office. `check-page-plan` requires that parent to be a landing (`ia-plan.ts:513`), so `OFFICE_UNKNOWN` is a loud refusal on a broken plan, not a reachable silent gap.
- D8: Step 5c names the new rows, `office_type` and the three exit codes.
- Docs: no other documented behavior changed. `write-content/kit/contracts.md:96-100` still lists only `{to_route, href, anchor_text}` for a link row (see N2).
- Test-Change trailers: one per changed test file. Both add cases and change no expectation.

## C4 model-choice reading

- The section brief a `child-links` spec carries is the pattern purpose. `[clt-c4]` asserts equality with `sectionPatterns().get('child-links')`. The purpose holds the heading rule for `plb` (may name the office as base, never says customers come to it), `sab` (no place to visit) and absent `office_type`. It also holds the two-column table form and the row source.
- The rendered write-batch worker context (`implementation/check-wb-render-child-links-1795063873947-3775210.log`, handoff `implementation/wb-handoff.json`) still holds the kit ban: "The writer never enumerates child pages (`CANONICAL_SOURCE_VIOLATION` applies at spec level)". Recorded as the brief asks. The carve-out belongs to writers-write-full-unique-pages.
- Unproven, named: the composition binding of `child-links` to role `child-listing`, its render position before the footer, and any writer output.

## Nits

- N1. Route spelling between the tree and the plan. `tree_parent` is the ia.md row route verbatim (`ia-tree.ts:44`). Carry matches it against the spec and plan route verbatim, while `check-page-plan` matches routes through `routeKey` (`ia-plan.ts` `routeProblems`).
  - Concern: if ia.md spells `/x/` and page-plan spells `/x`, a parent gets no child rows, and a childless child refuses `TREE_PARENT_UNKNOWN`.
  - Deferred because `arch-create-ia/kit/contracts.md:72` and `:224` require one spelling for both files, and only a handcrafted input shows it.
  - Promote with a real project whose ia.md and page-plan spell a route differently.
- N2. The writer contract does not list the new fields. `write-content/kit/contracts.md:96-100` shows no `keyword`, `section` or `rel` on a link row, and no `inputs.office_type`.
  - Deferred because the design excludes kit changes (signposts 4a) and the pattern purpose defines the tag.
  - Promote with a writer run on a `child-links` spec that places the tagged rows outside that section or ignores `office_type`.
- N3. A `child-links` entry on the home stem lists every depth-1 tree row, utility pages included.
  - Deferred because the operator enables it per stem, and no real project enables it on home.
  - Promote with a real project's built home page whose child table repeats utility links.

No reusable lesson found in this pass.
