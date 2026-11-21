# Proposed final shape (A's picks, autopilot, 2026-11-20), forks action-ids and lock-corrections

Corrections against the merge are marked [changed].

## action-ids (#766)

In `classifyLeaf`, after the vocabulary lookup and the lock's `LINK_VALUE_PATTERN` line, before the bound-entry copy default: a string leaf whose field name is `action` or ends in `Action` [changed: and whose whole value is a lowercase identifier, `^[a-z0-9]+([_-][a-z0-9]+)*$`] is `structure` (a control action, not a link target, not copy). Same rule for data leaves and shown literals (both go through `classifyLeaf`).
- Reached: `shopify-cart-add`, `judgeme-write-review`, `formspark`, `wishlist-toggle`.
- Still checked [changed]: `callToAction: "Buy"`, `"Kupi"`, `"Dodaj u košaricu"`; any `…Action` value with an uppercase letter, space or other character.
- Remaining cost: a lowercase one-token label under an `…Action` name (`buyAction: "kupi"`).
- Fixtures: pass with ids in data and shown literals and only labels visible; fail with a visible one-word label (`Buy`) under an `…Action` name removed; fail with the label beside an action removed.

## lock-corrections

Q1 (D5): split each typed value at blank lines (after CRLF normalize); each non-empty part is its own typed, atomic paragraph with a unique id; a removed part fails, including a short part.
Q2 (D3): in `wordStream`, first remove every `.` or `,` not flanked by a digit on both sides, then drop every remaining character that is not a letter, digit, `.` or `,`; applied to data and page alike. `25,5 cm` vs `255 cm` misses; `25,5` split across elements matches; the Korvat breadcrumb passes. Accepted costs: `14250` vs `14.250` misses; a sentence period glued between two digits on the page (`<b>2019.</b><b>5 godina</b>`) misses.
Fixtures for both use invented copy only: no real review text or reviewer names (port Buffalo's three fixture scenarios with invented copy).
