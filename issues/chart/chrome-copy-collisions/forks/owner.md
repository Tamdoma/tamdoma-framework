# Owner of chrome-copy peer collisions

## Question
Who fixes chrome strings of 4 or more words that repeat across satellite sites, and where?

## Findings
- `chrome-repeat.ts` fails a pair sharing any normalized chrome string of 4 or more words (live-replay #14).
- The chrome-copy instruction has no peer awareness. Workers write each site independently.
- Identical 404 and return-link copy across a network is a shared footprint, so the check's intent is valid.

## Taken
Watcher under the operator's replacement authority, 2026-09-29: the content-batch side owns it. The chrome-copy step receives the peer sites' already-written chrome strings, or a script dedupes colliding fields and regenerates only those. Either way, a test runs the real `chrome-repeat.ts` check over the output. Foreclosed: loosening the check, hand-editing consumer output.
