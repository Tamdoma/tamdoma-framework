# Brief: check16-used-imports

## What

#749 item 8. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a). In `dev-build-astro/scripts/lib/architecture/composition-checks.js` `checkCompositionParity`, an import counts as used when any component-map entry for its file is used (a base entry and its `imageVariant` share one `.astro` file), and a composition `wrapper` that names a map component (`"sheet"` → `comp-sheet`) marks that component used.

Observable outcome: variant sections and declared wrappers no longer report "extra imported component"; a genuinely extra import still does.

## Why

#749 item 8: check 16 matched each import to the first map entry with that file, so `variant: "image"` sections and declared wrappers were reported as extra (Buffalo homepage). Buffalo added no fixture.

## Done-criteria

1. #749 Done when, item 8: a page using an image-variant section and a page with a declared wrapper pass check 16, and a page importing a map section its composition does not use still fails with the extra-import finding. Proof: cases in `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, the pass cases failing on main.
