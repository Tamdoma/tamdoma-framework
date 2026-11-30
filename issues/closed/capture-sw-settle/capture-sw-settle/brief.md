# Brief: capture-sw-settle

## What

Change `captureSite` and `captureRoute` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` so that:

- a page's service worker registration is seen inside the page, through the existing init script, and decides the refusal at the settle boundary, so neither the 30 s settle bound nor the browser's worker-attach timing picks the message;
- a registration still pending when the settle bound fires is named by its script URL in the bound message;
- when the capture fails early, the in-flight page work stops, and `captureSite` rejects only after that work and every route handler have ended;
- the two settle-bound capture tests prove that the bound does not wait for a blocked page task by the order of events, with no wall-clock limit;
- the service worker refusal test always has its held request in flight before the worker script is answered, and releases it in cleanup.

Outcome: the settle-bound tests no longer fail under load, the "capture rejects naming a registered service worker and settles every handler" test in `deploy-core.test.ts` no longer depends on load to pass, and a real site that registers a worker can no longer pass the unchanged-output gate by settling before the worker attaches.

## Why

The service worker test flipped 5 times in merge runs between 2026-11-24 and 2026-11-29 (chart `issues/chart/capture-sw-settle/INTAKE.md`). Code reading found that the refusal comes only from the browser's `serviceworker` event, which races the settle bound while the test holds `/hold` open. A late attach yields "did not settle ... /hold" with no `/sw.js`. Without a held request, the same race lets the gate resolve a site that registers a worker. Separately, an early failure leaves `navigate()` calling a closing page after the caller was told the capture failed. Under `CPUQuota=15%` the door's lane probe turned "capture enforces its settle bound while a page task blocks the order proof" red on its 1800 ms clock line (3203 ms); that test also flipped in the field on 2026-11-20. The service worker test passed in that probe, and the red logs of its field flips are gone, so the link between these mechanisms and the field failure is unproven (signpost 3a); the charting probe record is in `forks/load-budget.md`.

## Done-criteria

Proof command for criteria 1 to 6: `bun run test:cf-workers-deploy`.

1. A page that registers a service worker is refused with a message naming the worker's absolute script URL even when the browser's `serviceworker` event never arrives. Proven by an own test, red on the base and green on the head: the context's `serviceworker` event is withheld and no request is held.
2. When the settle bound fires while a registration is still pending, the bound message names the pending script URL. Proven by an own test, red on the base and green on the head: `/sw.js` is held, `/hold` is held, the event is withheld, and the bound is short.
3. A page whose `register()` call rejects (a 404 script) is not refused for a service worker, with the `serviceworker` event delivered, and page code still receives the rejection. Proven by an own test, green on the head; its base colour is not claimed.
4. On a capture of a dist folder at `LOCAL_ORIGIN`, where `navigator.serviceWorker` does not exist, a fetch started from a load handler is still recorded and awaited by settle. Proven by an own test on a `distDir` capture, green on the base and the head.
5. After an early refusal, no page call is issued once `context.close` has begun, and `captureSite` rejects without hanging. Proven by an own test, red on the base and green on the head: the `page.evaluate` inside `pageTask` is held and released from a `context.close` wrapper by resolving it with a valid page answer (`{ counts: { fetch: 0, xhr: 0 }, loadDone: false }`) or rejecting with "Execution context was destroyed", and the refusal comes from a route handler failure.
6. The settle bound rejects a capture whose page task is blocked without waiting for that task, both with a request pending (named in the message) and with nothing pending (empty list, the order proof's marker not named), with the test driving the bound's timer itself so no latency can reorder the events. A capture that waits for the page task turns the proof red (deliberate break, shown by lowering the test's own timeout for that run).
7. `bun run framework:verify:cheap` passes.
