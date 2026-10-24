# Merged notes: focus-walk-identity

Main fe67110ec, blepsis 39a9b86, 2026-10-21. Probes: A, B and C each ran a scratch walk on the real page-measure + blepsis + managed Chromium stack, scripts discarded.

## Q1. Element identity

- (a) page-held `WeakSet` under a namespaced `Symbol.for` key on `window` (A,B,C). Reference equality is element identity; no DOM node, attribute, style or layout changes, so later `measureOnce` evals read the same document. `Symbol.for` is needed because each Tab step is a separate `Runtime.evaluate` (C). Fresh state installed by a setup eval before the loop, never lazily (B,C); never seeded with the pre-Tab active element (B); the per-Tab eval returns `{tag, id, text}` built separately from the identity verdict, and only that object enters `focus_order` (B,C); a cleanup eval deletes the slot after the loop (B,C). Cost: two extra evals and a reshaped internal per-Tab return. No `.d.mts`, consumer or blepsis change (A,B,C).
- (b) index in `getElementsByTagName('*')` rejected: identity becomes position; DOM inserts, removals or rerenders between presses give false stops or runs to the cap (A,B,C).
- (c) CDP `backendNodeId` rejected: `evalStr` uses `returnByValue: true`, no `DOM.describeNode` op exists; needs a blepsis op, `SERVE_OPS` entry, raised blepsis minimum and two-repo release, and still reports the top-document host (B,C).

Evidence: `page-measure.mjs` `measureFocusOrder`, `EXPR_FOCUS_DESC`, `measureOnce` (A,B,C); blepsis `cdp-core.mjs` `evalStr` main-world `Runtime.evaluate`, `pressKeyStr` keyDown/keyUp (A,B,C). Probe: main `measurePage` returns the first same-label link only (A,B,C); the `Symbol.for` WeakSet persists across separate evals with zero enumerable window keys (A) and walks `a, a, button, input, a, body` then repeats the first link (A,B).

Pitfalls: stale slot from page or earlier walk, removed by setup install (B,C); later evals or caller `beforeScriptOff` hooks see the slot, removed by cleanup delete, and the JS-off reload clears it too (C); page using the same symbol name, removed by a namespaced key such as `tamdoma.pageMeasure.focusWalk` (C); a frozen `window` fails loudly as an eval error, accepted (C); a longer walk changes focus and scroll before later evals, accepted because it is the fix (B).

## Q2. 20-Tab cap

- (a) keep 20 Tab presses, off route (A,B,C). #355 is a false cycle, not a short budget. Cost: pages with more than 20 stops stay truncated as before; with the fix, more walks reach 20 and a 20-entry order can read as complete (C), accepted residual.
- (b) raise rejected: no data for a new number, more ops per width (B,C).
- (c) cap field rejected: `review-variants.mjs` copies fields by name, `MeasuredPage` and both review subroutines would change; outside the destination (B,C).

## Q3. Same element on two presses in a row

- Skip and keep pressing (C): a consecutive repeat is not a return. Probe (C): cross-origin iframe page gives top-document actives `Before, IFRAME, IFRAME, After, BODY, Before`; open shadow host gives `Before, X-HOST, X-HOST, After, BODY`. Stopping at the second host report drops `After`, and both rendered-review subroutines fail P1 on "not reaching the controls", so a false stop is a false fail. Only a non-consecutive repeat stops; stay presses count toward 20 and are not recorded. The three-way verdict (new, same as last press, return) is computed page-side because colliding descs cannot show consecutiveness node-side. Cost: a stuck element burns the remaining presses with the same recorded order.
- Stop as at a return (B): the element is already visited; skipping makes a genuine single-element trap consume the budget; frame and shadow descent is another contract. B states this as model-knowledge and did not exercise frames or shadow roots.

## Open questions raised

- Body entry: past the last control Chromium focuses `document.body`, which today's walk records before wrapping (A,B,C). C would treat body as walk end; B says keep body handling unchanged in this repair.
- Diving into open shadow roots and same-origin frames for the inner control (B,C): both leave it out of this destination.
- Cap counts presses or recorded entries once stays skip (C).

## Where slots differ

- Q3: C skip consecutive repeats; B stop.
- Body entry: C end the walk at body; B unchanged.
