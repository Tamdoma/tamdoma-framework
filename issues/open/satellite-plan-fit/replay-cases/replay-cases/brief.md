# Brief: replay-cases

## What
The full satellite live replay (`run-satellite-live-replay.ts`) gains two case options and nothing else. Its research session, and the update replay's first-build research session (`run-satellite-update-replay.ts:1272`), run the finalize route the research skill declares, still on recorded observations and with no WebSearch, instead of the two finalize subroutines its objective names today. A fixture-root option seeds a case network through `seedFixtureNetwork`'s existing `fixtureRoot`, with the plumbing fixture as the default (A, B R4).

## Why
dilutor-fit adds a finalize judgment that the replay's fixed objective never runs (`:1135`), and neutral-identities needs a non-trade network while the replay only seeds the plumbing fixture (`:1107`). No product leaf may extend this machinery for its own proof (standing design line 10).

## Done-criteria
1. With no fixture-root option, the replay seeds the same network as today (the seeded files match the plumbing fixture).
2. A fixture root without its control config or `00-network` folder fails before any session, naming the missing path.
3. Both replays' research handoffs name the research skill's declared finalize route, read from the skill, never a copied list. With today's route they run the same two subroutines.
4. One full replay on the plumbing fixture at this leaf's head passes to the pending human gate, recorded with revision, date and capture command.
