# Merged map: ranked-opening-run (#558)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (B,C,D)

- Stock: one earned `ranking.order` per city (here the same head in three cities, client at rank 1), and the runs printed on ranked pages. Flows: `planSitePlacements` gives every `review_or_comparison` site a rank placement and one `planned_topn_slug`; `briefJson` passes full `provider_context` with no window; writers choose; assembly enforces contiguity and, on the planned page, client inclusion.
- Broken loop: #544 permitted windows but no producer assigns one, so writers default to rank 1, and the operator is the first detector (B,C,D). On planned pages, client rank 1 plus inclusion plus contiguity forces start 1 (B,C,D).
- (D) `verify-network` `checkPage` never runs `rankedListItems`, though `REPAIR_CODE_SUBROUTINE` maps `ranked_list_*` codes.
- (B E10) local proof: markdown-it with `html:false` renders source items 1, 3, 5 as a plain `<ol>` numbered 1, 2, 3, so gapped ranks print false numbers.

## Q1. Planned pages where the client is rank 1 (differ)

- O1 vary run length only (rejected as the systemic fix by B,C,D: every length keeps the shared opening).
- O2 (B pick) drop contiguity: an ascending selection of earned ranks with gaps, the client in its own item. Cost: a sparse-rank representation that renders true numbers (E10), locator and audit indexing changes; risk of looking like cherry-picking (C).
- O3 (C pick) planning gives fewer review sites a rank placement (for example one per shared ranking head), the others take home or footer placement; remaining rank pages vary length. Cost: a link-strategy change, and planned networks change only on replan (7a) (C,D).
- O4 (D pick) client inclusion applies only when the assigned window covers the client's rank. Otherwise the rank placement's client link sits in the methodology prose that already names the client's evidence; one planned page per shared head keeps rank 1. Cost: `evaluateClientLinkPlan`, `page-kind-topn_list.md`, `repair-links.md`, assembly and the link payload checks accept the prose location only when the window excludes the client (D). (B) rejects this as changing what a rank placement means.

## Q2. Who assigns windows (agree)

- (B,C,D pick) prep assigns each ranked page a deterministic window (start and length) across the network per city order, carried in the brief and in repair briefs; assembly refuses a printed run that differs from the brief. (B) preserve peer selections and allow honest repetition when the order is too short. (C F3) rotate start and length together; promise "no two pages print the same run where the order allows", not "no shared names". (C F4, D) comparison tables print the same run and need the same assignment.
- (B,C) no network gate or judge. (D 3a) verify runs the ranked checks that already exist and checks a window mismatch, so written networks route to repair.

## Q3. Written networks (agree on route)

- (B,C,D) prep or content-verify rerun derives windows for briefs that lack them, and existing repairs regenerate affected bodies; no body transform or new command. (C) an O3 placement change needs a replan first.

## Where slots differ

- Q1: O2 (B), O3 (C), O4 (D). Q2: whether verify gains the window-mismatch check (D) or only assembly enforces it.
