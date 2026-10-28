# Brief: unit-path-authority

## What

`unit-outcomes.ts` takes every unit's output path and input paths from the manifest unit only, resolved by one rule, so recording and re-checking a unit hash the same identities. design-prep's manifest and handoff items use that one spelling. The absoluteness guess in `unitPathOf` and the item overlay for identity fields are deleted.

## Why

design-prep writes handoff paths repo-relative while its manifest writes them output_dir-relative. `unitPathOf` rebases the repo-relative path a second time (doubled path, #429), and `evaluateUnits` hashes the item's `spec_path` while `revisionsMatch` hashes the manifest's (#439). Every network-homepage-design dispatch therefore stays `unresolved` and the phase cannot close through `advance-phase`.

## Done-criteria

1. After a real `design-prep.ts` run on a fixture network with a built site named for redesign, a site unit whose worker log reports `done` and whose package exists resolves `complete` and `current`, and `advance-phase --from network-homepage-design --manifest <manifest>` passes coverage for it.
2. Editing that unit's spec file after it was recorded makes the unit read not current; restoring the bytes makes it current again.
3. A batch-lane manifest (output paths output_dir-relative, `spec_path` repo-relative, as `batch-lane.ts create` writes today) records and re-checks units `complete` and `current` exactly as before the change.
4. An outcome record written under the old item spelling reads not current, and the unit is listed by `unfinishedUnits`; nothing marks it current without a new dispatch.
5. No code path decides a unit path's base from whether the string is absolute; `unitPathOf`'s heuristic and the `{...manifestUnit, ...item}` identity overlay are gone.
