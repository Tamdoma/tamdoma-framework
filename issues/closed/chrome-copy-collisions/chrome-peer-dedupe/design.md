# Design: chrome-peer-dedupe

## Binding decisions, verbatim

### Owner (chart chrome-copy-collisions, fork owner)
Watcher under the operator's replacement authority, 2026-09-29: the content-batch side owns it. The chrome-copy step receives the peer sites' already-written chrome strings, or a script dedupes colliding fields and regenerates only those. Either way, a test runs the real `chrome-repeat.ts` check over the output. Foreclosed: loosening the check, hand-editing consumer output.

### Carried from live-replay
#14: uniqueness applies only to strings of 4 or more words, and short conventional labels are exempt.

### Operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth, no secret, no user-visible flow beyond the rendered chrome text.

## Leaf architecture
**Owned:** the chrome-copy step under `write-satellite-content` (instruction and any dedupe script), plus its tests.
**Reuse:** the comparison in `test-audit-satellite-network/scripts/chrome-repeat.ts`, imported, never copied.
**Exclusions:** no change to `chrome-repeat.ts` scope, and no renderer change.
**Dependencies:** none open.
