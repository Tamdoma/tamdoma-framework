# Assigned windows

## Question

1. How do planned rank pages stop sharing the client-led opening? 1a (rec) client inclusion applies only when the page's assigned window covers the client's rank; otherwise the rank placement's one branded link sits in the methodology sentence that names the client's evidence; 1b gapped earned ranks; 1c fewer rank placements at planning; 1d run length only.
2. Who chooses each ranked page's window? 2a (rec) content prep assigns a deterministic window (start and length) per ranked page across the network, carried in briefs and repair briefs; 2b writers; 2c a network uniqueness gate.
3. Where is the printed run checked? 3a (rec) one shared ranked-window check used by assembly and network verification; 3b assembly only.

### Carries

- Signposts (forks/signposts.md, Taken): 1a, 3a, 5a folded into 1a (never reorder earned ranks, no new judge), 7a; findings on the forced rank-1 start (B,C,D).
- Prior chart issues/chart/ranked-provider-lists/forks/ranked-data.md Taken (#544 window permission, ranked-list-window).
- Intake #558 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A,B,C,D) #544 permitted windows but nothing assigns one, so writers default to rank 1 and no gate sees the repeat. On planned pages, client rank 1 plus inclusion plus contiguity forces start 1.
- (B E10, D) markdown-it with `html:false` and the frozen renderers number a gapped list 1, 2, 3, so gapped ranks print false numbers.
- (C, D) `planSitePlacements` gives every review site a rank placement, and recorded link plans and designs freeze it, so a planning change reaches written networks only on replan.
- (B, D) `assertPageLinks` and `authoredClientLinkFindings` already accept the client URL in body prose on the planned page. `evaluateClientLinkPlan` and assembly require it inside the client's item.
- (B, C, D) `verify-network` `checkPage` never runs `rankedListItems`, so a written network re-entering content-verify gets no ranked repair route. The ranked check is inline in `assemble-page.ts`.

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. On a planned rank page whose assigned window covers the client's earned rank, the client stays in the list, and the branded link sits inside the client's item as today. Where the window excludes the client's rank, the list prints only the window, and the page's one branded client link sits in the methodology sentence that already names the client's evidence. That is the same planned slug, anchor, target and single link, outside any footer. Assembly, `evaluateClientLinkPlan`, the one-client-link runner, the topn_list template and `repair-links.md` accept the prose location only when the window excludes the client's rank. Lists stay contiguous with true `<ol start>` numbering. Reason: signpost 1a (removes the rule that forces the shared opening, with no renderer or planning change), 5a (ranks and numbering stay true), 7a (recorded link plans and designs are untouched). B conceded from 1b to 1a. Rejected 1b (false rendered numbers or a new representation), 1c (written networks only change on replan), 1d (keeps the shared opening). Standing dissent (C): a prose link is not a rank placement in link-value terms. Accepted cost: on excluding pages, the client link no longer sits inside the ranked item.
- 2a. Content prep assigns each `topn_list` page a window `{start, length}` from its city's `ranking.order` with one deterministic network-wide assignment per city order. Pages sharing an order get distinct starts where the order allows, and at most one planned page per shared order gets a window covering the client's rank. When the order is too short, honest repetition is allowed, and no provider is invented. Peer sites' written windows are read, not changed. The window rides in the brief and in `repairBrief`, which derives it for legacy briefs and inputs with no prep brief. The intro states the range in words, as today. Reason: 1a (one producer decides once); B D3 and C F3 on capacity. Rejected 2b (the #544 state) and 2c (a gate with no feasible producer).
- 3a. The ranked check moves out of `assemble-page.ts` into one shared function. Assembly and `verify-network` `checkPage` both call it, checking contiguity, true numbering, the brief's window, and client inclusion or the prose link per 1a. Findings route through the existing `ranked_list_*` repair codes. Reason: 1a (one check, no second derivation, C) and 7a (a written network re-entering content-verify gets repairs, D). Rejected 3b. No cross-page uniqueness comparison is added.
- Off route: comparison tables print the same run with no ranked check behind them (C F4, D). Not charted here.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a, 2a and 3a with no new mechanism:
- 2a placement (B S1, C F1, F2, D 1): one shared assignment function takes the network's ranked-page inventory (every configured site's sitemap `topn_list` pages), the dossier, and windows already on disk. Prep's `main` computes it once before the affected-site loop and passes each page's window into `briefJson` through `SiteInputs`. Verification's `main` computes the same result before the site loop for pages whose brief lacks a window, and `checkPage` and `repairBrief` consume it. `repairBrief` copies and derives nothing.
- 2a feasibility and length (B S2, C L1): each window prints 3 to 5 providers, clamped to the order. Written peer windows are preserved and never rewritten. The assignment gives distinct opening runs (the first four printed providers) and at most one client-covering planned window where feasible after accounting for peers. When no feasible assignment exists, honest repetition is allowed, without changing peers or earned ranks.
- 2a legacy context (B S3): for a legacy or absent prep brief, the planned client link, effective client URL, client name and planned top-N slug are projected from the existing link plan and dossier into check and repair context, so a no-prep planned-page repair assembles with its required link.
- 2a schema (C F8): the brief field is `ranked_window: {start >= 1, length >= 1}`, on `topn_list` briefs only and optional in `page-brief.schema.json`.
- 1a location (C F3, F5, L2, D 3): on an excluding window, the client link sits in a body paragraph outside the ranked list and outside any footer whose text names `ranking.label`. Assembly and verify check that paragraph test, and that the client is absent from the list. The rendered audit (`evaluateClientLinkPlan`) judges by the printed list: when the list's start and length exclude the client's rank `k`, it accepts that paragraph and fails a footer anchor or a client item in the list. The topn_list template's provider-named anchor rule exempts the planned client link (D 3). The one-client-link runner builds each top-N body from its brief's window (B L2, C F7, D 3).
- 3a gates and codes (C F4, F6): the shared check takes whether a client link is expected, and assembly passes no expectation on a refused injection, an absent effective link or a swap repair, as today. A window mismatch emits one new code, `ranked_list_window_mismatch`, naming the expected start and length. It maps to `links` in `ITEM_KIND` and is worded in `repair-links.md`. `ranked_list_numbering` keeps the `<ol start>` meaning.
- Proof limits (B L3, C L6, D): fixture bodies prove prep, assembly, verification and audit mechanics. No committed recording replays the changed ranked writer or repair instructions, so writer behavior under them is unproven by this leaf. A consumer test pins the template phrase "starting at any rank" (D).
