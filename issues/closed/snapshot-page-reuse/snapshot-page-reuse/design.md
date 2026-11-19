# Design: snapshot-page-reuse

## Binding decisions, verbatim

From issues/chart/satellite-build-blockers/forks/update-draw-replay.md, Taken (A's pick under autopilot, 2026-11-18): **1a**, by signpost 2a. Redrawing a deployed site and comparing it with its snapshot cannot prove anything the deployed pages do not already settle, and every carried field so far (kept persona, contact pair, `retained_url_slugs`, snapshot titles) was a patch on that redraw. Fresh draws and checkDrift on every other staged file still catch real drift.

1. A site is covered when `snapshot !== null` and `<snapshot.tree_root>/03-ia/sitemap.json` exists (same predicate as kept personas, `site-draws.ts:698-702`). A covered affected site does not call `generateSitemap` for its drawn pages: the snapshot's drawn pages are the draw result. A site that is not covered draws exactly as today, all-peers exclusion kept (brief-6f.md:5). The `artifact_root` fallback (`site-draws.ts:900-904`) never makes a site covered.
2. Before cycle ideas re-append, the reused page list drops exactly the effective emitted `new_article` slug set (the set `network-plan.ts:1424-1428` builds), so an already-emitted article keeps its position exactly once on cycle 2.
3. Covered sites' record ids and QA slugs are reserved before any fresh draw in the run, whatever their config position.
4. Accepted property: a covered site's pages do not follow pool edits after deploy; pool edits reach only fresh draws. What still catches drift: checkDrift on schema, link-plan, slot-plan and appended pages; recorded networks do not rebuild pools (`arch-discover-providers/SKILL.md:106` at fbc38bcc00, `:103` at c16a8faeb4).
5. `network-plan.test.ts:1671` is rewritten: a pool edit on a covered site plans with byte-equal drawn pages and no halt. `:1687` keeps its atomicity property (no final-path change after a second-site halt) using a drift source 1a still detects, such as a recorded link-plan anchor (`:1727`).
6. Done-criteria cases (a) to (d), each failing at head, and the per-site equality of drawn pages and `record_draws` with the initial plan's preview. (corr B, C, D: both sites in (a) covered; cycle 2 run in the peer configuration that reproduces the redraw failure; equality stated against the initial preview because update runs compute no pages hash, `network-plan.ts:1289`.)

Rejected: 1b (a site added in a later plan run has no reconstructible prefix, and the redraw stays as a drift input); 1c (a fourth carry rule in joint selection); config-order exclusion plus trailing-peer retry for uncovered sites.

Held dissent: slot B holds 1b and the old pool-mutation property, recorded here as decision 4. Slot B also asked for a halt when a snapshot lacks its sitemap. That is excluded because head treats a snapshot missing a file as not carried (`site-draws.ts:701`), and decision 1 keeps that behavior.

Signposts: issues/chart/satellite-build-blockers/forks/signposts.md (2a delete a check that cannot prove its claim; 4a one passing and one failing case; 7a one leaf per root mechanism).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: this is a bug fix, so criteria 1 and 2 show red at head first (charting proof P686-1 observed both halts) and green after. Criteria 3 and 4 are consequential edge cases with one right answer written here. Criterion 5 replaces the false "changed pools halt" expectation with its reason (decision 4), and keeps the atomicity regression guard on a drift source that still fires. Fixtures are synthetic pools and scrubbed synthetic domains inside the existing `network-plan.test.ts` temp-root helpers. That is not machinery. There is no model or outside stage and no live run.

## Leaf architecture

- Owned: `.claude/skills/_shared/scripts/site-draws.ts` (`previewSiteDraws` update-mode branch, exclusion and reservation seeding), the update-mode tests in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` and `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` as the plan finds them.
- Interface kept: `previewSiteDraws` input and output types; `SiteDrawResult.sitemap`, `appended` and `record_draws` keep their shapes. `runPlan` and `checkDrift` in `network-plan.ts` stay unchanged unless the plan finds a consumer below that needs a change.
- Consumers of the changed state:
  - `network-plan.ts` `checkDrift` reads the staged sitemap against the snapshot. A covered site now passes the sitemap comparison by construction. Schema, link-plan and slot-plan comparisons still run.
  - `network-plan.ts` kept-persona and dilutor-preservation paths already carry `persona.json` and `dilutors.json`. Nothing changes there.
  - `site-draws.ts` snapshot title carry and `retained_url_slugs`: for covered sites these become redundant. Open for the plan: delete them for the covered path only when no uncovered caller still needs them.
  - Fit inputs: `plannedFitSites` in `site-draws.ts` maps snapshot titles onto each draw's pages for the fit input and reads the preview `sitemap` for covered sites (D). `dilutor-contract.ts` hashes drawn pages but enumerates drawn plus appended pages for judgments, fed by `dilutor-fit.ts` and consumed by `topic-facts.ts` (B): a cycle-2 article appears once in that list (criterion 4). Peers carry `sitemap: undefined` in the preview, and update runs skip `pagesHash` (`network-plan.ts:1289`), so criterion 6 compares with the initial plan's preview per covered site. No new output or consumer edit is expected. Open for the plan: confirm `plannedFitSites` needs no change once covered sitemaps are reused.
  - `excludedRecordIds` and `excludedQa*` seeding: covered sites' picks go into the reservation sets before the affected loop. Uncovered sites still exclude all peers.
- Exclusions: no change to `generateSitemap`, topic ownership, pool building or the ledger schema. A deployed site with no snapshot sitemap (redraws with no sitemap comparison; its other snapshot files are still compared) and the `live` ownership skip in `previewSiteDraws` are recorded off route in the chart. No client repo, deploy or network-plan rerun on a live network.
