# Review unit

## Question

Q1 Which routes does the model look at in the browser review? (a) the first member of each page file plus custom and status pages; (b) per page file, the smallest member set whose measured section structure shows every section shape, plus custom and status pages, plus any member whose existing measurements are outliers on the first screen or the 360 px width; (c) one member per distinct section order.

Q2 Where does the #804 look live, and what does the reviewer see? (a) in the existing finished-site review, with full-page scrolled tiles for looked-at pages and `product-first-screen` widened to every page with a main action; (b) a new build-verify script gate comparing rendered sections with bindings; (c) each assembly worker opens its own template in a browser.

Q3 When is a looked-at page judged again? (a) keep the build-input key; (b) when its rendered capture (tiles and measured JSON without run-volatile fields) or a judging input changed, with capture made deterministic and `site-capture`'s `route-verdicts` use removed; (c) a per-route asset dependency graph; (d) never carried: judge every looked-at page every round.

### Carries

- Locks: forks/seed-804.md, seed-827.md, seed-828.md, seed-829.md (`### Charting proofs for site-review-rerecord-by-unit (A, 2026-11-22)

Run under that leaf's N2 grant (readiness.yaml), framework 79ddb36cf2, bun 1.4.5, Claude Code 2.1.330, identity: door seat A on this host with the claude CLI login (value never read).

1. Driver CLI surface, free. `SITE_REVIEW_CASE=bogus bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` exited 1 with "capture: SITE_REVIEW_CASE must be acceptable or unacceptable, got bogus" before any launch. Cleanup: none, nothing written. Limits: launches nothing; does not prove a session completes or that the carry round the leaf adds runs.
2. Existing replay, free. `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`: 26 pass, 0 fail, 377 expect() calls; the file replays the 2026-10-16 recordings through `gate-repairs.ts emit` and per-producer `batch-lane.ts repair`. Cleanup: none, read-only. Limits: old per-route recordings only; acceptance of the new cause-keyed recordings stays the leaf's criterion 1.
3. Paid launch, smallest call with the driver's argv form (`buildArgv` in `.claude/workflow/scripts/lib/session-trace.ts`): `claude -p --output-format json --model claude-sonnet-5-5 --effort medium "Reply with the single word ok." --max-budget-usd 0.10 --allowedTools Skill`, run in an empty scratch folder. Exit 0, `is_error` false, `subtype` success, result "ok", 1 turn, modelUsage `claude-sonnet-5-5` only, cost 0.081 USD. Cleanup: scratch folder removed. Limits: no skill dispatch, no hooks, no consumer repo and no session collection; proves only that this host's login launches the pinned model through `claude -p` with this argv form and is not refused.

## Taken`); signposts 2a, 3a, 5a, 6a (forks/signposts.md).
- Related: forks/findings-and-exit.md (findings shape and carry interact), forks/inline-html.md.
- No operator corrections.

## Findings

Charting observations (A, 2026-11-22, read only, no cleanup needed): `find <Buffalo>/.spec/workspaces/website/logs/testing/test-verify -name capture-manifest.json` gives 9 manifests, each 134 routes, 0 `reused: true`, `png_sha256` on every capture; a measured `*-360.json` holds `structure_signature`, `overflow_x_px`, `first_screen`, `action_inventory`, `section_surfaces`, `timings`; Buffalo `website/.page-map.json` exists. Limits: first-screen PNG hashes only, 8 of 9 dists gone (B D10), so they replay instability, not the new key.

Rebuttals: ../slots/forks-rebuttal-B.md, forks-rebuttal-C.md.

See ../slots/map-A.md, map-B.md, map-C.md (blind maps that answered these questions, used as the fork's blind notes) and ../slots/forks-merged.md.

## Taken

A's picks under full autopilot, 2026-11-22: Q1 b, Q2 a, Q3 b, with these binding parts.

Q1 b. Every route gets a light structural measurement at 360 (`structure_signature`, `first_screen.actions` bounds, viewport width), no screenshots, focus walk, JS-off reload or cards (C rebuttal 1). Per page file with 2 or more routes in `.page-map.json`, a script picks the smallest member set showing every section shape in `structure_signature`, ties broken by members already judged whose render is unchanged, then path order (B D6). Every custom page and every status page is looked at. A member whose `first_screen.actions` bounds leave the viewport width (left below 0 or right above the viewport) is added (B D3: the viewport is the one right answer; "below the first screen" stays the model's call). A script choosing what gets looked at is coverage, not a verdict. Accepted misses, written into `unproven`: a defect inside one section on an unlooked member with the same structure (the Kenmore double grid, B D1), and `rhythm` seams only on looked-at members (B D5). Reason: signpost 2a and the operator's cost goal; b looks at the majority layout of each family where a looks at the first member's (B D2, `[...service_location].astro` 18 of 29 share an order `/ants` lacks). Rejected: a (misses layouts), c (61 looks, about half the saving).

Q2 a. The look stays in `finished-site-review.md`. Looked-at pages get full capture at 360 and 1440 with full-page scrolled tiles. `product-first-screen` becomes a first-screen judgment on every looked-at page with a main action; the model names the main action (reporter text, not operator words, so no script bound). Runtime judgment names are closed to the Step 2 table; framework leaves still extend the table (C rebuttal 5). Reason: no new step or gate (locks #827-#829), removes the site-local tile and census scripts a walk rebuilt. Rejected: b (needs a render contract that does not exist, adds a gate), c (no per-unit build). C's positional `images[i]` check goes to Off route (B D15, C rebuttal 4).

Q3 b. A looked-at page is judged again only when its render key changed: the tile hashes plus the measured JSON fields Step 2's table names as evidence, one field list that the doc and the script both read (B D8), plus the judging inputs (design inputs, checklist doc, capture code, settings). Same-origin URLs are recorded origin-relative at the source, so the server port never enters a capture (B D8, C rebuttal 2). Looping animations are held at one fixed time stated by the leaf, at which the element is visible, in the site-capture screenshot path only (B D9). `site-capture`'s `route-verdicts` use, its store file and the `capture_ids` pair go. A carried page's record carries its findings forward by cause id (B D17). Reason: carry by render removes re-judging unchanged pages, which raised new nits every round. Rejected: a (#827 stays), c (one shared CSS chunk renames every route's link), d (breaks the stop rule, B D7, C rebuttal 2).

Standing dissent: none on the picks; C's first-member objection to a is satisfied by b.

Correction 2026-11-22 (A, after final checks ../slots/forks-final-check-B.md C1, C7 and forks-final-check-C.md 2): the tie-break uses what exists before full capture: prefer members the previous review looked at whose light 360 measurement is unchanged, then path order; carry is confirmed by the render key after full capture. The sample holds at least one look per page file and composition template pair (`checkCompositionParity` in `composition-checks.js` allows one route file serving several families). Every Buffalo `layout_shape` is `block`, so "every section shape" means every section name there (B, not a conflict).
