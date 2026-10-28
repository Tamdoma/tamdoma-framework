# Brief: sync-units-node-path

## What

`batch-lane.ts sync` parses the manifest with the `yaml` package (new direct dependency), walks only the root `units` sequence, binds each root unit's own `status` scalar by node path, and patches it and the root `updated` scalar by source range. Counts come from the same root units. Parse errors are refused before any write. The hand line walker is deleted. Template units with nested `members:` lists get their status like every other unit.

## Why

The line walker opens a record at every `- unit_id:` line, so a nested member takes over its parent and the parent's `status:` is never rewritten; finished template units stay `pending` while `unit-outcomes.json` says complete, and counts include the wrong rows (#438).

## Done-criteria

1. For a manifest whose template units carry `members:` lists of `- unit_id:` items, with members before and after the unit's `status:` and a unit whose `unit_id` is not its first key, sync sets every root unit's status from the outcome store, leaves member lines unchanged, and prints counts over root units only.
2. After sync, every byte outside root unit `status` values and root `updated` is unchanged, including comments and both list indent styles in use.
3. `sync --units` still changes only the listed root units, and a manifest that fails to parse is refused with the file unchanged.
