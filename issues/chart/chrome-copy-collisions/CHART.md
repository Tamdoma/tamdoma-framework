# Chart: chrome-copy-collisions

## Destination
Chrome copy written for a satellite network passes the cross-site chrome repeat check on the first build: no chrome string of 4 or more words repeats across any site pair.

## Forks taken
- [owner](forks/owner.md): the content-batch side owns it, as one new leaf. The chrome-copy step avoids peer strings at write time. The check keeps its 4-word scope from live-replay #14.

## Open forks

## Fog

## Off route
- Loosening `chrome-repeat.ts` further.
- Hand-editing consumer chrome.

Handed off 2026-09-29
