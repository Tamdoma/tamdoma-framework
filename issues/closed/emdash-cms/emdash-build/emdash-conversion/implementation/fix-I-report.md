# fix-I worker return (landed as lane commit 1a46548a1)

Worktree commit: 1ddb2fcab (cherry-picked clean). 3 files, owned paths only.

## Delivered (F10)

- `step-record.ts`: `writeRemovedPaths` now unions persisted + current removals minus paths existing again.
  No write-profile or receipt-shape change.
- Tests: 2 new unit tests (rerun merge, recreated-path drop) + new `removal-persistence.test.ts` running B's
  exact sequence (convert → edit → rerun → export), asserting `removed_paths` keeps about.astro + 16 dist entries.

## Evidence (worker-pasted)

- Owned + adjacent (unit, write-profile, export, removal-persistence): 20/20 pass (50.5s). New e2e pass (19.7s).
  Full skill dir: 159 pass + 2 spine.test browser-lock flakes, proven pre-existing at clean HEAD (environmental).
  Section 7 green.

## Limitations

- Merge checks `existsSync` at write time; a path recreated between last write-profile and export still lists.
