# Review A: page-plan-carries-identity (check.review, initial, blind)

- Base: `122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea`
- Reviewed head: `d9d6a35dff99915aea8497b8ecd1875f92b48c2f` (worktree clean)
- Inputs read: `akrogon config`, brief.md, design.md, plan.md with Implementation notes IN1-IN3, implementation/report.md, brief-2/3/4.md, ponytail.md, and the whole diff `122ebe5e5...HEAD` (40 files).

## Verification evidence

- The report records `akrogon verify leaf d9d6a35df: green` (exit 0, 31s) on this head, plus `check final-cheap: 0` (`framework:verify:cheap`). It also records green criterion proofs on this head: page-identity 35/35, ia-spine 132/132, map-unit-types, keyword-duplicates, url-rule, keyword-intent, custom-page-registration and wireframe. The head is unchanged since those runs, so I reran no suite.
- My own runs (not kept, for a specific concern):
  - I wrote `generateTraceSeeds('2026-11-19T00:00:00Z')` to `$TMPDIR/trace-seed` and ran `map-unit-types.ts <seeded page-plan.yaml> LOCAL`. It exited 0 and printed 44 pages: `homepage` core-homepage, `services` custom-page, `locations` custom-page, `contact` core-contact, and the 40 `trace-svc*` service pages. `check-keyword-duplicates.ts` on the seeded ia.md exited 0.
  - I ran the base `parseIaRows` (copied from `122ebe5e5`) on the base trace seed's `## Page Inventory` form. It returned `[]`, because every row starts with `|`, so cell 1 is the slug and not a route. At base, Step 4 gave the trace prep no pages.
- Paid or covered operations: none in this pass. The report's paid count is 0, and the trace `main` and the capture drivers were not run. That matches the plan.
- No `AREA.md` is in the diff, so there are no area paths to list.
- Test-Change trailers: every changed old test path in `122ebe5e5..HEAD` has a trailer citing a brief criterion or plan decision. The 9 fixture paths and capture-wireframes.ts are covered by the trailer-only commit ef31d1fc5. The deleted keyword-duplicates schema-spine case cites criterion 4 (the flat form is refused). That is a real source the old expectation contradicts.

## Criteria

1. C1 holds. I read stampPlan, pageIdentities and the stamped recordings. The README Stage 4 exception, the five re-cut copies, pci-c1 and the ia-spine suite are all green per the report.
2. C2 holds. `identityProblems` runs inside `checkPagePlan` and compares all five keys, absent included. Its message names `stamp-page-plan.ts`. The pci-c2 deliberate break is recorded.
3. C3 holds as tested. plan-units and map-unit-types read only plan fields. No skill module outside arch-create-ia imports `parseIaRows`: my grep finds only tests and harness. Tests and the trace now use the tree plus a stamped plan. F1 below is a defect in the trace's new seed.
4. C4 holds. `parseIaRows` refuses `## Page Inventory` and a missing `## Page Hierarchy`, naming the tree form. An empty prefix is a root only inside that section.
5. C5 holds, read by me.
   - page-planner.md declares `page_plan_path` in the website variant and the Input table. Step 1 reads `name/route/type/page_type/keyword` from the plan entries, and Step 2 classifies on `page_type`.
   - The compositions SKILL declares the input. The 3 blueprints pass `/.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml`, which is the `skill-dependencies.yaml:267` pattern.
6. C6 holds, read by me.
   - The SKILL has a BLOCKING Page Identity Stamp on every route, run before the Page Plan Check.
   - site-tree-diagram.md step 4 forbids the model from writing the five keys.
   - contracts.md Page Plan lists the five keys as stamped and drops the flat form.

Docs for the changed behavior I opened: arch-create-ia SKILL.md, kit/contracts.md, site-tree-diagram.md, extract-unit-specs.md Step 4, plan-units.md Step 2, compositions page-planner.md and SKILL.md. Each states the new behavior, and every path they name exists. N1 and N2 are the leftovers.

Design exclusions (borrows, keyword cell rules, per-template chrome, #707): none is touched.

## Fixes

### F1. The trace seed now maps 44 write units, but the trace asserts 40 spec files

- **Source:** the batch-lane trace driver `.claude/workflow/scripts/run-batch-lane-trace.ts` (a real integration, run by the operator). Its prep session runs write-content `extract-unit-specs.md` Step 4, which runs `map-unit-types.ts <page_plan_path>` and says "Use each entry's `unit_id`, `unit_type`, `output_relpath` and `route` verbatim in the spec". Step 5 writes one spec per entry.
- **Trace:**
  - `generateTraceSeeds` (`run-batch-lane-trace.ts:221-259`) now seeds a tree and a plan with `/`, `/services`, `/locations` and `/contact` besides the 40 units. Every one of them maps: core-homepage, custom-page, custom-page and core-contact (my run above).
  - At base, the same Step 4 returned `pages: []` for the flat seed.
  - The trace then fails unless the spec count equals the unit count: `if (specFiles.length !== seeds.unitIds.length) fail('expected 40 unit spec files, found ...')` (`:656`).
  - The seeded objective still says "All units are service-page units under route /services/<unit_id>" (`:309`).
- **Consequence today:** the next trace run gets 4 extra mapped units from its own seed. It either fails at `:656` after a paid prep session, or the prep model has to ignore its Step 4 output.
- **Criterion hit:** C3 ("the tests and the trace script that fed flat IAs now use the tree plus a stamped plan"). The migration must keep the trace's own count contract. The pci-c3 case (`page-identity.test.ts:312`) checks only that each trace unit maps to service-page, not that nothing else maps, so it misses this.
- **Repair (B, product file):**
  - Seed the plan with the trace units only: `routes: unitIds.map((id) => ({ route: '/services/' + id }))`. The tree keeps its parent rows, so `tree_parent: /services` still stamps.
  - Proof: `map-unit-types.ts` on the seeded plan prints exactly the 40 unit ids, and pci-c3 stays green.
  - A case that would catch extra pages is an addition to the existing pci-c3 case on its existing helpers, so it goes to A if B judges it needed.

## Nits

- **N1.** `arch-create-wireframe/subroutines/prep/plan-units.md:13` still declares `ia_path` as an input, though the plan-units script no longer takes it.
  - Deferred because the input is harmless and removing it is outside the brief's paths.
  - Evidence that would promote it: a handoff validator refusing a run for a missing `ia_path` that nothing reads.
- **N2.** design-create-mockup `subroutines/prep/page-planner.md:76` and `subroutines/phases/whole-skill-page-mockups.md:103` still read "IA Page Inventory" page types and template assignments from `ia_path`. Plan Q1's list of prose readers that stay on `ia_path` does not name them.
  - Deferred because the tree keeps the TYPE and pageType columns, and check-page-plan proves the plan equals them, so their values stay correct. They are also outside the C5 paths.
  - Evidence that would promote it: a mockup run that looks for a literal `## Page Inventory` section and halts or misreads.
- **N3.** url-rule.test.ts `nestedUnder` still reads tree prefixes, where D12 said "Its tree nesting reads `tree_parent`". keyword-duplicates' refusal case swaps the heading instead of D12's tree-plus-inventory form.
  - Deferred because both are test-form differences and the criterion outcomes are proven elsewhere (pci-c3, pci-c4).
  - Evidence that would promote it: a has_child_pages regression the prefix read hides.
- **N4.** `identityProblems` looks entries up with ia-plan's own `routeKey`, while `pageIdentities` uses the shared `_shared/scripts/route-key.ts`.
  - Deferred because they differ only for a slash-only route spelling no recorded IA uses.
  - Evidence that would promote it: an IA route spelling where the two keys diverge.
- **N5.** The model-facing printed commands in plan-units.md, extract-unit-specs.md Step 4 and page-planner.md make the recorded 01-prep and composition sessions formally stale (plan N2/N3).
  - Deferred because the replays run the scripts, and the plan bars a paid re-record.
  - Evidence that would promote it: a replay test that reads the session prompt text.
- **N6.** The U1 worker ran a read-only `git stash list` once, against the brief's "never run any `git stash` subcommand".
  - Deferred because it read only and changed nothing.
  - Evidence that would promote it: any stash entry created or dropped by a leaf seat.

## Operator actions

None.

## Verdict

fix (F1)
