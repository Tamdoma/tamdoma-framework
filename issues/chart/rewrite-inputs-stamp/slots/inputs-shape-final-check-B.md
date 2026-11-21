# Final-shape check B: inputs-shape

Slot B, 2026-11-20. Checked `forks/inputs-shape.md` `## Taken` (picks 1a 2a 3a 4a).

No defect.

## What I ran

I built the shared half of the final shape in scratchpad (free, offline, nothing committed):

- IA as a `## Page Hierarchy` tree: Services under Home, Sports Injury under Services, the other pages under Home, `/contact/` as `SECONDARY | SECONDARY` (2a, 4a).
- Plan with `offices[]` moved from `/` to `/locations/summit/` (4a), stamped by the real `stampPlan(ia, plan, [])`.

Results:

- `map-unit-types.ts <plan> LOCAL` exits 0. Unit ids, unit types and output paths match the recorded happy specs. `has_child_pages` is `true` for services and `false` for new-patients, as recorded (`services.yaml:80`, `new-patients.yaml:61`). `page_title` matches (`Services`, `Patient Resources`).
- `carry-wireframe-briefs.ts` over a copy of the recorded happy specs, with the unchanged shared wireframes and meta-mapping, exits 0 and `diff -r` against the recording shows no difference.
- The only Step 4 value that moves is contact's `type` (`CONTACT` to `SECONDARY`). No recorded happy spec holds that value (grep of the five core and custom specs), so the binding reproduction claim holds under 4a.

## One build note, not a defect

The 3a test reads handoffs from `prepHandoff`, which returns consumer paths under `/.temp/website-inputs/` (`capture-website.ts` `prepHandoff`, built from `INPUTS_REL`). The test must map that prefix back to `website/inputs/`. `INPUTS_REL` is not exported today, so the "new export" needs to cover it as well as the case list, or the test will hard-code the prefix.
