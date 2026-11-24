# Design: template-files-are-stems

## Binding decisions, verbatim

### Seed decision #805 (issues/chart/thin-and-geo-templates/forks/seed-805.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) added a thin-state rule to the site's own library notes. That rule becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#805, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Template files are stems (issues/chart/thin-and-geo-templates/forks/split-gate.md)

A's pick under full autopilot, 2026-11-22: Q4a.

Reason: one comparison with one right answer in a script that already loads both sides catches a repair that bypasses the planner; Q4b changes model-facing planner text and needs a paid re-record for no further catch.

Rejected: Q4b (paid, `fixtures/composition-spine/recordings/page-planner/`), Q4c (A's map lean, withdrawn: the 49-file case stays reachable).

Binding mechanisms: the check reads stems through the shared wireframe reader (`readWireframes`/`joinRoute` in `wireframe.ts`) when given the wireframe root; landing census mode without wireframes keeps today's behaviour; red case is a hand-written `service-location-7.json`.

Dissent: none standing.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md T1 to T4 and leaves-review-C.md template-files-are-stems 1 to 3; both reviewers proposed these, so no further check):
- The rule is: every template's members resolve to one stem, and no two template files hold the same stem. The file-name and `templateType` comparison is dropped; it let a split-stem family pass as two files (B T2, C 1).
- Wireframe root: units' non-null `wireframe_path` of the form `<root>/wireframes/<name>.md`. A manifest whose every `wireframe_path` is `null` keeps today's behaviour; any other path that is not of that form or whose root is unreadable is refused, never skipped (B T1). Landing census mode does not read the manifest (C 2).
- A template member whose census route is `null` or has no brief in the wireframe set is refused naming the route (B T4, C 3).
- The passing case is a hand-built compositions dir with a manifest and a wireframe set; no committed recording reaches the rule (B T3). Only `family-resolver.test.ts` uses `composition-spine/oversized`, for batch-lane fit, not this check (A, 2026-11-22).

Exclusions: the thin state, its library specimens and the review (forks/thin-state.md) belong to thin-states-declared and thin-state-in-capture; geo stems (forks/geo-stem.md) to geo-pages-own-stem.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the stem of a route has one right answer from the shared reader, so a script decides it. Criteria 1 to 6 are proven at the `family-membership.ts check` CLI boundary in the existing family resolver tests with temporary compositions dirs and a small wireframe set; criterion 2 is the reproduction of the Buffalo split, shown red before the change. No model stage, no recording changes.

Correction 2 2026-11-22 (A's, after final-shape checks ../slots/final-shape-C.md split-gate and final-shape-B.md D6):
- Keep the key rule beside uniqueness (C): a template's key equals its members' one stem, or the type naming `page-planner.md` Step 2b keeps for a template whose members share one stem. With uniqueness, a split stem can no longer pass as two files.
- Units whose non-null `wireframe_path` values give two different roots are refused naming both (B D6).

## Leaf architecture

Owned: `family-membership.ts` (`check` and the resolution it calls), cases in the existing family resolver tests.

Interfaces: wireframe root = a unit's non-null `wireframe_path` with its trailing `wireframes/<name>.md` removed, project-rooted `/.spec/...` paths resolved against the project root; stem of a member = `joinRoute(readWireframes(root), route).stem` (`_shared/libraries/wireframe/wireframe.ts`), whose `ROUTE_STEM_MISSING` becomes this check's named refusal; member route = the writer census unit's `route` (`WriterUnit.route`, nullable). New error codes join the existing `AssignmentError` list and its sort order.

Changed state and consumers: `check` output is unchanged on passing input, so `page-assembly.md`, `coverage.md`, `compute-content-batch-assignments.md`, `compute-batch-assignments.md`, `build-routes.test.ts`, `client-voice-spine.test.ts`, `family-membership-spine.test.ts` (whose stage 4 dir holds no manifest) and `landing-composition.test.ts` read it as today.

Open for the plan: the exact type-named key form Step 2b keeps (read from its planner and recorded manifests); how the project root is found for `/.spec/...` paths (the callers' cwd or the manifest's location); whether any other existing test passes a dir whose manifest holds a non-null path the rule now refuses (only `family-resolver.test.ts` uses `composition-spine/oversized`, for batch-lane fit); an input a test lacks comes from the real recording that holds it, never from hand-patching a recording.

Stated limit: a compositions dir with no `manifest.yaml`, or with only `null` paths, keeps today's behaviour; on the website blueprints the planner always writes one with paths ("Write Manifest" in `page-planner.md`).
