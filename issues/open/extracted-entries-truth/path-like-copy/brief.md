# Brief: path-like-copy

## What

#749 item 5. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a). Only the path-like hunk; Buffalo's #742 and #748 hunks in `candidate-binding.js` belong to composition-contracts.

- `design-create-compositions/scripts/lib/candidate-binding.js` `looksLikeRef` takes `/^(\/|\.\.?\/|#)/`.
- `dev-build-astro/scripts/check-extracted-entries.js` `checkLeafTargets`: the asset branch takes `/^\.?\.?\//`, no `#`, so a `#` value on an asset-role leaf keeps passing (final-check-D K1); the route branch for non-copy leaves, today `/^[/.#]/` before `leafTargetVerdict`, takes `/^(\/|\.\.?\/|#)/` (B LR3).

Observable outcome: copy starting with "..." is a literal in both places.

## Why

#749 item 5: prose starting with "..." was classified as a path and failed as `unresolved-ref` (B ran main's checker on Buffalo's `dots-quote-split-steps`).

## Done-criteria

1. #749 Done when, item 5: a quote starting with "..." passes the candidate-binding classifier and both `checkLeafTargets` branches (an asset-role leaf, and an undeclared array field with an empty role map such as `cards[0].quote`; B LR3), a real bad relative target still fails through each, and a `#` value on an asset-role leaf keeps its current verdict. Proof: fixture cases in `bun run test:check-extracted-entries` and a candidate-binding case in `bun test --isolate ./.claude/skills/design-create-compositions/test/`, the "..." cases failing on main.
