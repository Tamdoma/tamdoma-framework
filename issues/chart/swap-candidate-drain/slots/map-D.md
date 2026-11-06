# Territory Map — Seat D (`swap-candidate-drain`, #551)

## Systems Framing (`1a`: Stocks, Flows, Broken Loop)
- **Stocks**: (1) *Eligibility*: `00-network/dilutor-eligibility.json` $\to$ `loadSwapContext` `eligibleByKey` (`Map<site/slug, Set<url>>`), filled once by `dilutor-fit --freeze` and never drained. (2) *Carrier/reservation tally*: `04-content/dilutors.json` + open `pending` `candidate_urls` $\to$ `projectedDilutorTally`. (3) *Placed dilutors (split across 3 files)*: `pages/<slug>.md`, `weave-manifest.json`, and `dilutors.json`. (4) *Swap ledger*: `ledger.json` `update_cycles[].sites[].ideas[]` (`dilutor_refresh`).
- **Flows**: Liveness failure (`predeploy-dilutor-swap`) and cap overflow (`rebalance-dilutors`) open `dilutor_refresh` ideas; `assemble-page` swaps `pages/<slug>.md` + `weave-manifest.json` per page; `verify-network` `applyDilutorResolutions` commits `dilutors.json` + `outcome: 'applied'` only after every slug in the idea clears findings.
- **Broken Loop**: Replacing dead URL $X \to Y$ drains $X$ from `pages/<slug>.md` (`!page.linked.has(X)`) and `dilutors.json` (`tally.get(X) < 3`, so `maySiteTakeUrl` turns true), while $X$ stays in `eligibleByKey`. The balancing loop inverts into a reinforcing ping-pong loop: when $Y$ goes over cap, `rebalance-dilutors` offers dead $X$ to replace $Y$ ($Y \to X$), deadlocking `assemble-page` and `verify-network` on pages that already applied $X \to Y$ (`DILUTOR_REFRESH_STILL_PRESENT` vs `DILUTOR_LINK_MISSING`).

## 1. Material Forks
### Fork F1 — How records distinguish network-wide dead-URL withdrawals from over-cap sheds (`1a`, `3a`, `7a`)
- **Options**:
  - **F1a (Drain every `replace_url` network-wide)**: Subtract all `ledger.update_cycles` `replace_url`s across all sites.
  - **F1b (Site-withdrawn + carrier-count invariant from existing records)**: From `ledger.update_cycles` + `savedDilutors` (`dilutors.json`): (i) per-site, drain every URL `siteId` has a recorded `dilutor_refresh` `replace_url` or `rejected` outcome for; (ii) network-wide, drain any `replace_url` whose untouched carriers in `savedDilutors` (carriers without a `dilutor_refresh` idea for that URL) number $< \text{DILUTOR\_MAX\_SITES\_PER\_URL}$ (3). (Rebalance always leaves 3 untouched keeper sites in `savedDilutors`, so `maySiteTakeUrl` already blocks non-keepers while (i) blocks shedding sites; predeploy swap opens ideas on all citing sites, leaving $<3$ untouched carriers.)
  - **F1c (Add `reason` field to `dilutor_refresh` in `ledger.schema.json`)**: Tag new ideas `'liveness' | 'rebalance'`.
- **Pick**: **F1b**.
- **Reason**: Purely derived from existing records (`3a`), repairs existing networks (`7a`) without ledger migration, and preserves same-site carrier reuse on fresh rebalance runs (`rebalance-dilutors.test.ts` lines 407, 484).
- **Cost**: ~15 LOC helper in `dilutor-opener.ts` reading `ledger.update_cycles` and `savedDilutors`.

### Fork F2 — Where to drain withdrawn URLs (`1a`)
- **Options**:
  - **F2a (Subtract at the single reader `loadSwapContext`)**: Remove withdrawn URLs for `(siteId, slug)` directly from `eligibleByKey` in `loadSwapContext` before `groupCitingPages` and `selectSwapCandidates` run (while keeping a newly-opened idea's own `replaceUrl` in `page.eligible` for `eligible_on_citing_pages` diagnostics, since `groupCitingPages` and `selectSwapCandidates` already skip `url === replaceUrl`).
  - **F2b (Filter inside `selectSwapCandidates` only)**: Leave `eligibleByKey` intact and filter after `groupCitingPages`.
- **Pick**: **F2a**.
- **Reason**: `groupCitingPages` merges citing pages by intersecting eligible sets (`dilutor-opener.ts:165-171`). Leaving a withdrawn URL in `eligibleByKey` merges pages that share only that dead URL into one unsolvable group instead of splitting them into solvable groups.
- **Cost**: Touches only `loadSwapContext` (`dilutor-opener.ts`).

### Fork F3 — How rerun repairs tainted `pending` ideas and partially assembled page groups (`7a`)
- **Options**:
  - **F3a (Supersede tainted pending ideas + require `dilutor_url` presence in resolution/verification)**: In `dilutor-opener.ts`, treat any `pending` `dilutor_refresh` idea whose `candidate_urls` contains a URL withdrawn for that site as uncovered in `coveredCitingSlugs`, unreserved in `pendingIdeas`/`projectedDilutorTally`, and overwrite it in-place in `recordSwapIdeas` (changing `candidate_urls` auto-invalidates stale `update-choices/<cycle>/<idea_id>.json` via `isValidChoiceFile`). In `update-units.ts` (`resolveDilutorEntry`) and `verify-network.ts` (`updateFindings`), require both `!has(replace_url)` **and** `has(choice.dilutor_url)` before treating a page as swapped.
  - **F3b (Rerun opener only; leave `resolveDilutorEntry` / `updateFindings` untouched)**: Replace `candidate_urls` in ledger only.
- **Pick**: **F3a**.
- **Reason**: On `apollo-house-nyc-2026-q4` `site-10` (`2d46ac41`), 4 of 6 pages already ran `assemble-page` with bad choice `endocrine.org` (`pages/<slug>.md` and `weave-manifest.json` now link `endocrine.org`, while `dilutors.json` still lists `ACOG` on all 6 pages because 2 pages failed assembly). Under **F3b**, once a new valid choice $Z$ is judged on current bodies, `choiceSourceState` is `'unchanged'` and `!bodyLinks.has(ACOG)` is true on those 4 pages—so `updateFindings` skips `dilutor_swap_pending` and `resolveDilutorEntry` marks the idea `applied` while leaving dead `endocrine.org` in the 4 pages and weave manifest!
- **Cost**: Small predicate tightening in `dilutor-opener.ts`, `update-units.ts`, and `verify-network.ts`.

## 2. What Each Option Could Break or Invite Later
- **F1a**: Over-drains healthy pools on multi-URL rebalance; breaks `rebalance-dilutors.test.ts` (`criterion 3 (fair share)` and `criterion 1 same-site arm`) where a site with two over-cap URLs reuses one carrier slot for the other.
- **F1b**: If a dead URL sits on $\ge 3$ already-deployed sites (`deployedSites.has(siteId)`), `predeploy-dilutor-swap` skips deployed sites (`predeploy-dilutor-swap.ts:119`), leaving $\ge 3$ untouched carriers in `savedDilutors`; However, `maySiteTakeUrl` already blocks any 4th site because those 3 carriers fill the cap (`3/3`), and per-site withdrawal blocks every never-deployed site that swapped it.
- **F1c**: `ledger.schema.json` sets `additionalProperties: false` on `dilutor_refresh`; misses legacy ideas in open networks (`7a`).
- **F2b**: False-positive page grouping in `groupCitingPages` causes avoidable `SwapCandidateExhaustedError` when two pages share only a dead URL.
- **F3b**: Silently ships dead dilutors on partially assembled multi-page ideas (the exact `site-10` state in `apollo-house-nyc-2026-q4`).

## 3. Practitioner Questions, Pitfalls & External Operations
- **Pitfall 1 (Partial-group assembly drift in `assemble-page.ts`)**: On the 4 `site-10` pages where `pages/<slug>.md` already swapped `ACOG` $\to$ `endocrine.org`, `dilutors.json` still has `ACOG`. When re-assembling those 4 pages with new choice $Z$, `assemble-page.ts` (`swapContexts`, line 549) checks `countTarget(sourceBody, swap.replaceUrl)` (`ACOG`), which is `0` in the on-disk body, while `assertClaimBindings` (`verify-network.ts:508`) checks planned URLs from `repairBrief` (`ACOG` replaced by $Z$, making `endocrine.org` `OUTBOUND_LINK_UNPLANNED` and missing $Z$ `DILUTOR_LINK_MISSING`). Practitioner must ensure `verify-network` (`updateFindings`) flags `dilutor_swap_pending` whenever `choice.dilutor_url` is absent from `doc.body`, so `prepare-briefs` / repair briefs re-queue all 6 pages cleanly.
- **Pitfall 2 (`predeploy-dilutor-swap` vs `rebalance-dilutors` citing-page source)**: `predeploy-dilutor-swap.ts:130` discovers citing pages from `pages/<slug>.md`, whereas `rebalance-dilutors.ts:91` discovers them from `dilutors.json`. Until `applyDilutorResolutions` commits, those two stocks diverge on partially assembled ideas.
- **External Operations**: None required by the fix itself (`dilutor-opener.ts`, `update-units.ts`, `verify-network.ts` are pure local file/ledger transforms; `checkDilutorLiveness` HTTP probes in `audit-core.ts` are unchanged).

## 4. Evidence
- `operator` | `issues/chart/swap-candidate-drain/INTAKE.md` (`apollo-house-nyc-2026-q4` reproduction: `site-7` `855c183c` & `site-10` `2d46ac41` offered withdrawn `endocrine.org` / `asrm.org`; 4/6 `site-10` pages assembled, 2 deadlocked) | read `2026-11-05`.
- `better-than-training` | `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (`loadSwapContext`, `groupCitingPages`, `selectSwapCandidates`, `siteIdeas`, `pendingIdeas`, `coveredCitingSlugs`, `recordSwapIdeas`) | read `2026-11-05`.
- `better-than-training` | `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (`main`) & `rebalance-dilutors.ts` (`main`) | read `2026-11-05`.
- `better-than-training` | `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` (`projectedDilutorTally`, `maySiteTakeUrl`, `dilutorKeepers`) | read `2026-11-05`.
- `better-than-training` | `.claude/skills/write-satellite-content/scripts/update-units.ts` (`choiceSourceState`, `isValidChoiceFile`, `resolveDilutorEntry`) | read `2026-11-05`.
- `better-than-training` | `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`updateFindings`, `applyDilutorResolutions`, `repairBrief`) & `assemble-page.ts` (`swapContexts`, `assemble`) | read `2026-11-05`.
- `better-than-training` | `.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` (lines 364-490, carrier reuse invariants) | read `2026-11-05`.

## 5. Fog
- Whether any live network runs `predeploy-dilutor-swap` when $\ge 3$ sites are already deployed (`deployed_at !== null`) and subsequently adds a new site or drops a deployed site's carrier count below 3 in the same open cycle.
