# settle-boundary, slot A notes (before reading B)

## Q1 pick: read document state from the page

Pick: each pageTask returns `document.readyState` (and the URL it ran in) from the current document; settle requires `readyState === "complete"` in the page plus empty pending over the quiet window. Delete `loaded`, `onLoad`, the `page.on("load")` listener and the `loaded = false` line in onFramenav; keep the pending pruning at commit. Reason: the stale-true flag exists only because load is learned from a Node-side event whose order against commit is not guaranteed; readyState is read inside the document being settled, so an earlier document's load cannot count. readyState becomes "complete" in the same task that dispatches `load`, so when pageTask returns "complete" every load handler has run and started its fetch; the existing quiet window then covers the request event reaching Node late, which is what it was added for. Cost: one string per round trip; pageTask can throw "Execution context was destroyed" across a navigation, a risk it already carries.

Rejected:
- Reset `loaded` on every main-frame framenavigated regardless of the request (smaller diff): still learns load from an event; a late `load` of the previous document after commit would set it true again.
- Widen the quiet window: does not fix a stale flag; slower captures on every route and width.
- Retry or serialise verify: hides the defect (Carries).

## Q2 pick

Red-first: a case in deploy-core.test.ts that controls the order instead of hoping for load, e.g. the page under capture fires a previous-document load and the current document's load is held open until after the first quiet window (iframe close delayed longer than the window plus margin), run with a deterministic hold on the order rather than wall-clock luck. Exact construction is open for the plan; it must fail on the base and pass after. Plus: the two named cases unchanged, and a loaded run of test:cf-workers-deploy recorded in the report (evidence, not a criterion).

Evidence: better-than-training, unchanged-output.ts captureRoute (onLoad, onFramenav, settle) inspected 2026-10-30; HTML Living Standard "The end" (readyState set to complete, then load fired in the same task), model-knowledge, to cite in the round. Traced stress run under way (20 loops, 12 CPU burners) to confirm which order fails.

Pitfalls: (1) readyState "complete" on about:blank before the commit: removed by requiring the URL pageTask reports to match the committed main-frame URL or by keeping the commit prune; (2) a capture of a page whose load never fires: the existing settleTimeout reports it.

Question I would add: none.
