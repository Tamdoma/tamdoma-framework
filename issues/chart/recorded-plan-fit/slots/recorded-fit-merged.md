# Merged notes: recorded-fit (A merge of A, B, C, D blind notes, 2026-11-02)

Tags name the seats holding a line. Peer files: recorded-fit-B.md, recorded-fit-C.md, recorded-fit-D.md in this folder.

## Q1: which pages fit binds on a recorded network

- O1a Recorded pages inside `dilutor-fit.ts` `boundFitInput`, so `--preview`, `--freeze`, `--check` and `topic-facts.ts` `boundFactsInput` all move together; draw preview only for an unplanned network. (A,B,C,D)
- O1b Grandfather the pool check, keep the redraw. Rejected: the redraw is the second refusal (`excluded_qa` in `previewSiteDraws`). (A,B,C,D)
- O1c Fall back to recorded pages when a preview fails. Rejected: two sources with a silent switch. (A,C)
- O1d Make `previewSiteDraws` echo recorded files. Rejected: disables `network-plan.ts` `checkDrift`. (D)
- Marker for "recorded":
  - M1 latest `network-plan` phase_log entry `completed` plus every config site has a valid sitemap and dilutors file. (B)
  - M2 ledger exists, some `completed` `network-plan` entry, every config site has a loadable sitemap. (C)
  - M3 every config site has sitemap and dilutors.json, no `.plan-tmp`, latest `network-plan` entry not `failed`; empty phase_log allowed so staged test networks pass. (D)
  - A: M1. A completed plan run is the ledger's own fact; files alone cannot tell a half-renamed first plan (C, B E5). D's reason for allowing an empty phase_log is fixture convenience, not a production state.
  - Partial state (some files, or completion with missing files) halts naming the missing site/file instead of drawing. (A,B,D) C keeps the draw path for anything not recorded.
- Page count per recorded page:
  - K1 `04-content/dilutors.json` row length, recorded actual. (B,D)
  - K2 `digestMod(slug|sitemap.seed)` from the recorded sitemap seed and config range. (C) C: count only guides the judge; `buildEligibilityFile` does not enforce it.
- Appended pages of an open cycle: D runs `appendUpdatePages` over the loaded sitemap; B leaves pending articles with the proposal/plan mechanism; C sets `appended: []`.
- Home title: `network-plan.ts` stages `home.display_title` as the persona business name (line ~938) after its fit gate hashed the preview's `Home`, so a fresh fit is stale to `loadSwapContext` on any network planned after that change. Recorded binding removes it for planned networks. (C P1, D Pitfall 1; A confirmed by grep 2026-11-02)
- A addition: one selection function decides the pages for every fit producer and consumer (`boundFitInput`, `loadSwapContext`, `network-plan.ts` fresh-plan fit gate, `build-pools.ts` `parityGate` evidence verdict), so producer and consumer cannot split again. (A; D proposes changing network-plan's gate, C U1 asks)
- Keep `pagesHash` as is (slug, display_title, page_kind); widening it invalidates every artifact. (B Q6)

## Q2: new citations on a planned network

- O2a On a recorded network, `build-pools.ts` touches citations only: `--check` validates `citations.json` and the evidence verdicts, skipping `expectedFiles` pool needs and the `parityGate` redraw; build writes only `citations.json`, `pools/**` byte-untouched. (A,B,C,D)
- Merge rule: append new probed URLs to the existing frozen entries, keep old entries byte-identical; never rebuild citations from observations alone, since frozen entries carry no probe block and old observations may be gone. (A,B,C) D writes citations from observations without stating merge.
- Route: the citations part of `discovery/search-pools-citations` runs as an explicit refresh on a recorded network, without the `EMPTY` condition and without re-collecting other pool kinds; SKILL.md and the runbook name it. (A,B,C,D)
- Rejected: top up QA pools and rebuild all (A,B,C,D: moves planned slugs, drift lock); a separate citations script or `--citations-only` flag (B,C,D: second copy of probe and schema rules); hand-edit (A,B,C,D).
- Facts binding: `topic-facts.ts` `factsStaleAxis` includes `citations` (line 379), so an append makes facts `STALE citations`. (B,C; A confirmed 2026-11-02) D's claim that facts do not bind citations is wrong. C: `prepare-briefs.ts` and `verify-network.ts` load facts without checking the binding, so stale facts do not block the swap loop.

## Q3: no replacement after widening

- Scarcity cause (measured): both openers reserve every offered candidate in the tally before the next site (`admitDilutorUrls(ctx.tally, siteId, candidates)`). With four or more citing sites sharing eligibility, the first three reserve every shared URL to the cap and the fourth gets none, whatever the pool size. (B E12 measured probe, C, D)
- O3a Keep the refusal; add per-filter counts (intersection, linked, cap, reservation). (B)
- O3b Empty `candidate_urls` means remove: unlink the dead link, delete its dilutors.json entry; touches `applyDilutorSwaps`, `resolveCycleSite`, `applyDilutorResolutions`, the assembly swap guard. (C)
- O3c Fair share: rank takeable candidates by fewest projected carriers; pass 1 gives each citing site one, pass 2 extends lists from leftover capacity; every offered URL is still reserved (K2/K7 kept); one shared selector in `dilutor-opener.ts` for both openers; halt only on true exhaustion with per-filter counts. (D, two-pass from D Pitfall 1)
- Rejected: relax the cap (A,B,C,D: lock, verify `DILUTOR_SITE_OVERLAP`); per-page replacement (B,C: needs page-scoped ideas); stop reserving (B,C,D: K2 lock).
- Against removal: `null` already means rejection; removal is a new outcome across four surfaces; D cites dilutors schema `minItems: 1` and the count range enforced by `prepare-briefs.ts`. (B,D)
- A: O3c with O3a's diagnostics. Pass 2 keeps today's whole remaining list (no new per-idea constant), so the only change is the guaranteed first pick per site.

## Q4: pre-#462 shared-QA stock

- O4a Repair route only; recorded QA pages stay; state it in the #510 closure. (A,B,C,D)
- Remaining exposure, recorded only: an update-cycle replan of an affected pre-#462 local_qa site still redraws in `network-plan.ts` under `excluded_qa` and can halt on pool size. (C P2, D Pitfall 1) D proposes `previewSiteDraws` loading recorded base sitemaps for affected sites; A: no report shows it, not needed for this destination.

## Open questions raised

- B Q5: crash during a later replan leaves files newer than the last completed entry; no journal added. (B; C P3 same)
- C Q3 U1: should the removal terminal also apply to rebalance? (moot unless O3b)
- C Q2 U1: re-probe frozen citations on refresh? (A: liveness audit owns it)
- D Q1 unasked: why does network-plan rewrite the home title after its fit gate? (A: removed by the shared selection function on planned networks)

## Where seats differ

- Marker strictness: M1 (B, A) vs M2 (C) vs M3 (D).
- Count source: dilutors.json length (B,D) vs digest (C).
- Q3: keep refusal (B) vs removal (C) vs fair-share selection (D, A).
- Facts binding citations: D says no; code says yes.
