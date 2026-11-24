# Template files are stems

## Question

Q4 Does a template file that is not a wireframe stem fail a check? (a) one rule in `family-membership.ts check`; (b) a script writes template units from stems (paid page-planner re-record); (c) no check.

### Carries

Seed decision #805. Signposts 3a, 5a. Merge Q4; rebuttals B 5, C 3.

## Findings

- `family-membership.ts` `resolveFamilies` passed all 49 split files, 38 SERVICE-LOCATION; no error code compares a template key to a wireframe stem; Step 2b of `page-planner.md` is prose; family key by file stem already on main (`loadCompositions`, #744) (B, C).
- The geo stem does not remove item-count splits inside service-location families (B, C).

## Taken

A's pick under full autopilot, 2026-11-22: Q4a.

Reason: one comparison with one right answer in a script that already loads both sides catches a repair that bypasses the planner; Q4b changes model-facing planner text and needs a paid re-record for no further catch.

Rejected: Q4b (paid, `fixtures/composition-spine/recordings/page-planner/`), Q4c (A's map lean, withdrawn: the 49-file case stays reachable).

Binding mechanisms: the check reads stems through the shared wireframe reader (`readWireframes`/`joinRoute` in `wireframe.ts`) when given the wireframe root; landing census mode without wireframes keeps today's behaviour; red case is a hand-written `service-location-7.json`.

Dissent: none standing.

## Charting observation 2026-11-22

- Command: read `design-create-compositions/subroutines/prep/page-planner.md` "Write Manifest" and Step 2b; `grep -n wireframe_path` over Buffalo `.spec/workspaces/website/deliverables/design/compositions/buffalo-exterminators/manifest.yaml`; `find .claude/hooks/tests/fixtures -path '*composition*' -name manifest.yaml`. Identity: local operator shell, no credential. Version: framework main 154753429c; Buffalo working tree read only.
- Result: the planner writes `manifest.yaml` into the compositions output dir (`--compositions`), every unit carrying `wireframe_path: <W>/wireframes/<stem>.md` (project-rooted `/.spec/...`); Buffalo's manifest holds 10 template units with it; composition fixtures with a manifest exist (`composition-spine/family/content`, `finalize-inputs/content`, `oversized`, `image-slot-assignment/pack/compositions`). So `family-membership.ts check` can find the wireframe root itself, with no new flag and no change to model-facing prose (`composition-validator.md` keeps its command).
- Cleanup: none. Limits: does not run the new rule; which existing check callers pass a dir holding a manifest whose wireframe root resolves is open for the plan.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md T1 to T4 and leaves-review-C.md template-files-are-stems 1 to 3; both reviewers proposed these, so no further check):
- The rule is: every template's members resolve to one stem, and no two template files hold the same stem. The file-name and `templateType` comparison is dropped; it let a split-stem family pass as two files (B T2, C 1).
- Wireframe root: units' non-null `wireframe_path` of the form `<root>/wireframes/<name>.md`. A manifest whose every `wireframe_path` is `null` keeps today's behaviour; any other path that is not of that form or whose root is unreadable is refused, never skipped (B T1). Landing census mode does not read the manifest (C 2).
- A template member whose census route is `null` or has no brief in the wireframe set is refused naming the route (B T4, C 3).
- The passing case is a hand-built compositions dir with a manifest and a wireframe set; no committed recording reaches the rule (B T3). Only `family-resolver.test.ts` uses `composition-spine/oversized`, for batch-lane fit, not this check (A, 2026-11-22).

Correction 2 2026-11-22 (A's, after final-shape checks ../slots/final-shape-C.md split-gate and final-shape-B.md D6):
- Keep the key rule beside uniqueness (C): a template's key equals its members' one stem, or the type naming `page-planner.md` Step 2b keeps for a template whose members share one stem. With uniqueness, a split stem can no longer pass as two files.
- Units whose non-null `wireframe_path` values give two different roots are refused naming both (B D6).
