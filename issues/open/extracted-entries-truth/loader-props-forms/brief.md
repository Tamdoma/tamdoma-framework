# Brief: loader-props-forms

## What

#749 item 3. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a). In `.claude/skills/_shared/libraries/component-loader/index.js` (`tsTypeShape`, `loadComponentProps`): `type Props = {...}` is read like `interface Props`; an unresolved named member type (an imported alias such as `CtaProp = string | CtaLink`) has unknown shape and is never shape-rejected; a Props form the loader cannot read (`A & B` with a named part, `import type { Props }`, `interface Props extends Base`) returns the loader's unreadable result, which both checkers surface as the existing `props-unavailable`, never a silent empty-Props pass. `dev-build-astro/subroutines/phases/component-build.md` Step 2 states which Props forms the loader reads.

Observable outcome: components written in the readable forms are checked against their real Props, and an unreadable form produces a named finding.

## Why

#749 item 3: `type Props` and imported aliases were misread, so correct bindings failed and unreadable forms passed as `{}`.

## Done-criteria

1. #749 Done when, item 3: a component with `type Props = {...}` and one with an imported alias member both pass a correct binding and fail a binding to an absent prop; each unreadable form listed above yields `props-unavailable` through `check-extracted-entries.js` and `check-candidate-bindings.js`. Proof: fixture cases in `bun run test:check-extracted-entries` and a candidate-binding case in `bun test --isolate ./.claude/skills/design-create-compositions/test/`, each new case failing on main.
2. component-build.md Step 2 names the Props forms the loader reads. Proof: the reviewing seat reads Step 2.
