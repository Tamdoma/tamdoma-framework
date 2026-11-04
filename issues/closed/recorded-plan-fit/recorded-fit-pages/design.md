# Design: recorded-fit-pages

## Binding decisions, verbatim

From issues/chart/recorded-plan-fit/forks/recorded-fit.md, Taken. A's pick under autopilot 2026-11-02 (not operator words).

Q1: one page-selection function serves `boundFitInput` (preview, freeze, check, topic-facts), `loadSwapContext`, the `network-plan.ts` fresh-plan fit gate and the `build-pools.ts` evidence verdict. Recorded = the ledger `phase_log` holds a `completed` `network-plan` entry; then every config site's `03-ia/sitemap.json` must load, else halt naming site and file; otherwise today's draw. Recorded pages in config order, no pending appended pages. Count = the existing digest formula over the recorded sitemap `seed` and config range, one exported function. `pagesHash` fields unchanged. Reason: one source for pages removes the producer/consumer split that makes every newer draw rule break repair on older plans. Rejected: grandfather the pool check (redraw still refuses), fallback on preview failure (silent second source), echo recorded files from the draw (blinds `checkDrift`), marker on latest entry or on dilutors.json (a failed replan or an absent file would un-record a good plan), dilutors.json row length as count (second file, absent rows).

Q4: repair route only; recorded QA pages stay; #510 closes as "route repaired, shared QA stock accepted".

Correction 2026-11-02 after implementer leaf review (slots/leaf-review-B.md L3, leaf-review-D.md 2), A's pick under autopilot: the draw-preview home-title alignment is out of scope. It changes the pages hash of committed unplanned fixtures, and the pilot-trials snapshot re-records only through a real research session. A fit frozen before planning on a network whose home title is the business name goes `STALE pages` after planning, and the recorded refit this leaf delivers repairs it in one judgment cycle. Chart Off route records it. Dissent: B3, C R3, D1 wanted the alignment. (A)

Exclusions: Q2 (`build-pools.ts` recorded mode, citation append, SKILL/runbook route) is owned by recorded-citation-refresh; this leaf only switches the existing `build-pools.ts` evidence verdict's expected pages to the shared selection and changes no other build-pools behavior. Q3 (candidate selection in the openers) is owned by fair-share-candidates; this leaf changes only where `loadSwapContext` gets its expected pages.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a bug fix that removes a second page source. Criterion 1 is the red-first reproduction: a recorded network fixture with a completed `network-plan` entry, local_qa sites sharing QA slugs and an undersized `qa-topics.json`/`qa-questions.json`, which fails on main with `DILUTOR_FIT_PREVIEW_FAILED` or `STALE pages` and passes after. Build it from an existing staged network (the `stageNetwork` helpers in `write-satellite-content/test/predeploy-dilutor-swap.test.ts` and `rebalance-dilutors.test.ts`, or the fixtures `arch-discover-providers/test/dilutor-fit.test.ts` uses), not new machinery. Criterion 3's halts and criterion 6's refusals are consequential negatives written here, each the smallest CLI or function-boundary case. Staged swap and rebalance test networks that lack a completed `network-plan` entry gain one so they stay recorded. A committed fixture whose binding a consumer checks under the recorded branch is re-frozen from its committed judgments (`dilutor-fit.ts --freeze --judgments`, `topic-facts.ts --freeze`) with the command in the report, never hand-patched; one that needs a fresh research session is a blocker reported, not patched. (A,B,D) No model or outside call. Proof commands: `bun test --isolate` on the touched test files and `bun run framework:verify:cheap` (blocking `checks`).

## Leaf architecture

Owned surfaces:
- One exported page-selection function (home: `dilutor-contract.ts` beside `fitInput`/`pagesHash`, or `site-draws.ts`; Open for the plan which avoids an import cycle) returning the per-site pages and counts fit binds: recorded branch reads each config site's sitemap through `loadSitemap`; draw branch calls `previewSiteDraws`.
- The recorded marker: `phase_log` has an entry `phase: 'network-plan'`, `status: 'completed'`. Missing or unloadable sitemap under the marker halts naming site and path.
- The digest count: the `digestCount` expression in `previewSiteDraws` exported once and used by both branches.
- `dilutor-fit.ts` `boundFitInput` and `topic-facts.ts` `boundFactsInput` use the selection.
- `dilutor-opener.ts` `loadSwapContext`: expected `pagesHash` from the selection.
- `network-plan.ts` fresh-plan fit gate: expected `pagesHash` from the selection.
- `build-pools.ts` `parityGate` evidence verdict: expected `pagesHash` from the selection (no other build-pools change).
- Tests and the re-recorded fixtures named above.

Consumers of changed state:
- `fitInput` (`dilutor-contract.ts`) reads `site.sitemap.pages`, `site.appended` and `site.dilutor_counts`: the recorded branch supplies `appended: []` and counts for every recorded slug.
- `bound.preview` is read by `assertPreviewUsable` in `dilutor-fit.ts` and its own copy in `topic-facts.ts`, and by `arch-discover-providers/test/dilutor-fit.test.ts`: the recorded branch returns a `certified` `DrawPreview` with no missing inputs or run failures and every site `status: 'drawn'` with `sitemap`, `appended: []` and `dilutor_counts`. (D)
- Staged-network callers of `boundFitInput`/`boundFactsInput`: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execDilutorFit`, `execDilutorFitAssert`, in blocking `test:satellite-fixture-network`) and `arch-discover-providers/test/fit-helpers.ts` (`writeEligibility`, `previewFitInput`, `writeSeededFacts`). Open for the plan: which branch each staged network takes under the marker; eligibility a staged network needs under the recorded branch is produced through these same helpers, never hand-patched. (C)
- `build-pools.ts` `shortageLines` reads `dilutor_counts` per page: populated by both branches.
- `network-plan.ts` `checkDrift` compares recorded files against the draw: this leaf does not change the draw, so its results stay unchanged (criterion 5).
- `run-satellite-live-replay.ts` calls `boundFitInput`: unchanged interface.

Excluded: no change to the draw preview's pages or home title, `pagesHash` fields, eligibility schema, the dilutor cap or update-cycle drawing of affected sites (named remaining exposure, chart Off route).
