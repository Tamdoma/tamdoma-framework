# Map merged: live-dilutor-repair (#624)

Sources: map-A.md, map-B.md, map-C.md, map-D.md. HEAD 048383df93 (B: 379f1cc9a5 at finish, no change to inspected files).

## Findings

- M1 Reproduces. `predeploy-dilutor-swap.ts` `main` writes `appendWithdrawal` before `loadSwapContext`. Ideas are planned only over `ctx.neverDeployed`. On an all-deployed network a bound URL exits 0 with the withdrawal written, no idea, and every site in `not_covered`. (A,B,C,D)
- M2 The split sits in the shared opener: `dilutor-opener.ts` `loadSwapContext`, `collectPendingSwapIdeas`, `needsSwapWrite` and `recordSwapIdeas` iterate `neverDeployed`, and `recordSwapIdeas` writes only `baseline: 'none'` rows. (A,B,C,D) `rebalance-dilutors.ts` shares the opener and keeps deployed carriers as keepers by design. (C)
- M3 Downstream already handles a `dilutor_refresh` on a deployed-baseline entry: cadence writes that shape (`run-drip-cadence.ts` `cycleIdeas`), and `prepare-briefs.ts`, `verify-network.ts` `updateFindings` and finalize read ideas from `openCycleSite` with no deployed test. Only the opener excludes deployed sites. (A,B,D) A `dilutor_refresh` needs no withdrawal: cadence and rebalance write them without one. (C)
- M4 `republish.ts` `republishSite` builds the right deployed baseline: snapshot checked against the last completed `09-deploy` output, not the current dist. Cadence's `baselineFor` also compares the live dist, so it refuses a site already rebuilt by the interrupted upgrade (site-8 here). (A,B,C,D on republish; B,C on cadence refusing)
- M5 The named deployed remedy is closed: `verify-network.ts` halts `VERIFY_WITHDRAWN_DILUTOR_LINK` naming "publish cadence" for a deployed page, and `run-drip-cadence.ts` throws `UPDATE_CYCLE_OPEN` while any cycle entry is open, which a republish-driven rebuild has. (D; A,B,C on cadence being network-wide)
- M6 The never-deployed scope was #362's size, not a decision against deployed sites: issues/chart/satellite-frozen-content-repair/forks/dilutor-swap-baseline.md Taken item 2. (D)
- M7 `audit-core.ts` `checkDilutorLiveness` halts `DILUTOR_LIVENESS_UNVERIFIED` on any `challenge` or `unverified` row; `challenge` is not retried. (A,B,C,D)
- M8 Real reply 2026-11-13 22:12Z from this host, Bun 1.4.4, the audit's request shape: `https://jaxpubliclibrary.org/about-library` answered 403 `cf-mitigated: challenge`, server cloudflare. (A,B,C,D) `curl` with its default identity got 200 in the same minute: the host blocks Bun's identity, not the page. (C,D)
- M9 `render-sites.ts` `renderSites` breaks on the first render or audit failure; later sites never render, no comparison runs. (A,B,C,D)
- M10 `update-cycle.ts` `affectedSites` returns only open-entry sites once any cycle exists. A cycle holding only site-8 narrows a later plain `run-sites.ts --upgrade` to site-8 unless the other sites hold open entries or `--sites` names them. (B,C,D; A noted only that content-review touches site-8 alone)
- M11 `prepare-briefs.ts` `planRun`: an open entry with no ideas and an existing `weave-manifest.json` emits no units, so `content-review` re-weaves only site-8's citing pages. (A; D P3 by reading; leaf proves it)
- M12 Live-network eligibility can be stale: `assertFitCurrent` halts `PLAN_FIT_STALE` once cadence appended pages, and the remedy `finalize/dilutor-fit` is model-judged. (D)
- M13 Existing checks pass on HEAD: predeploy criteria 2 and 7 and withdrawal-once tests, `hooks/tests/republish.test.ts` baseline tests, audit `dilutor-liveness.test.ts` challenge cases. (B) Predeploy test criterion 7 already builds a deployed-snapshot site. (C)
- M14 No external API, CLI or paid call is added by any recommended option; content application uses the existing dilutor-choice unit with recorded or synthetic artifacts. (A,B,C,D)
- M15 No open leaf overlaps (`akrogon status`). topic-theme-fit `predeploy-topic-stock-refresh` touches topic stock, not the opener. (B,C,D)

## Locks

- L1 dilutor-liveness Taken Q4: `challenge`/`unverified` terminal, no bypass, runtime default identity; accepted cost "a host that later blocks stops network-build until its sources are replaced". Kept by the swap route; reopened by any skip, override or carry. (A,B,C,D)
- L2 swap-candidate-drain withdrawn-urls Taken 1a: one permanent network withdrawal list, predeploy its only writer, written first so it survives every halt; correction 3a "deployed-site exclusions are unchanged". (B,C,D)
- L3 dilutor-rebalance-fit page-groups: grouped ideas via `groupCitingPages`/`selectSwapCandidates`. (B,C,D)
- L4 dilutor-overlap: cap 3 per URL through one projected tally; its sentence naming cadence as the deployed route is what this chart amends. (B,C,D)

## Options and differences

- Route: extend the one opener to plan the same grouped `dilutor_refresh` on deployed citing sites with the republish baseline (A,B,C,D). Rejected: a second command (B,C,D), targeted cadence (A,B,C,D), refuse only (A,B,C,D), liveness skip on unchanged manifest (A,B,C,D as rejected or N4).
- Withdrawal on the deployed route: keep it, so every citing site is covered and L2 holds (B; A implicit); no withdrawal for a challenge URL, plan the refresh only (C, citing M3 and M8); withdraw only on a dead assertion, a second mode (C as option). D notes the cost: a healthy source withdrawn network-wide forever, and swap volume grows with live networks.
- Pre-write refusals: deployed preconditions (snapshot, baseline, busy cycle) checked before the withdrawal write with the same code (A,D); refuse before the withdrawal when any citing site cannot be planned (C); keep withdrawal-first, preflight before cycle writes (B).
- Cycle placement: append into the site's open entry, create a deployed entry when the last cycle is closed, halt when another cycle is open without this site (C; A,B,D same shape via republish rules).
- Upgrade interaction (M10): the leaf names and proves the resume order: swap, `content-review`, then rerun the upgrade over the original 15 (B,C,D).
- Early liveness: pre-pass with the same `checkDilutorLiveness` over every target before the first render (C,D); render and audit all, halt at end (A); separate and unnecessary for this outcome (B).
- Challenge carry: a `challenge`/`unverified` URL already in the deployed snapshot's `dilutors.json` records and does not halt; dead always halts (D, recommends, N4). Kept terminal (A,B,C).
- Name: rename to `dilutor-swap.ts` (A); keep the name, it is an operator-typed entry (C).

## Proposed split

One framework leaf for the deployed swap (A,B,C,D). Early liveness as an optional independent leaf (A,C,D); none (B). Challenge carry as a leaf only after an operator N4 yes (D).
