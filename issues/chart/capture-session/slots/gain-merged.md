# Merged notes: production-gain

Sources: slots/gain-A.md, gain-B.md, gain-C.md. Framework HEAD 7aeed8d54, blepsis 5126527, read 2026-10-19.

## Options
- Measure first, C's form (C). One timed run on a real built site with a PATH shim logging op name and duration, then removable share = op counts times a per-op spawn overhead measured the same day, reported as a range that must pass at 45 ms; spawn time only, not eval time. Under an hour, no code. Keep 1a recorded; no leaf until the bar passes. Limit (B): it sizes headroom, it does not observe the session's gain or output.
- Measure first, B's form (B). At least three alternating baseline/session pairs against a scratch prototype of the taken session, with every PNG and measured JSON compared. C disputes it: the prototype either does 1a's core work first or rides the daemon socket, which overstates the gain.
- Keep 1a and write leaves now (A; rejected B,C). A: production captures are local and sequential, the fixture's shape, so its share transfers. B: production value is still an estimate, and the cost spans two repos and a transport lifecycle. C: route count and page weight decide the absolute gain, and 1a is large fixed cost (29 exit sites, a session protocol, two harnesses).
- Drop the chart (rejected A,B,C). Both C probes are spawn-dominated; about 1,112 Node starts per fixture capture.
- Wrapper-only or merged evals (rejected A,B,C, as in spawn-cost).
- Fold `measureRouteExtras` into the capture it follows (C). It re-opens the same URL once per route-width right after `capturePage` measured it: about 0.78 s per route-width on the fixture, stacks with the session. C: land it first under the carry, with its two evals at the scroll-0 hook, which runs before the consent click, the focus walk and the script-off reload; what remains different is first versus second load in one profile (cache, storage); measure first and subtract its 6 ops and 1 load per route-width. B: a change of capture behavior and a new fork; equivalence needs every PNG and measured JSON equal on the representative build, not one consent fixture.

## Evidence
- Production capture callers serve a local dist through `serveStatic` and walk routes and widths one at a time: `finished-site-review/site-capture.ts`, `satellite-site-capture.ts` (A,B,C). The only live-URL caller is decommission `liveVerify` (A).
- C probe, this host: fixture capture 53.0 s wall, 556 ops summing 51.1 s; navigate 28 ops avg 395 ms, eval 298 avg 73 ms; about 40 ops and 3.8 s per route-width; 48.9 s CPU. Synthetic heavy page: 72 ops per route-width, focus walk at its cap, navigate still about 391 ms (C).
- Op count per route-width is bounded (about 22 fixed plus 2 per focus step, cap 20) (A,C); non-removable load and render time grows with page weight, so share falls on heavy pages (C).
- `page-measure.mjs` `coreMs` excludes navigation, reload and teardown, so the existing `timings` fields cannot measure end-to-end gain (B).
- A daemon-socket microbenchmark skips target resolution (`cdp-core.mjs` full-id lookup writes `pages.json`), so its delta overstates a session that keeps dispatch (B).
- Real built sites exist on this host, for example `Stopsol/website/dist` (34 HTML pages, 8.1 MB, `.build-origin.json` from the framework build) (A, found for this merge). C: none in the framework repo.

## Pitfalls
- Estimate sold as a production result: B wants paired session runs, not op count times a constant (B); C reports the shim arithmetic as a range with the constant measured the same day (C).
- Trivial-eval delta overstates the removable share: DOM-scanning evals keep their cost under any transport; claim spawn time only (C).
- Per-op overhead varies by host load (40-73 ms): require the bar to pass at the low end (C).
- Local URL is not proof of no public traffic: a real dist may load remote fonts or scripts (B).
- Faster transport exposes asynchronous page changes (screenshot before `document.fonts.ready`): the bound output equality catches it, no sleeps added (B).
- Folding extras changes page state: C, equality on the consent route decides; B, every PNG and JSON on the representative build.

## Open questions
- Q1 (B,C): which real site is the workload, and what bar makes the session worth it (any saving, or a share and seconds floor)?
- Q2 (C): how often is a site captured per build or review loop?
- Q3 (C): does CPU count, or only wall time?
- Q4 (C): is the one-tab-at-a-time shape a correctness rule (foreground tab for screenshots) or habit?
- Q5 (C): is satellite capture in scope? It re-navigates the same URL up to five times per page.

## Rebuttals

- B: tag corrections (no-dist claim, attribution of cost), shim is not a session comparison, consent-route equality is C's alone. Applied.
- C: the shim and the prototype are two options; B's prototype pre-decides 1a; the fold runs before consent, walk and reload; added spawn-only pitfall and satellite scope question. Applied.
