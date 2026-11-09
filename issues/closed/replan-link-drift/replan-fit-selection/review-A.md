# Review A — replan-fit-selection

- Base: `da9092d74c68b304232f199ec2a0f317a70ab1f8` (AKROGON_BASE)
- Reviewed head: `d456dad5a62897eae52b8fda3742d264cfefdbf8` (branch commits `ba951d01b7` tests, `d456dad5a6` implementation; 26 files, +544/−161 vs base)
- Verdict: **ready**

## What was reviewed

Whole initial diff against plan.md decisions D1–D7, the brief's six done-criteria, the design's caller-stated-source decision (signpost 1a) and exclusion list, `implementation/report.md`, and live surfaces.

### Product diff checks (all pass)

- `site-draws.ts`: `FitPageSource`, `projectEmittedTitles` (snapshot titles → home `business_name` → drawn titles, matching `planSites`' former inline block verbatim, `PLAN_DRAW_MISMATCH` at network-plan.ts:958 asserting `personaDoc.business_name === draw.business_name` before any write), `plannedFitSites`, `recordedFitPreview`, `selectFitSites` dispatcher. `fitPageSelection` deleted — ledger inference is gone structurally, not conventionally.
- `dilutor-fit.ts`: `--pages` parsed with validation, default `recorded`; `boundFitInput` threads the source through `selectFitSites`; `runCheck` asserts preview usable only for `'plan'`, so `--check --pages plan` certifies the whole prospective preview before hashing (criterion 4 mechanism, plan D3).
- `topic-facts.ts`: same flag; `--capture` rejects `--pages` (unbound mode); same assert in `runCheck`.
- `build-pools.ts`: `parityGate`/`runCheck`/`runRecordedCheck`/`CliArgs` carry `pages`; `factsVerdict` threads the same source; build-mode parity hardcodes `'plan'` (correct: it only runs before the plan is recorded). `--pages` on build output is accepted by the parser and ignored; USAGE names it check-side. Nit-level at most, deferred.
- `network-plan.ts`: `!updateRun` guard intact (`PLAN_FIT_MISSING` before the read); expected set = `projectEmittedTitles(preview.sites)` unconditionally; `isPlanRecorded` branch and `drawnTitleSites` second-chance map removed → one home-title form per design; `planSites` uses `projectEmittedTitles(draw)` (appended pages still joined after). Update runs still skip the gate.
- `dilutor-opener.ts`: `loadSwapContext` binds `recordedFitSites` directly; prospective-only evidence refuses `PLAN_FIT_STALE` via `assertFitCurrent` until the plan commits. Dead `config_hash`/`ledger` args to the deleted selector removed with it.
- `run-satellite-live-replay.ts`: `boundFitInput(...,'plan')` — stands in for the research step on a fresh network.

### Criterion → test mapping

5/5 criterion tests green on the reviewed head: `implementation/check-impl-rebase-criterion-*.log` (post-rebase rerun). Earlier green on `583822dee4`: `check-impl-final-criterion-*.log`. Red-first and deliberate-break evidence recorded at planning (`check-plan-tests-red-*`, `check-plan-deliberate-break-*`). Criteria 1+5, 2, 3, 4, 6 each exercise the real CLI boundaries (`dilutorFitMain`, `topicFactsMain`, `buildPoolsMain`, `runPlan`, `loadSwapContext`).

### Verification evidence

- `check-impl-final-suites-*.log` on `583822dee4`: 107/107, 760/760, 229/229, 193/193 across the four touched suites.
- This review's reruns on `d456dad5a6` (upstream `verify-network.ts`/`prepare-briefs.ts` changes landed between bases — missing-evidence rerun): `check-review-a-wsc-*.log` 764/764, `check-review-a-adp-*.log` 107/107.
- `bun run hooks:typecheck` clean; `akrogon verify` green on `d456dad5a6` (receipt written for the merge move).
- Test-Change trailers on `d456dad5a6` cover every test-directory file the diff touches, including the baseline fixture hash update with the product-change reason.

### Base reds (report, verified)

Combined four-directory `bun test` fails 7 v2 blueprint tests + 3 ENOENT "between tests" errors, reproduced identically on detached base `03d6c3fa78` — no cause in this diff; filed by A as Tamdoma/tamdoma-framework#577 and #578. A's own completed base run of the same command failed the same tests, satisfying the non-`checks` filing rule; configured `checks.cheap` ran green through `akrogon verify`.

### Docs

Every page describing the changed behavior carries the flag or the caller-source note: SKILL.md steps 2/7/8, quickref preflight, three `finalize/*` subroutines (note under Procedure), arch-plan SKILL.md gate sentence, runbook replan-order sentence. The blueprint defers to skill docs, so no pointer is dead. No documented-behavior page left claiming the old inferred selection.

### Doc-checklist completeness vs plan.md

All seven doc checklist items present.

## Findings

No Fixes. No operator actions. No recordable Nits (the two observed trivia — `--pages` parsed-but-ignored on build-pools build output, and `projectEmittedTitles`' `undefined` passthrough — have no reachable consequence today; both are noted here in-line rather than as lesson material).

## Consequence tracing spot-checks

- Criterion 4's "never report OK on recorded pages": `runCheck` asserts `assertPreviewUsable(bound.preview)` for `'plan'` before `staleAxis` runs — verified by T4's check leg (exit≠0, `HALT site-4`).
- Criterion 5's "stays current after plan commits": emitted sitemap pages are `projectEmittedTitles(draw)` output; `pagesHash` basis identical between `plannedFitSites` and the written sitemap; post-commit default `recorded` check sees the same titles the recorder wrote → `OK`. T1 asserts byte-equality of emitted `(site_id,slug,display_title,page_kind)` against `planInput.pages`.
- Recorded-pair preservation and update-cycle paths: untouched, matching design exclusions.
