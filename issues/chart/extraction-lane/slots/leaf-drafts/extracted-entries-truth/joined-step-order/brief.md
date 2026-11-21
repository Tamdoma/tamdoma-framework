# Brief: joined-step-order

## What

#749 item 6. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a). In `check-extracted-entries.js` `synthesize`, a step stored as `{title, body}` certifies jointly, but only from values of one array item; matched units keep the order of the values that claimed them; fragments across items never certify.

Observable outcome: split-field steps in writer order pass; reversed or swapped steps fail.

## Why

#749 item 6: `{title, body}` steps failed although the writer's step text was all present; simply adding `ordered-step` to JOINABLE was rejected because reversed steps then passed.

## Done-criteria

1. #749 Done when, item 6 ("... wrong data still fails (... reversed steps)"): steps stored as `{title, body}` in writer order pass, reversed steps fail, a title and body from different items fail, and the existing joint-step-order verdicts hold. Proof: fixture cases in `bun run test:check-extracted-entries` and `bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts`, the pass case failing on main.
