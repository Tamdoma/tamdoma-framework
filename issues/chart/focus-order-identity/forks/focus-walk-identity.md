# Focus walk identity

## Question

Q1. How does `measureFocusOrder` tell two focused elements apart, so different elements sharing tag, id and text keep the walk going while a real return to a visited element stops it, without changing the page that later measurements in `measureOnce` read? Options seen so far: (a) a page-held `WeakSet` of visited elements under a `Symbol.for` key on `window`, checked and filled inside the per-Tab eval; (b) the element's index in `document.getElementsByTagName('*')`, the consumer's local patch; (c) the CDP node id (`DOM.describeNode` `backendNodeId`) through a new blepsis op.

Q2. Does the 20-Tab cap change? Options: (a) no, it stays the walk's stated bound and is off route; (b) raise it; (c) keep it and add a field saying the walk hit the cap.

Q3. When the same element is focused on two presses in a row (focus inside a cross-origin iframe or a shadow root reports the host, or a Tab that does not move focus), does the walk stop as at a return, or skip and keep pressing to the cap?

### Carries

- Destination: the rendered-review focus-order capture continues past different elements that share tag, id and text, and stops only when focus returns to an element already visited or at its stated bound.
- Opening map (A,B,C): stop key `tag|id|text` holds at main; separate 20-Tab cap (B,C); consumers carry a local patch for #355 that the framework fix must match or supersede (C).
- Fog moved here: in-page element identity without mutating the page under measurement; whether the 20-Tab cap is in scope; unchanged evidence shape.

## Findings

Main fe67110ec, blepsis 39a9b86a, 2026-10-21. Merged notes: [slots/focus-walk-identity-merged.md](../slots/focus-walk-identity-merged.md); blind notes [B](../slots/focus-walk-identity-B.md), [C](../slots/focus-walk-identity-C.md); rebuttals [B](../slots/focus-walk-identity-rebuttal-B.md), [C](../slots/focus-walk-identity-rebuttal-C.md).

- better-than-training, `page-measure.mjs` `measureFocusOrder`, `EXPR_FOCUS_DESC`, `measureOnce` (A,B,C): the stop key is the `tag|id|text` label; later evals (contrast, motion, root refs, structure, text, hidden, JS-off reload) run on the same page after the walk.
- better-than-training, blepsis `cdp-core.mjs` `evalStr` (main-world `Runtime.evaluate`, `returnByValue`) and `pressKeyStr` (CDP keyDown/keyUp) (A,B,C).
- Measurement (A, scratch probe discarded, 2026-10-21, real page-measure + blepsis + managed Chromium): on `Home, Read more, Read more, button, input, Read more` main `measurePage` returns `[Home, Read more]`; a `Symbol.for`-keyed `WeakSet` on `window` persists across separate evals with zero enumerable window keys and walks `a, a, a, button, input, a, body` then the first link repeats. B and C observed the same body-then-wrap behaviour.
- Measurement (C, 2026-10-21): cross-origin iframe page gives top-document actives `Before, IFRAME, IFRAME, After, BODY, Before`; open shadow host gives `Before, X-HOST, X-HOST, After, BODY`.
- better-than-training, `rendered-satellite-review.md` and `rendered-variant-review.md` (C): `focus_order` not reaching the controls is a P1 fail, so a false stop is a false fail.
- Rejected identity options: element index shifts with DOM changes (A,B,C); a blepsis node-id op needs a second repo and still sees the host (B,C).
- B rebuttal: `Symbol.for` is a choice, not a requirement, and namespacing reduces rather than prevents collision; accepted, no change to the pick.

## Taken

A's pick under autopilot, 2026-10-21: 1a 2a 3a.

- Q1 (a): `measureFocusOrder` keeps visited elements in a fresh `WeakSet` held on `window` under the namespaced `Symbol.for('tamdoma.pageMeasure.focusWalk')` key. A setup eval installs fresh walk state before the first Tab press and never seeds it with the pre-Tab active element; each per-Tab eval decides the verdict page-side and returns the existing `{tag, id, text}` descriptor built separately from the verdict, and only the descriptor enters `focus_order`; a cleanup eval deletes the key after the loop. Reason: reference equality is element identity, with no DOM, attribute or layout change for later evals. Rejected: (b) element index, position not identity; (c) blepsis node-id op, second repo and no gain. Dissent: none.
- Q2 (a): the 20-Tab-press bound stays and counts presses; any change is off route. Reason: #355 is a false cycle, not budget; a cap field would change the evidence contract in four files. Rejected: (b) raise, no data; (c) cap field, outside destination. Dissent: none.
- Q3 (a): the per-Tab verdict is one of new element (recorded), same element as the previous press (not recorded, walk continues), or an earlier element (walk stops before recording). Reason: a back-to-back repeat is focus that has not left the top-document element, as with cross-origin iframes and shadow hosts (C's probe), so stopping there repeats #355 at host level and produces false P1 fails; a truly stuck element costs only the remaining presses with the same recorded order. Rejected: (b) stop on any repeat. Standing dissent: B holds that a consecutive observation is an already-visited element under the destination wording and would accept 3a only on an explicit destination ruling; A reads "returns to an element already visited" as requiring focus to have left it.
- Body entry: unchanged; the walk still records `document.body` when Chromium focuses it after the last control, as at main. Off route (C would drop it; B keeps it).
