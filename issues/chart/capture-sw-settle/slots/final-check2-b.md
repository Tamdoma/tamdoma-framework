# Final-shape check 2 (B), 2026-11-29

Reads only. Code facts are from `captureRoute` in `scripts/libraries/unchanged-output.ts`.

## clock-proofs correction (the test drives the bound)

The shape can work. The library uses the global `setTimeout` with no `node:timers` import, the bound is its only Node-side `setTimeout` call, and the page-side calls run in the browser. The server seeing `/hang.txt` implies Node already holds the request in `pending`, because the route handler runs after the page's `request` event.

Two details the text leaves open:

T1. When the caught callback is run.
- Fact: the held call is entered inside `pageTask()`, before `cancelled(pageTask(), null)` has installed `settleCancelResolve`. A callback run synchronously from the hold's entry cancels a wrapper that does not exist yet. By reading it still ends correctly, since the inner race rejects and the late wrapper resolves to its fallback on release, but it is a state no real timer can produce.
- Fix: run the callback in a later turn, after the test's "entered" promise resolves, not inside the wrapped `page.evaluate`.

T2. What the wrap returns and asserts.
- Fact: `navigate` calls `clearTimeout(timer)` in `finally`, and `timer` is typed `ReturnType<typeof setTimeout>`.
- Fix: the wrap returns a real handle for the caught call (for example a passed-through timer with an empty callback, cleared by the product's own `clearTimeout`), and the test asserts the delay was caught exactly once. Without that assertion a capture that stops arming the bound hangs instead of failing on a named check.

No contract break and nothing hidden: the real 30 s default stays pinned by "capture defaults its settle bound to the current 30 s".

## registration-signal correction (when "attached with no entry" refuses)

G1. Hides a real failure: settle can return before the deciding poll.
- Fact: `settle` returns as soon as the quiet check holds and the epoch marker was seen. An attach event recorded during that iteration waits for "a poll issued after the attach event", but the loop may return on the current iteration and never issue one. `captureRoute`'s `finally` then removes the listeners.
- Effect: a worker that attached before the capture finished is not refused. The base refuses it at once from `onServiceWorker`. This is a regression in the gate, in the same window K1b names.
- Fix: an attach event that has not yet had its post-event poll makes the page not quiet. `settle` cannot return until that poll has run and decided.

G2. URL matching between the event and the entry.
- Fact: the entry is `new URL(String(arg), document.baseURI).href`, which keeps a fragment. The browser drops the fragment from a worker's script URL, so `worker.url()` has none.
- Effect: `register("/sw.js#v2")` that rejects gets no match, falls under "attached with no entry", and is refused. That contradicts "a rejected `register()` never halts".
- Fix: compare with the fragment removed on the entry side. The refusal text can keep the URL as recorded.

G3. Repeated calls for one URL.
- Fact: Node keeps its record by URL across both widths, and a page can call `register()` for the same URL more than once.
- Effect: if a later rejected call overwrites an earlier resolved one, a registered worker is ignored.
- Fix: resolved is final for a URL. Rejected never replaces it.

"A pending entry defers the decision": no finding. A registration that never settles keeps settle open, and the bound message names it.
