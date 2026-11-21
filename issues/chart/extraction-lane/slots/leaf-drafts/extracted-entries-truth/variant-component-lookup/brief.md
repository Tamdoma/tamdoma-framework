# Brief: variant-component-lookup

## What

#749 item 4. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a). Both `check-extracted-entries.js` and `design-create-compositions/scripts/check-candidate-bindings.js` resolve a section's component through the existing `sectionComponent` in `dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` (`variant: "image"` follows `imageVariant`). A selected component whose file is missing or unreadable is a finding, never a fall-through to the base component's Props.

Observable outcome: an image-variant section is checked against the variant's Props.

## Why

#749 item 4: the checkers read the base entry, so variant sections were judged against the wrong Props.

## Done-criteria

1. #749 Done when, item 4: an `imageVariant` section binding a prop only the variant has passes both checkers, a binding to a prop neither has fails, and a variant whose file is missing yields `props-unavailable` with no base fallback. Proof: fixture cases in `bun run test:check-extracted-entries` and a candidate-binding case in `bun test --isolate ./.claude/skills/design-create-compositions/test/`, each new pass case failing on main.
