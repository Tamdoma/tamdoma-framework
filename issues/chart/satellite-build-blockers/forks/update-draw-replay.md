# Update draw on snapshot-covered sites (#686)

## Question

Q1. When an update cycle touches a site with a published snapshot, does the planner redraw its pages or reuse the recorded drawn pages?

### Carries

- Signposts: forks/signposts.md (A's, 1a-7a).
- Recorded decision: all-peers exclusion for fresh draws (issues/closed/topical-page-planning/page-records/implementation/brief-6f.md:5).
- Lessons: learnings/LESSONS.md:231 (seeded draws read shared pool state), :239 (recorded values are drift-locked).
- Related: issues/chart/recorded-plan-fit/CHART.md Off route (QA redraw on pre-#462 local_qa sites).

## Findings

Merged notes: slots/map-merged.md (Q1). Rebuttals: slots/rebuttal-{B,C,D,E}.md.

- Reproduced at head fbc38bcc00 2026-11-18 (B, C, D, E). C: `runPlan --preview` halts `PLAN_DRIFT: site-2: 03-ia/sitemap.json: leak-detection-services`; local_qa pair halts on `belen` with topic-ownership bound (geo scopes are not partitioned, `topic-ownership.ts:18-22`).
- Mechanism: update mode seeds record and QA exclusions from all peers (`site-draws.ts:863-874`); generator filters pools before seeded draws (`generate-sitemap.ts:585-600`); checkDrift compares snapshot pages positionally (`network-plan.ts:348-380`).
- Pools on a recorded network are not rebuilt: build-pools appends citations only (`arch-discover-providers/SKILL.md:106`); `network-plan.ts:1194-1197` states "the plan froze the pools". `input_hash` records pool bytes (`network-plan.ts:634,646`) but nothing compares it (A, checked 2026-11-18).
- Tests that pin "changed pools halt" for covered sites: `network-plan.test.ts:1671` (record slugs `-moved`), `:1687` (qa-questions text, atomicity across two sites). An anchor-drift test exists at `:1727` (link-plan).
- Options 1a (A,C,D,E), 1b (B; C fallback), 1c (rejected by A,E; D second).
- Corrections folded in: snapshot predicate (C), strip earlier-cycle appended pages (C, B), reserve covered ids before fresh draws (B), state the accepted pool-change property explicitly (B), local_qa pair (A,B,D), record_draws and fit hash equality (D, E).
- Tag corrections from rebuttals recorded in slots/rebuttal-*.md; they change no option.

Final-shape check: slots/final-check-shapes.md (Round 1), returns slots/final-check-{B,C,D,E}.md, 2026-11-18. Adopted: coverage predicate includes the file (E, B), effective emitted slug set (B), mixed-batch case (B), ownership regime per fixture (D), per-site fit invariant (C). Held: B's halt on a snapshot missing its sitemap (see Taken). Off route: D F2.

## Taken

A's pick (autopilot, 2026-11-18): **1a**, by signpost 2a. Redrawing a deployed site and comparing it with its snapshot cannot prove anything the deployed pages do not already settle, and every carried field so far (kept persona, contact pair, `retained_url_slugs`, snapshot titles) was a patch on that redraw. Fresh draws and checkDrift on every other staged file still catch real drift.

Binding decisions:

1. A site is covered when `snapshot !== null` and `<snapshot.tree_root>/03-ia/sitemap.json` exists (same predicate as kept personas, `site-draws.ts:698-702`). A covered affected site does not call `generateSitemap` for its drawn pages: the snapshot's drawn pages are the draw result. A site that is not covered draws exactly as today, all-peers exclusion kept (brief-6f.md:5). The `artifact_root` fallback (`site-draws.ts:900-904`) never makes a site covered.
2. Before cycle ideas re-append, the reused page list drops exactly the effective emitted `new_article` slug set (the set `network-plan.ts:1424-1428` builds), so an already-emitted article keeps its position exactly once on cycle 2.
3. Covered sites' record ids and QA slugs are reserved before any fresh draw in the run, whatever their config position.
4. Accepted property, written in the design: a covered site's pages do not follow pool edits after deploy; pool edits reach only fresh draws. What still catches drift: checkDrift on schema, link-plan, slot-plan and appended pages; recorded networks do not rebuild pools (`arch-discover-providers/SKILL.md:106`).
5. `network-plan.test.ts:1671` is rewritten: a pool edit on a covered site plans with byte-equal drawn pages and no halt. `:1687` keeps its atomicity property (no final-path change after a second-site halt) using a drift source 1a still detects, such as a recorded link-plan anchor (`:1727`).
6. Done-criteria, one passing and one failing case each (signpost 4a), each failing at head: (a) two same-type covered sites with the affected one first and a record-bearing trailing peer, no `topic-ownership.json` at update time; (b) a local_qa pair with `topic-ownership.json` bound; (c) mixed batch: an earlier fresh affected site gets none of a later covered affected site's record ids or QA slugs, which keeps them (analogue `network-plan.test.ts:3320`); (d) cycle 2 on a covered site with one emitted article keeps it exactly once. Per covered site, `record_draws` and the pages hash of that site's drawn pages equal its initial plan's values.
7. One framework leaf.

Rejected: 1b (a site added in a later plan run has no reconstructible prefix, and the redraw stays as a drift input); 1c (a fourth carry rule in joint selection). C's config-order plus trailing-peer retry for uncovered sites (dropped by C).

Standing dissent: B holds 1b and holds that the old pool-mutation property should not be weakened; recorded as the accepted property in decision 4. B also asked for a halt when a snapshot lacks its sitemap; held out because head treats a snapshot missing a file as not carried (`site-draws.ts:701`), and decision 1 keeps that behavior unchanged.

### Proof P686-1 (charting, free)

- Command: `bun /tmp/satellite-build-blockers-c/repro.ts` (C's scratch repro, real `runPlan(..., { preview: true })` over synthetic pools in a temp artifact root), run by A from the framework root.
- Identity: door A local shell (t1xr); framework fbc38bcc00; Bun 1.4.4; 2026-11-18.
- Result: `#686a` halts `PLAN_DRIFT: site-2: 03-ia/sitemap.json: leak-detection-services: page entry changed or missing` (records, no ownership file); `#686b` halts `PLAN_DRIFT: site-4: 03-ia/sitemap.json: belen: page entry changed or missing` (local_qa, ownership bound).
- Cleanup: the script uses temp dirs and isolated blepsis dirs, quitting its own browser; no stray browser found after.
- Limits: proves the red case for criteria (a) and (b) at head on synthetic fixtures. Does not prove the client networks in #686 or the mixed-batch and cycle-2 cases, which are the leaf's own tests.

Correction 2026-11-18 (leaf review B, C, D; restatement, pick unchanged): decision 6 reads: both sites in (a) are covered; (d) runs in the peer configuration of (a) and also holds for the dilutor-fit page list; the per-site equality compares drawn pages and `record_draws` with the initial plan's preview, since update runs compute no pages hash (`network-plan.ts:1289`). Consumers added to the design: `plannedFitSites` and the drawn-plus-appended fit page list.
