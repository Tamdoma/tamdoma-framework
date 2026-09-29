# Brief: chrome-peer-dedupe

## What
The satellite chrome-copy step produces per-site chrome strings (404 body, return links, footer lines and the other chrome fields) so that no string of 4 or more words repeats across any site pair. The step either gives each worker the peers' written strings, or runs a script that finds colliding fields with the same logic as `chrome-repeat.ts` and regenerates only those.

## Why
live-replay rehearsal R11 hit #21: the 404 body and return link were identical across sites, and each collision cost a full build and review cycle to find.

## Credentials
None.

## Done-criteria
1. Collision detection imports the comparison from `test-audit-satellite-network/scripts/chrome-repeat.ts` and does not reimplement it.
2. A test with 4 sites whose workers return an identical 404 body ends with zero `chrome-repeat.ts` hits, and only the colliding fields change.
3. Short conventional labels under 4 words (for example "Menu") stay allowed.
4. `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` states the peer-uniqueness rule for strings of 4 or more words.
5. `bun run hooks:verify` exits 0.
