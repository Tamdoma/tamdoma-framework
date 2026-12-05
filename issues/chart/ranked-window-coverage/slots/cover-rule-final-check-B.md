# cover-rule, slot B final-shape check

Checked 2026-12-03 by hand against `ranked-window.ts` `assignRankedWindows` and the three test files. No code run.

## F1 · The client-absent case cannot equal "today's non-covering result" in every page order

- Case: order of 8 with no client in it, group order [non-planned `a`, planned `b`], no fixed windows.
- Today: `coverTarget` is null, one loop in group order. `a` gets 4-8, `b` gets 5-8.
- Final shape: step 3 puts planned pages first and step 4's empty planned pool falls back to all candidates. `b` gets 4-8, `a` gets 5-8.
- The windows swap. A test written with a non-planned page ahead of a planned page and asserting today's exact windows fails.
- Removal: word the case as "no window covers, every page gets a valid window, openings distinct". Do not assert equality with today's result. No rule change needed.

## F2 · The `verify-network.test.ts` rewrite is missing two forced assertion changes

- Test: "a pre-change network is checked against the network-wide assignment and its repair briefs carry windows".
- The final shape names only `site-2/top-b1` `ranked_window` becoming `{start: 1, length: 5}`.
- The same test also asserts on the mismatch finding text for that page: `itemsFor('site-2/top-b1')` must include `start 5` and `length 4`. With the new window the detail from `checkRankedList` reads "expected start 1 length 5, printed start 1 length 3". Both assertions fail.
- Forced change: those two become `start 1` and `length 5`, and the comment above them ("the others take the first distinct non-covering openings") is rewritten.
- The rest of that test holds: `rank1Body` prints 1-3, so `top-b1` still gets a `ranked_list_window_mismatch` repair, and `top-a1` `{1,5}` and `top-a2` `{4,5}` are unchanged.

## No defect

Everything else. Worked by hand under the final rule:

- #1008 shape gives 4-8, 3-7, 2-6.
- `ranked-window.test.ts`: "deterministic", the first half of "fixed windows are preserved", "a short order repeats openings" (windows start 1, 2, 1) and "orders with different content" pass unchanged.
- `prepare-briefs.test.ts`: the peer `{3,4}` reservation test, "one- and two-provider orders keep repeated clamped windows" and "a four-provider order repeats openings" (start 1, 2, 2) pass unchanged. The two named rewrites are the only forced ones I found there.
- `verify-network.test.ts` `{start: 8, length: 5}` footer-placement case is non-planned with unused openings, so it is unchanged.
- `one-client-link-e2e-runner.ts` has one rank site and builds its body from the brief window, so it is unaffected.
