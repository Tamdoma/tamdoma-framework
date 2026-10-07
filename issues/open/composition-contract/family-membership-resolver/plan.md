# Plan: family-membership-resolver

No debate (`debate: no`); synthesis is direct from brief and design. Both sibling leaves that could supply readers (agent-content-extraction, candidate-binding-check) are still open, so this leaf rewires `extract-template-family.ts` itself and creates the spine test.

## Decisions

- D1: One resolver module at `.claude/skills/_shared/scripts/family-membership.ts`. Code readers import it; instruction-file readers call it as a CLI: `bun family-membership.ts check --compositions <dir> --writer-manifest <file> --secondary <file>`.
- D2: Interface per design: `resolveFamilies({ customCompositions, templateCompositions, secondaryUnitIds, writerManifest }) -> { families: Record<familyId, unitId[]>, custom: unitId[], secondary: unitId[] } | AssignmentError[]`. Template `pages[]` lists writer `units[].unit_id` (the join key); route and source path come from the writer manifest unit.
- D3: The explicit SECONDARY list is passed in as a file of unit IDs (`--secondary`), sourced at composition finalize from `ia_pages` SECONDARY rows and at extraction batching from the planner's `secondary_pages.pages`. A census unit absent from all three assignments is `UNASSIGNED_PAGE`, never inferred SECONDARY.
- D4: Named assignment errors, each routed to a producer: `FAMILY_MEMBER_NO_WRITER_PAGE` (composer), `UNASSIGNED_PAGE` (planner), `UNIT_NO_ARTIFACT_NO_ASSIGNMENT` (producer by unit kind), `PAGE_IN_TWO_FAMILIES` (composer), `CUSTOM_AND_FAMILY` (composer), `DUPLICATE_UNIT_ID` (writer), `DUPLICATE_ROUTE` (writer), `EMPTY_FAMILY` (composer). Generated status pages (404, thank-you, form-error) are excluded from the census via their finalize producer record; a writer-authored 404 is just an unassigned census unit.
- D5: Planner handoff shape per design: template manifest unit gains `members: { unit_id, route, source_ref }[]` beside `content_files` (kept at 2-3 shape samples). `design-compose-batch` SKILL.md `batch.reads.create` gains `members`. `fit` counts members automatically because they live in `work.items` serialized by `batchHandoffJson`; criterion 3's named refusal comes from the existing `reason=` contract.
- D6: Spine test at `.claude/hooks/tests/composition-spine.test.ts` with committed fixtures under `.claude/hooks/tests/fixtures/composition-spine/` and recordings under `fixtures/composition-spine/recordings/` (meta.json + transcript/output per `context-delivery-recordings.test.ts` convention). Stage 1 replays the recorded page-planner output (manifest + `_batch-assignments`); stage 4 runs the real resolver CLI on the fixture census. Other stages get labelled stand-ins.
- D7: Recordings use `launchSkillSession` with `skipPermissions: false`, consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` (gitignored registered-checkout copy; the fixture pack is materialized into it at record time), child model Sonnet 5.5 (tier-checked via `checkChildTier`; Haiku fails). Recording meta carries source, revision, date, capture command. Never hand-patched. Stage 2 is re-recorded (real writer+composer output) because this leaf changes composer instructions.
- D8: `extract-template-family.ts` `discoverPages` switches from `page_type` frontmatter matching to resolver member unit IDs (`--members <json>` input from the resolver, or resolver call inside `main`). Folder names, `page_type`, IA pageType and data files never decide membership anywhere.
- D9: Fixture family pack lives at `.claude/hooks/tests/fixtures/composition-spine/`: a family with 5+ members (larger than the 2-3 shape samples), a Stopsol-shaped decoy (custom page whose writer `page_type` equals a family type), one SECONDARY unit, one generated-404 producer record, plus a negative-case variant per criterion-5 failure and an oversized variant for criterion 3.

## Read first

- `.claude/skills/_shared/scripts/batch-lane.ts` (fit/create contract, `reason=` lines), `batch-size-fit.ts` (`fitSlot`, `createBatchItems`, `batchHandoffJson`), `check-batch-reads.ts` (reads-key contract)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`, `SessionRecord`)
- `.claude/hooks/tests/context-delivery-recordings.test.ts` (recording fixture convention)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`discoverPages` :526-579 to rewire)
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (`template_types` :97-105, `content_files` :171, manifest/_batch-assignments :117-175)
- `.claude/skills/design-compose-batch/SKILL.md` (`batch.reads` :22-24)
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` (Step 5 example :184-220, `content_files` sample reads :52,64,124)
- `.claude/skills/design-create-compositions/kit/contracts.md` (:167-173 `pages` field), `subroutines/finalize/composition-validator.md` (:59-65,204-207, `ia_pages` input :16)
- `.claude/skills/write-content/kit/contracts.md` (:65-68,368-375 writer `units[]`)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (:81-89,132-147), `subroutines/prep/compute-batch-assignments.md` (:51), `subroutines/finalize/coverage.md` (:55,68-74), `subroutines/phases/page-assembly.md` (:129-136,308-313), `subroutines/phases/whole-skill-default.md` (:356-370,550-557,896-897)
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (:80-104), `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (:187-197,797-809,1008-1029), `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (:170-182,410-421)

## Waves

### Wave 1 (3 units, disjoint paths)

- U1 resolver: `family-membership.ts` (module + `check` CLI with named errors per D4), spine fixture pack (D9), resolver unit test `.claude/hooks/tests/family-resolver.test.ts` covering criteria 3-9 cases. Owns: `_shared/scripts/family-membership.ts`, `hooks/tests/family-resolver.test.ts`, `hooks/tests/fixtures/composition-spine/**`.
- U2 planner handoff + contract docs: `page-planner.md` (members in `template_types`, manifest `units[].members`, `_batch-assignments` unchanged shape, fit instruction note that members enlarge context), `design-compose-batch/SKILL.md` (`reads.create` gains `members`), `template-composition.md` (Step 5 example gains `pages[]`; Steps 1/3.5 keep samples-only reads), `design-create-compositions/kit/contracts.md` (`pages` already listed as required — verify semantics say writer `unit_id`), `composition-validator.md` (complete-assignment gate via resolver CLI, `ia_pages` SECONDARY → `--secondary`), `design-create-compositions/SKILL.md` Step 5 mentions the assignment check.
- U3 markdown reader rewires: `compute-content-batch-assignments.md` (Step 1 classification from resolver output, `script_families` keyed on resolver families), `dev-build-astro/subroutines/prep/compute-batch-assignments.md` (:51 resolver run before assembly enumeration), `coverage.md` (coverage scope = resolved members), `page-assembly.md` (file strategy + `getStaticPaths` from resolved member list), `whole-skill-default.md` (dev-build-astro; manifest census read stays, membership resolution replaces `page_type` classification).

### Wave 2 (2 units; both need U1's resolver)

- U4 code reader rewires: `extract-template-family.ts` (D8), `verify-composition-rules-fixtures.js`, `verify-composition-coverage.js`, `composition-checks.js` — each takes members from the resolver instead of `page_type`/folder/data-file scans; update their fixture runners so stale family files (criterion 7) are ignored.
- U5 spine test: `composition-spine.test.ts` with stages 1 and 4 real and stages 2-3,5-12 labelled stand-ins; stage 4 runs the resolver CLI on the fixture census; stage 1 asserts recorded manifest `members` + `pages[]` completeness (reads committed recording; U6 supplies it).

### Wave 3 (1 unit; needs U1 fixtures, U2 instructions, U5 test)

- U6 recordings + live evidence: materialize fixture pack into `.temp/proof-34b/consumer`, run real page-planner via `launchSkillSession` (skipPermissions:false, Sonnet 5.5) through `batch-lane.ts fit`, run real design-compose-batch, tier-check via `checkChildTier`, commit recordings + meta (source, revision, date, capture command) under `fixtures/composition-spine/recordings/`; re-record stage 2 (writer+composer output); capture the oversized-fit refusal evidence for criterion 3.

## Doc checklist

- design-compose-batch/SKILL.md — `reads.create` gains `members` (U2)
- design-create-compositions/SKILL.md — Step 5 names the assignment check; verify no prose still teaches `page_type` membership (U2)
- design-create-compositions `kit/contracts.md`, `page-planner.md`, `template-composition.md`, `composition-validator.md` (U2)
- dev-build-astro `compute-content-batch-assignments.md`, `compute-batch-assignments.md`, `coverage.md`, `page-assembly.md`, `whole-skill-default.md` (U3); grep `dev-build-astro/SKILL.md` and `kit/contracts.md` for membership/page_type claims and fix any stale claim in scope (U3)
- write-content `kit/contracts.md` — read only
- No human doc, `.claude/README.md`, or AREA.md change required beyond the SKILL/subroutine docs above.

## Done-criteria → proof

| # | Proof | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `composition-validator` assignment gate + stage-1 spine replay asserting manifest `members` and composer `pages[]` completeness; `bun test --isolate ./.claude/hooks/tests` | silent member drop, planner handoff regression | minutes (replay) | resolver, planner doc, or fixture change |
| 2 | Committed stage-1+2 recordings with meta (capture command, revision, Sonnet 5.5 tier check) replayed by `composition-spine.test.ts`; recording dir absent or verdict mismatch fails | hand-written handoff masquerading as planner output | minutes replay; recording itself ~hours once | planner/composer instruction change re-records |
| 3 | `family-resolver.test.ts` oversized fixture through `batch-lane.ts fit` asserting `reason=context-over-limit`/`unit-over-limit` and zero truncation | silent sample-only extraction | seconds | members/batch-format change |
| 4 | `family-resolver.test.ts` Stopsol decoy fixture: decoy lands in `custom`, built from its custom composition | page_type-bleed regression | seconds | resolver or fixture change |
| 5 | `family-resolver.test.ts` one case per named error (D4) asserting error name and routed producer | missed/misrouted assignment failure | seconds | error taxonomy change |
| 6 | SECONDARY fixture passes; missing-composition unit fails `UNASSIGNED_PAGE` | SECONDARY inference creep | seconds | resolver change |
| 7 | Moved-member fixture: old family file absent from resolved set and from `verify-composition-coverage` scope | stale-family double-build/coverage | seconds | resolver or coverage checker change |
| 8 | Reader-consistency test: resolver output equals each code reader's consumed member set on the same fixture | reader divergence (#163) | seconds | any reader rewire |
| 9 | Generated-404 fixture keeps finalize producer; writer-authored 404 without assignment fails | status-page misassignment | seconds | census/producer rule change |
| 10 | `bun run hooks:selftest` runs `composition-spine.test.ts` stages 1+4 | spine regression | minutes | spine fixture/recording change |

Leaf checks: `test` (`bun run hooks:parity && bun run contracts:verify`) and `selftest` (`bun run hooks:selftest`). No `merge_checks` addition beyond the declared `verify`.

## Restart boundaries

- U6 is the slow leaf step: each `launchSkillSession` run (stage 1 planner, stage 2 writer+composer) is one restart boundary; a failed run discards its capture dir and re-runs cleanly.
- Live runs need the consumer checkout at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`; fixture materialization is part of U6, not a prerequisite.

## Gaps / notes

- Conflict resolved per design-wins rule: none found; brief criterion 2 and design agree on the recording path.
- Sibling leaves open: the plan rewires `extract-template-family.ts` now; when agent-content-extraction lands it reads members through this resolver (design scope note).
- `bun install` is required in this worktree before merge checks (per lesson 2026-10-05).
