# Brief: template-files-are-stems

## What

Change `.claude/skills/_shared/scripts/family-membership.ts` `check` so that, when the `--compositions` dir holds the planner's `manifest.yaml` with a non-null `wireframe_path`, it reads the wireframe root from it and refuses, with named errors and exit 1, a template composition whose members (`pages[]` joined to writer census routes) do not all resolve to one stem through the shared wireframe reader, two template compositions whose members resolve to the same stem, and a template whose key is neither its members' stem nor the type naming Step 2b keeps for a one-stem template. This is the one-template-per-stem rule `design-create-compositions/subroutines/prep/page-planner.md` Step 2b states; no skill prose changes.

## Why

On Buffalo a composition repair split 10 stem templates into 49 files by item count (`service-location-7.json` and the like) and `family-membership.ts check` passed all 49 (Tamdoma/tamdoma-framework#805). Step 2b's rule lives only in prose the planner model reads, and a repair writes template files without the planner. This leaf delivers part of #805; #805's completion owner is the thin-collection-state issue, so this leaf carries no source.

## Done-criteria

1. A hand-built compositions dir with the planner manifest, a wireframe set and one template file per stem passes `family-membership.ts check` with the same JSON output as before this leaf.
2. The same dir with one family split into two files by member, one named `service-location-7.json`, fails `check` with exit 1 naming both files and the stem they share; a single `service-location-7.json` holding a whole family whose stem is `service-location` fails naming its key and stem.
3. A template whose members resolve to two different stems fails `check` with exit 1 naming the template and both stems.
4. A template member whose census route is `null` or has no brief in the wireframe set fails `check` with exit 1 naming the member and route.
5. Units whose non-null `wireframe_path` values give two different roots fail `check` with exit 1 naming both. A manifest with a non-null `wireframe_path` that is not of the form `<root>/wireframes/<name>.md`, or whose root holds no readable wireframe set, fails `check` with exit 1 naming the path.
6. `check` in landing census mode, on a compositions dir without `manifest.yaml`, and on a manifest whose every `wireframe_path` is `null` prints the same result as before this leaf.
