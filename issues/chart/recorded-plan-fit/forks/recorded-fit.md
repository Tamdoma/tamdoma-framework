# Recorded-plan fit and the dilutor repair route

## Question

Q1: For a network whose plan is already recorded, which pages does dilutor fit bind (`dilutor-fit.ts` `boundFitInput`, shared by `--preview`, `--freeze`, `--check` and `topic-facts.ts`), and what marks the plan as recorded so a partial plan cannot pass as one?

Q2: When the remedy needs new citations (runbook `rebalance_dilutors` paragraph: "widen fit first ... with its network-research citations step first when the citation pool is short"), how do citations get refreshed on a planned network whose frozen pools were sized under older draw rules (`build-pools.ts` rebuilds every pool and checks each against `requiredPoolCounts`, then runs `parityGate` over `previewSiteDraws`)?

Q3: When a dead dilutor on a never-deployed network still has no replacement after fit is widened (`predeploy-dilutor-swap.ts` `main`: one URL eligible on every citing page, not already linked, under the 3-site cap, every candidate reserved in the tally before the next site), what does the swap do?

Q4: Does this chart change the pre-#462 shared-QA stock itself (#510's shared `topic_cluster` and `question_detail` slugs across local_qa sites), or only the repair route?

### Carries

- Destination (CHART.md): an already-planned network, including one planned before #462, can repair a dead or over-shared dilutor through the runbook remedies, because fit judges the recorded pages instead of redrawing them. #510's repair path is in scope; its identity stays in satellite-walk-unblock's intake and closes when this chart delivers.
- Operator words (INTAKE.md, Source: operator door pane wA:pMT 2026-11-02T18:26:29Z): systems thinking, remove redundant code that breaks things, no patching to infinity.
- Opening map (issues/chart/fixture-clock/slots/map-merged.md, chart 3): Q1 pick agreed by A,B,C,D (fit reads recorded `03-ia/sitemap.json`; draw preview only before planning; no pool-size preflight on that path; same source as `dilutor-opener.ts` `loadSwapContext`). Rejected there: grandfather the pool check; relax the 3-site cap.
- Lock: dilutor-overlap chart (issues/chart/dilutor-overlap/forks/dilutor-overlap.md Taken): per-URL new-site cap of 3 in one shared projected-tally rule; all repairs through `dilutor_refresh` ideas.
- Lock: LESSONS 2026-10-29 drift-locked plan values (learnings/history/2026-10-29-drift-locked-plan-values-fix-at-consumer.md): recorded plan values are drift-locked by `network-plan.ts` `checkDrift`; fix at the consumer or state that existing networks stay.
- Lock: LESSONS 2026-10-29 veto recovery: every recovery path must be legal in the state that needs it.
- satellite-walk-unblock forks/scope-split.md: #510 is finite legacy stock; its release-valve design was left for this door.

## Findings

- Blind notes 2026-11-02: slots/recorded-fit-B.md, recorded-fit-C.md, recorded-fit-D.md; merged with attribution in slots/recorded-fit-merged.md; rebuttals slots/recorded-fit-rebuttal-B.md, -C.md, -D.md; final shape slots/recorded-fit-final-shape.md; focused checks slots/recorded-fit-final-check-B.md, -C.md, -D.md.
- Research (better-than-training, code read 2026-11-02): `dilutor-fit.ts` `boundFitInput` always calls `previewSiteDraws`; `dilutor-opener.ts` `loadSwapContext` hashes recorded sitemaps; `network-plan.ts` stages the home `display_title` as the persona business name after its fit gate hashed the draw's `Home` (line ~938); `build-pools.ts` `main` rebuilds every pool against `requiredPoolCounts` and `parityGate` redraws; `topic-facts.ts` `factsStaleAxis` binds citations; both openers reserve every offered candidate (`admitDilutorUrls`). No outside source applies: the mechanism is this repository's own.
- Measured (B E12, read-only Bun, 2026-11-02): whole-list reservation starves a later site while a valid assignment exists under cap 3. Greedy least-used order also fails a reachable case (rebuttal-B B1).
- Agreed (A,B,C,D): fit binds recorded pages in `boundFitInput`; build-pools touches citations only on a recorded network; leave the pre-#462 QA stock.
- Corrections adopted: marker = any completed `network-plan` entry (C R1); count from the shared digest over the recorded seed (C R2); draw preview gives home the plan's title (B3, C R3, D1); evidence verdict on every recorded network (D3); exact matching across all ideas in a run (B1, D4); capacity charged per new (site, URL) carrier with a site's ideas offered disjoint lists (C F1, final-check B, D2); case-insensitive dedupe on append (final-check D3); committed fixture bindings re-recorded in the leaf (final-check D1).
- Refuted: D "facts do not bind citations" (`factsStaleAxis` line 379); D "network-plan has no checkDrift" (`network-plan.ts` `checkDrift` line 297).

## Taken

A's pick (autopilot) 2026-11-02: Q1 1a, Q2 2a, Q3 3c with 3a diagnostics, Q4 4a, as written in slots/recorded-fit-final-shape.md plus the final-check corrections above.

- Q1: one page-selection function serves `boundFitInput` (preview, freeze, check, topic-facts), `loadSwapContext`, the `network-plan.ts` fresh-plan fit gate and the `build-pools.ts` evidence verdict. Recorded = the ledger `phase_log` holds a `completed` `network-plan` entry; then every config site's `03-ia/sitemap.json` must load, else halt naming site and file; otherwise today's draw. Recorded pages in config order, no pending appended pages. Count = the existing digest formula over the recorded sitemap `seed` and config range, one exported function. The draw preview gives home the same title network-plan stages. `pagesHash` fields unchanged. Reason: one source for pages removes the producer/consumer split that makes every newer draw rule break repair on older plans. Rejected: grandfather the pool check (redraw still refuses), fallback on preview failure (silent second source), echo recorded files from the draw (blinds `checkDrift`), marker on latest entry or on dilutors.json (a failed replan or an absent file would un-record a good plan), dilutors.json row length as count (second file, absent rows).
- Q2: on a recorded network `build-pools.ts --check` validates `citations.json` only and runs the fit evidence verdict against recorded pages, update cycles or not; no pool needs, no redraw. Build mode appends accepted new citation observations, deduped case-insensitively against the frozen file, through the existing probe gate and body builder; old entries and `pools/**` byte-identical. After an append `--check` exit 4 names fit, then facts. Runbook remedy order: citations refresh, fit, topic-facts, rerun the remedy. SKILL.md route and `discovery/search-pools-citations` name the recorded-network refresh. Rejected: top up and rebuild pools (moves planned slugs), separate script or flag (second copy of probe rules), hand-edit.
- Q3: one candidate selector in `dilutor-opener.ts` for both openers. Pass 1 finds one candidate per idea across the whole run by exact capacity matching: a URL's capacity is the cap minus its projected carrier sites, a site already carrying the URL uses none, and a site's ideas never share a candidate. Pass 2 extends lists round-robin from leftover capacity under the same rules. Every offered URL is reserved (dilutor-overlap K2/K7 kept). True exhaustion halts before any write naming each exhausted site with counts after each filter; its remedy is Q2. Rejected: removal terminal (new outcome across four surfaces; Q2 now gives exhaustion a remedy), greedy refusal only (leaves the four-site impossibility), list bound of 3 (reuses the site-cap constant for another meaning). Cost: a list from leftover capacity can still miss the only body-suitable URL; the choice unit's `null` shows it (rebuttal-B B2).
- Q4: repair route only; recorded QA pages stay; #510 closes as "route repaired, shared QA stock accepted".
- Standing dissent: C wants the removal terminal composed after fair share (rebuttal-C R4) and a named exposure for update replans (kept in Off route). B notes matching plus extension still trades body suitability (B2). D wanted a list bound of 3 (rebuttal-D 4).

Correction 2026-11-02 after implementer leaf review (slots/leaf-review-B.md, -C.md, -D.md), A's pick under autopilot:
- The draw-preview home-title alignment leaves scope: it changes the pages hash of committed unplanned fixtures and the pilot-trials snapshot re-records only through a real research session (B L3, D 2). A fit frozen before planning on a business-name-home network goes `STALE pages` after planning; the recorded refit repairs it in one judgment cycle. Recorded in CHART.md Off route. Dissent: B3, C R3, D1.
- fair-share-candidates: pending ideas from earlier runs count for a site's disjoint lists, and the opener leaves out a site already holding a pending idea for the same replace URL before selection (B L2, C F1); criterion 1 bounds only URLs offered in the run (B L1).
- recorded-fit-pages: the recorded branch returns a certified `DrawPreview` shape for both `assertPreviewUsable` copies (D 3); staged-network fit callers are named consumers (C F3).
- recorded-citation-refresh: recorded modes keep `assertPoolsSmellClean` on citations and `shortageLines` on recorded counts (D 4).
- Chain: none. No leaf's output data is consumed by code another leaf changes; citations keep their frozen shape and existing readers. recorded-citation-refresh depends on recorded-fit-pages for code (the marker and selection), carried as blocked-by (B L4 answered).
- Set aside: D 1 cites scope, files and symbols the drafts do not contain (`check-content.ts`, `openPredeploySwapCycle`).
