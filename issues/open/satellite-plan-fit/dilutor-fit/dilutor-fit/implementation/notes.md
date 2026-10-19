# Implementation notes — dilutor-fit

## What landed

- `arch-plan-satellite-network/scripts/dilutor-contract.ts` — artifact contract: `FitInput`, `EligibilityFile`, `pagesHash` (one definition, producer + consumer), `loadDilutorEligibility`, `eligibleBySlug`, `assertFitCurrent` (axes config → citations → pages), `buildEligibilityFile`.
- `arch-discover-providers/scripts/dilutor-fit.ts` — producer CLI `--preview|--freeze|--check`; `boundFitInput` + `writeJsonFile` shared by drivers.
- `arch-discover-providers/schemas/dilutor-eligibility.schema.json`, `subroutines/finalize/dilutor-fit.md`, `test/fit-helpers.ts` (`previewFitInput`, `writeEligibility`, `writeAllEligible`); SKILL.md both routes + subroutine table; `build-pools-file.md` resumes at fit after an `OK` preflight with a missing/stale artifact; `artifact-contract.ts` gains the `ELIGIBILITY` prefix.
- `link-allocator.ts` — `allocateEligibleDilutors` (hashOrder slice of the eligible set; `INSUFFICIENT_AUTHORITIES` details `{site_id, page, subject, need, candidates}`) + `AllocateSiteLinksArgs.dilutors` injection.
- `network-plan.ts` — fresh plans (`update_cycles` empty) load the artifact after the shared preview and pool guards (pre-plan halts fire first), halt `PLAN_FIT_MISSING`/`PLAN_FIT_INVALID`/`PLAN_FIT_STALE`, and allocate per site from eligible sets; updates never load it and preserve `04-content/dilutors.json` verbatim, appended pages drawing outside the preserved URLs and recorded swaps applying on top.
- Drivers: `run-fixture-network.ts` (`execDilutorFit` inside `execNetworkPlan` + `dilutor-fit-assert` step), `run-satellite-update-replay.ts` (`stageFirstBuild` seeds when absent), `run-satellite-live-replay.ts` (`printPlan` seeds).
- `prep/page-kind-topic_cluster.md` — `dilutor_link_count` = the length of the brief's `dilutors[]`.
- `plumbing-plan-baseline.json` re-recorded: artifact joined the file set; dilutor bytes changed under eligible-set ordering.

## Criterion evidence (akrogon run-check logs in implementation/)

- C1 eligible-only draw, counts, per-page uniqueness, cross-page reuse — `check-dilutor-fit-plan-1792344951308-1193533.log` (criteria file 6/6), `check-plan-suite-2-1792345024590-1223284.log` (157/0).
- C2 shortage halt names page/subject/need/candidates — same logs (criterion 2).
- C3 missing/stale axis refusals (config, citations, pages + mutated citations) — same logs (criterion 3); producer-side `check-u1-producer-1792343607549-187367.log`.
- C4 offline: `check-fixture-network` (U4, `check fixture-network: 0`, 19-step chain incl. `dilutor-fit-assert` "eligibility 93 pages"). Criterion 4's recorded-real-judgment half is bundled with C8 — see below.
- C5a/C5b preserve-except-swaps on fitted and legacy networks — `check-dilutor-fit-plan` (criteria 5a, 5b).
- C6 frozen pools never pass as fitted, resume at fit — `check-dilutor-fit-plan` (criterion 6) + `check-u1-producer` (`--check` MISSING/OK/STALE).
- C7 topic_cluster `dilutor_link_count` from `dilutors[]` — `check-satellite-content-1792345070934-1249940.log` (285/0 incl. page-kind-brief-fields).
- C8 live replay recording the real judgment — **not run**: operator rule for this pass forbade `claude -p` runs and live replays. `assertFitCurrent` + the schema's optional `recording` block + the offline `dilutor-fit-assert` step are the shipped mechanism; the live-produced artifact is pending the next allowed live replay. This is the one criterion without evidence.
- Suites: `check-provider-discovery` 64/0, `check-satellite-network` 75/0, `check-satellite-anatomy` 14/0, `check-page-records-e2e` 7/0, `check-render-satellite` 169/0, `check-network-link-plan` 0, `check-verify-cheap` 0.

## Known limitations

- Anchor-type assignment on partial-site update cycles is unstable at HEAD (U3 F-findings: `assignSiteAnchors` charges peer placement capacity against the deficit, so a lone affected site can redraw a different `anchor_type` and trip `PLAN_DRIFT`). Predates this leaf; criteria 5a/5b stage all-site cycles to hold the affected set constant. Worth a seed-issue if not already tracked.
- `writeAllEligible` in replay drivers is a placeholder judgment (all citations eligible); a live run's real judgment replaces it only when absent (`seedEligibilityWhenAbsent` guards).
