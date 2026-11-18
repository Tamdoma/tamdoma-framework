# Rebuttal D: single-source-contracts merged map

Slot D, 2026-11-18, head `d96cde15e4`. Disagreements only. Paths are relative to the framework root.

## R1. F8, "all 25 including `target` and `mode: codebase`" (C) leads to a worse pick

The 11 extra variants are not proven dead by the evidence that proves the 14.

- The 14 are dead because the validator rejects the field: `validate-handoff-schema.ts:1069-1076` (`handoff-subroutines-removed`, `inputs-subroutines-removed`). No such rejection exists for `target` or `mode`. `grep -n "inputs-.*-removed" validate-handoff-schema.ts` returns only `:1076`.
- The matcher reads `inputs[key]` before `handoff[key]` (`validate-handoff-schema.ts:691-696`). The merged line "`mode` resolves to `handoff.mode`" holds only when `inputs.mode` is absent. Nothing rejects `inputs.mode: codebase`.
- The 9 `target` variants in `dev-lens-connector/SKILL.md:18-114` have a live reader. Startup step 4 at `:179` tells the model to "Resolve the per-target required inputs listed in frontmatter for every target that will run". Deleting them removes the list that step reads.

Pick: the leaf deletes the 14 `subroutines` variants only (lock 6a: each is reproduced dead at head). The `target` and `mode: codebase` variants go to `/seed-issue` as unverified intake. This also removes the `codebase_path` pitfall from this leaf.

## R2. F4, babel reader `loadSectionShapeContract` (A,E) is the worse reading method

- `section-contract.js:11-12` requires `@babel/parser` and `@babel/traverse`. The fidelity script declares "(no deps)" at `verify-mockup-fidelity.js:2` and today requires only `fs`, `path` and a sibling file (`:15-17`).
- A consumer without installed packages fails on such imports: `LESSONS.md:123` (2026-09-29, bare consumer, `js-yaml`).
- The `require` route needs no package. D ran it from a folder outside the repo:
  `bun -e "const c=require('<root>/.claude/skills/_shared/schemas/section-shape-contract.ts'); console.log(c.SECTION_SHAPE_VOCABULARY.map(e=>e.role).join(','))"` printed all 13 roles ending in `hero`, exit 0. This closes the low-confidence item in map-D.
- On B's lookup-object variant: `'toString' in SECTION_SHAPE_BY_ROLE` is `true` (same run). Membership must use the role array or `Object.hasOwn`, never `in`.

Pick stays C,D: `require` by `__dirname` path.

## R3. F2, B's option is missing a material fact

"Leave machine-written client values out" cannot be applied evenly. `EMDASH_TOKEN` is machine-written (`setup-claim.playwright.ts:287`) and is also read through `resolveSecret("EMDASH_TOKEN")` at `run-acceptance.ts:80`, `verify-client-acceptance.ts:44`, `:131` and `content-update.ts:297`. The verifier's `resolveSecret` collector forces its `.env.example` row. B's option would leave one of two values written by the same call (`setup-claim.playwright.ts:286-289`) listed and the other not. The pick A,C,D,E keeps the pair together.

C's `registerSecret` addition is a new redaction behaviour, not a copy fix. No seed reports a leak, and `EMDASH_TOKEN` is not registered in `dev-build-emdash/scripts` either (`grep registerSecret(` shows only `clientId` and `clientSecret`, `launch-core.ts:493-494`, `:510-511`, `:680-681`). It belongs in `/seed-issue`, not in this leaf.

## R4. F3, C's "complete five-group line" misreads the how-to rule

The how-to that dataforseo-integration kept is how to get the value. That is `.env.example:63-64` ("issued via the partner bootstrap chain in integrations/lens/README.md"). Line `:65` is a consumer list. It tells the operator nothing they must do, and it is the line that drifted. Keeping it in any form keeps a third copy beside `integrations/lens/README.md:42` and `dev-lens-connector/subroutines/connectors/provision.md:32`. Pick stays A,B,D,E.

## R5. F9, keeping `key outputs` (B) leaves half the mechanism

`key outputs` has the same state as `key inputs`: no reader (`scan-skill-shape.ts:377-425` reads only `id`) and no source it is checked against. The seed's own row shows it is not maintained: `arch-create-analytics-config/SKILL.md:213` puts the outputs `fetched_docs, fetch_errors` in the inputs cell and `--` in the outputs cell, while `subroutines/api/fetch-docs.md:8-17` declares three outputs. Cutting one column and keeping the other leaves the same producers (`_template/SKILL.md:182`, the kit templates, `skill-table.md`) writing unread cells. Pick stays A,C,D: both columns.

## R6. Line 18 misattributes figures to D

"164 of 350 comparable rows omit a required key, 129 name tokens not in `inputs:`" is not D's count. D's scripted figures are 330 comparable rows, 251 differ as sets, and 164 list a name the subroutine does not declare (map-D section 3, marked rough). The two 164s measure opposite directions. Only "143 rows describe subroutines with no `inputs:`" and the 473 row count are D's.

## R7. F10 and line 71, there is no D versus C difference

D did not propose that leaves edit `LESSONS.md`. Map-D K11 says each leaf states in its done-criteria that the mechanism is gone, "so the next `learn-issues` run retires the line". That is the same owner C names. The entry under "Points where slots differ" should be dropped.

## R8. F6, E's test extension stays refused, and D moves toward B

- `_template/SKILL.md` frontmatter does not parse (`context-paging-walk.test.ts:164`) and its `unit_execution` block is commented out (`_template/SKILL.md:129-137`). Extending `unit-execution-lanes.test.ts` to templates needs a text scraper for one lesson-mined seed. Lock 3a refuses that.
- C found a third copy in `whole-skill-default.md:378-381`. Fixing values in three places is a sync of three copies. B's option (replace the concrete pairs with a pointer to a live skill that `unit-execution-lanes.test.ts` already checks, for example `arch-create-wireframe/SKILL.md:137`) removes the copies. D withdraws "fix the patterns only" and backs B, applied to all three surfaces.

## R9. F5, D withdraws `invoke-contract.md` as the home

`handoff-drafting.md` already has a `## Resolver Command` section and is the file read for invoke-contract Step 2 (`handoff-drafting.md:5`, `:9`). `invoke-contract.md` is being edited by two leaves in merge (merged line 14). D joins A,B,C.

C's "make the reader name `<json-file>` on inline JSON" adds an error path for a mistake that the corrected docs stop teaching. The existing ENOENT already names the bad argument. Not needed.

## R10. Line 60, "No real dependency anywhere (A,B,C,D,E)"

D listed order constraints, all from file overlap: `doc-pointers` before `catalog-columns` (both edit `_template/SKILL.md` and the kit), and `catalog-columns` after `redirect-rebuild-route` and `dead-variants`. One of these is harder than an overlap: `dev-build-astro/SKILL.md` sits at 498 of 500 lines (merged line 52). `dead-variants` removes about 35 lines there, so landing it before any leaf that adds lines to that file avoids a size-gate failure. The door should record that order.
