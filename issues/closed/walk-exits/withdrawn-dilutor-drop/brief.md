# Brief: withdrawn-dilutor-drop

## What

A page of an affected site that links a withdrawn dilutor URL with no fitting non-withdrawn candidate leaves the plan and the page through the existing `outbound_link_unplanned` links repair. `predeploy-dilutor-swap.ts` opens a refresh idea with an empty candidate list instead of halting `PREDEPLOY_NO_CANDIDATES`. Verify's and finalize's apply pass drops the URL from the page's planned dilutors and records the idea `{status: 'applied', slugs, dilutor_url: null}`, and update replans honor that record. Swaps with fitting candidates, and null choices for URLs that are not withdrawn, behave as today.

## Why

#1003: after a withdrawal with no fitting replacement, content-verify recorded `NO_REPLACEMENT_CHOSEN`, left the URL planned and linked, and halted `WITHDRAWN_DILUTOR_LINK`. The halt's remedy names a predeploy rerun that halts `PREDEPLOY_NO_CANDIDATES`, so the walk had no exit except hand-editing `dilutors.json`.

## Done-criteria

1. For a withdrawn URL whose candidate selection ends empty at any stage (eligibility, already linked, cap, reserved, or blocked by another idea), and for a pending idea drained to no candidates, predeploy records the withdrawal, opens or keeps a refresh idea with an empty candidate list, and exits without `PREDEPLOY_NO_CANDIDATES`. (A,B)
2. On a never-deployed site, in one content-verify run, a page (A,B): that links a withdrawn URL whose idea has a null choice or no non-withdrawn candidate loses the URL from its `dilutors.json` entry, keeping the row even when empty, and from the manifest links and `placed_dilutor_urls`. Its idea is recorded `applied` with `dilutor_url: null`, the page gets an `outbound_link_unplanned` repair, and no `WITHDRAWN_DILUTOR_LINK` halt is raised.
3. After that repair removes the link, finalize and the next content-verify pass with the page carrying one dilutor fewer, and finalize does not restore the URL from the brief's dilutors.
4. A stored `rejected / NO_REPLACEMENT_CHOSEN` idea whose URL is withdrawn resolves as a drop in an open cycle site. When its cycle site is no longer open, the predeploy rerun opens a fresh idea, and `REBALANCE_SAME_CANDIDATES` does not refuse it.
5. No `dilutor_choice` unit is emitted for an idea whose candidate list holds no non-withdrawn URL.
6. An update replan of a network holding a null-URL applied record reports no `PLAN_DRIFT` and no `DILUTOR_SWAP_SOURCE_MISSING`, including when other eligible URLs remain in the pool for the dropped page.
7. A null choice for a URL that is not withdrawn still records `rejected / NO_REPLACEMENT_CHOSEN` and keeps its link, and a withdrawn URL with a fitting candidate is still swapped.
8. A pending idea whose candidates include a withdrawn URL and a usable one still halts `WITHDRAWN_DILUTOR_LINK`, and one predeploy rerun leaves it with only usable candidates and a choice unit. (A,B)
9. On a deployed site with an open cycle, finalize records the same drop for the idea, and content-verify raises no `WITHDRAWN_DILUTOR_LINK` halt for that page once the drop is recorded. (A,B)
