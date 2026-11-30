# How the capture learns of a service worker

## Question

Q1. How does `captureSite` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`) learn that a page registered a service worker, so that no wall clock decides which refusal message wins?

Q2. Must the "capture rejects naming a registered service worker and settles every handler" test prove that `/hold` reached the server before the refusal?

### Carries

- Locks: [signposts](signposts.md) `## Taken` 1a, 2a, 3a, 4a, 5a, 7a and hard limits.
- Related: [failed-exit](failed-exit.md), [load-budget](load-budget.md).

## Findings

Merged notes: [map-merged](../slots/map-merged.md); rebuttals [B](../slots/map-rebuttal-b.md), [C](../slots/map-rebuttal-c.md).

- K1 (B; C as C2), code read: today the refusal comes only from the context `serviceworker` event (`onServiceWorker`), raced against `page.goto` (30 s) and the settle bound (`DEFAULT_SETTLE_TIMEOUT_MS`, 30 s). The test holds `/hold` open, so settle can only end by its bound. If the worker attaches late, the text is "capture did not settle ... unfinished requests: <base>/hold" with no `/sw.js`, and the test goes red.
- K1b (B), code read: with no held request, settle can end before the worker attaches, and `captureSite` resolves a site that registers a worker. That is a live gate gap.
- K4 (B rebuttal D1): "Target page, context or browser has been closed" also has no `/sw.js`. Since bbc90fb60a (2026-11-22) a dead shared browser fails one test only, so it fits a lone flip. No mechanism found. Recorded in CHART.md Off route until the probe shows that text.
- C rebuttal on B's call counter: a count has no URL; a `register()` call that rejects (404, wrong MIME type, bad scope) registers nothing and must not halt a deploy; counting at call time also skips the `onServiceWorker` path in the existing test.
- C rebuttal on Q2: with an earlier signal, the refusal can come before `/hold` reaches the server, so "settles every handler" can pass with no handler in flight. B rebuttal D3: no order of the two requests turns the test red on main, so this is not a flake fix.
- Inspected: the init script at `context.addInitScript` sets `globalThis.__captureCounts` (fetch, xhr); `pageTask` reads it per frame; the bound message lists unfinished request URLs (A, 2026-11-29).
- Probe evidence: [load-budget](load-budget.md) `## Charting proofs`.

Options:
- 1a: the init script wraps `navigator.serviceWorker.register`. Each call records its absolute script URL (`new URL(arg, document.baseURI)`) as pending. On resolve the entry becomes registered; on reject it is dropped. `pageTask` reads the entries across frames like the counters. A registered entry refuses the capture naming its URL. A pending entry keeps settle from calling the page quiet and is listed by URL in the bound message as unfinished work. `onServiceWorker` stays as a second source. (A; built from B F1/F2 and C's in-flight suggestion)
- 1b: pending `register()` only holds settle open; the refusal still comes from the event. (C) Leaves K1: the event's timing still decides the text.
- 1c: count `register()` calls. (B map) False halts on rejected calls and no URL. (C)
- 1d: test only. Leaves K1 and K1b live. (B,C)
- 2a: the test holds `/sw.js` until `/hold` is in flight, asserts `holdRes` was set, and ends it in `finally`. (C; A)
- 2b: leave the order. (B)

## Taken

A's picks under full autopilot, 2026-11-29.

1a. Reason: it removes the clock from the decision (signpost 2a: remove the cause) and closes K1b in the live gate (4a: fix where the cause lives). A successful registration is the fact the gate refuses, so a rejected `register()` never halts a deploy, and the message always names the URL. Rejected: 1b keeps the event timing in charge of the text; 1c halts on rejected calls; 1d fixes nothing in product. Binding: the refusal text keeps naming the absolute script URL; a rejected `register()` neither halts nor holds settle; `onServiceWorker` stays; no settle or navigation timeout changes here. Proof (red on main, green after): (a) a context whose `serviceworker` event is withheld, page registers `/sw.js` with no held request, capture rejects naming `<base>/sw.js` (main resolves); (b) same with `/hold` held and a short `settleTimeout`, the text names `/sw.js` (main says only "did not settle ... /hold"); (c) a page whose `register()` rejects is not refused for a worker (guard, green on both).

2a. Reason: under 1a the refusal can come before `/hold` starts, so the test would stop proving that every handler settles. It is a coverage guard with no red-first proof, never counted as a flake fix (B D3 stands on that point). Rejected: 2b lets the drain half pass with nothing in flight.

Standing dissent: none on 1a after C's rebuttal shaped it; B's D3 kept as the reason 2a is not a fix.

Correction (A, 2026-11-29, after final checks [B](../slots/final-check-b.md), [C](../slots/final-check-c.md)), binding for 1a:
- Dist captures run at `LOCAL_ORIGIN` (`http://192.0.2.1`), not a secure context, so `navigator.serviceWorker` is undefined. The counters and load flag are installed first, and the wrapper runs only when `navigator.serviceWorker` exists. (B S1, C 1)
- The wrapper resolves the URL with `new URL(String(arg), document.baseURI).href`, attaches both handlers with one `.then(ok, fail)`, and returns the original promise unchanged, so page code still sees a rejection and no new unhandled rejection appears. (C 3)
- The decision is made at the settle boundary: a resolved entry refuses; a rejected entry is ignored together with its attach event; an attached worker with no entry refuses (iframes, gone frames). `onServiceWorker` no longer refuses alone for a URL whose entry rejected. (B S2, S5)
- Entries are read per frame like the counters. The bound message is built on the Node side from the latest `pageTask` answer, adding no page call after cancel. (B S4, S5; C 2)
- Proof (b) holds the `/sw.js` response with the event withheld, so `register()` stays pending and a `pageTask` sees it before the bound. Main says "did not settle ... /hold"; the fix names `/sw.js` as a pending registration. (B S3, C 2)
- Proof (c) is a guard: after the fix a rejected `register()` (404 script) is never refused for a worker, whatever the event timing. It may be red on main; it is not claimed as a flake proof.

Correction (A, 2026-11-29, after leaf review [B](../slots/leaf-review-b.md), [C](../slots/leaf-review-c.md)), binding for 1a, replacing "on reject it is dropped": a rejected entry is kept with a rejected state. Node keeps its own record by URL across the three widths, since each `page.goto` resets page-side entries and an attach event from an earlier width can arrive later. `settle()` checks resolved entries and attached workers with no entry on every `pageTask` poll, before the quiet check, so a held request cannot delay the refusal. `onServiceWorker` records the attached URL for that check. (B R2, C 5)

Correction (A, 2026-11-29, after [B re-review](../slots/leaf-review2-b.md) N1, [C](../slots/leaf-review2-c.md) 1): "attached with no entry" refuses only on a poll issued after the attach event was recorded; a pending entry defers the decision to its resolve or reject. "the three widths" reads "the widths" (`WIDTHS` is `[390, 1440]`).

Correction (A, 2026-11-29, after [check 2 B](../slots/final-check2-b.md), [C](../slots/final-check2-c.md)), binding: an attach event that has not yet been decided by a poll issued after it holds the page not quiet, so `settle()` cannot return before that poll runs (B G1, C); URLs are compared with the fragment removed on the entry side, the refusal text keeping the recorded URL (B G2); for one URL a resolved state is final and a later rejection never replaces it (B G3).
