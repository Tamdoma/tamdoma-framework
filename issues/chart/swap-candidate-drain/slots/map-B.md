# Seat B territory map

Read: 2026-11-05. Independent map. No other seat's map or client `.spec` inspected.

## System

- F1. Stocks: network dead-URL withdrawals W, frozen per-page fit eligibility E, placed page links/manifest P, saved `dilutors.json` carriers S, and open candidate reservations C.
- F2. Flows: fit refresh fills E; liveness probes produce URL-level failure evidence; predeploy consumes `failed_url` and opens repair ideas; rebalance opens healthy over-cap redistribution ideas; choice and assembly change P; verification applies swaps to S and records outcomes; pending offers fill C and cease reserving when resolved.
- F3. Broken loop: failed X causes repair, but E still contains X and swap selection can offer X again, causing another failure or contradictory swaps. The intended balancing loop needs network-wide withdrawal subtraction, retained across cycles. Healthy over-cap redistribution must preserve URL reuse within its site cap.
- F4. Assembly alone writes page/evidence/manifest, not S. However, `verify-network.applyDilutorResolutions` already updates S and manifest before marking pending ideas applied. Do not assume there is no inventory repair path.

## Material forks

- Q1. What proves a URL was withdrawn for liveness?
  O1: drain every historical `dilutor_refresh.replace_url`. Cheap, but permanently removes healthy rebalance/cadence URLs and can exhaust otherwise valid pools.
  O2: infer from cycle names or site `suggestions_sha256`. No schema cost, but append permits mixed producers and retains old site metadata, so classification can be wrong.
  O3: persist an explicit network withdrawal record from predeploy's `failed_url`, reconstructing legacy entries only from URL-level audit evidence tied to the network's swap history. Cost: schema/write change and bounded legacy reconciliation.
  D1: pick O3. One network URL fact avoids repeating provenance on every site idea. Never infer missing legacy provenance from `kind`, outcome, or cycle prefix. Risk: legacy evidence availability must be resolved through Q6 before claiming complete rerun repair.
- Q2. Where should withdrawal subtraction happen?
  O4: add a selector-only exclusion. Small signature change, but grouping can already have merged pages through their only shared dead URL, creating false exhaustion.
  O5: subtract W once when building the shared context's `eligibleByKey`, before either opener groups pages. Cost: one effective eligibility derivation, leaving the frozen fit document intact.
  D2: pick O5. Grouping and selection then consume the same effective eligibility. Keep the selector's existing linked/cap/reservation rules. Remove the two callers' post-selection `admitDilutorUrls` loops/imports if implementing this path: neither caller reads the tally afterward, and the selector already reserves offers in its working tally.
- Q3. How does an existing network with contaminated open ideas recover?
  O6: filter new ideas only. Cheapest, but covered citing slugs and both no-idea early returns preserve old dead candidates and their choices indefinitely.
  O7: reconcile affected open ideas before pending coverage/reservation planning, using the same effective eligibility and allocation. Cost: transactional ledger updates and repair of changed page groups.
  D3: pick O7. Preserve unaffected ideas and deployed history. Changed candidate lists already invalidate existing choice files through `isValidChoiceFile`; reuse that behavior instead of deleting choice files or nulling outcomes blindly. Applied dead choices on open sites need new page-based repair coverage, not an invented rollback of their historical outcome.
- Q4. Which placement inventory should this fix introduce or rewrite?
  O8: add another `dilutors.json` writer in assembly or replay all applied ledger swaps on every load. Can overwrite current placements, replay contradictory history, and duplicate verification.
  O9: retain verification's existing synchronization, and derive rerun repair targets from current page links plus saved inventory. Cost: prove the existing verification route in the repair lifecycle and cover stale already-applied legacy records explicitly if reproduced.
  D4: pick O9. The observed assembly gap is not enough evidence for a second writer. Do not replace network cap accounting with a partial manifest or assume every old applied swap describes current links.
- Q5. Does withdrawal survive an exhausted or fully-covered opener run?
  O10: retain the current no-write-on-halt/no-idea behavior unchanged. Cheap, but a newly reported failed URL can disappear as evidence and remain available to another opener.
  O11: retain the withdrawal independently of successful candidate allocation, while committing candidate reconciliation atomically. Cost: change the existing write contract deliberately and verify rerun idempotence.
  D5: pick O11 if O3 is used. A failed allocation must still prevent future offers of the known withdrawn URL. Do not silently emit success when repair cannot allocate candidates.

## Practitioner questions and proof

- Q6. Do legacy networks retain the archived `08-audit.failed.event-*` readiness records with URL evidence for every historical withdrawal, including directly invoked predeploy swaps? Present idea records cannot reconstruct missing provenance. This is the main handoff uncertainty.
- Q7. Is the existing verification route always reached after content-review swap assembly, including resume of an already-applied legacy idea? It processes pending outcomes only, so a stale applied inventory requires concrete reproduction before choosing a repair.
- Q8. Does withdrawing a URL for `unverified`/`challenge` evidence mean permanent network exclusion once predeploy is invoked? The predeploy contract accepts these failures too. Preserve explicit withdrawal semantics rather than ban every failed audit row, including unrelated live rows.
- Q9. Can the two opener processes overlap? Candidate planning currently precedes the locked write. Any reconciliation must use the locked current ledger for final mutation and must not overwrite a newer withdrawal or candidate repair.
- A1. Local executable proof, `bun -e` importing `dilutor-opener`, exit 0: an idea on s1 offered X while s2 replaced X. Two pages eligible for [X,A] and [X,B] grouped together with only X; subtracting X before grouping produced two viable groups [A] and [B]. No files written.
- A2. Implementation proof should cover cross-site/cross-cycle withdrawal, healthy rebalance reuse, mixed appended cycles, full-pending-coverage rerun, old choice invalidation, already-applied dead links, grouping through dead-only overlap, cap preservation, exhaustion persistence, and unchanged second rerun. Use repository fixtures, never client `.spec`.
- A3. No new external API operation is proposed. URL re-probing, GitHub calls, and live client mutation are unnecessary for this fix, so there is no external proof call to hand off.

## Evidence

- E1. Operator tier: `INTAKE.md`, “Source: operator door pane t3k 2026-11-05”, systems thinking and removing redundancy. Session locks: `forks/signposts.md`, “Taken”, 1a/3a/4a/7a. Read 2026-11-05.
- E2. Practitioner tier, unverified imported report: `INTAKE.md`, “Observation”, “Reproduction”, “Expected behavior”, and “Urgency”. Apollo-house incidents were not independently inspected. Read 2026-11-05.
- E3. Better-than-training, inspected code: `scripts/dilutor-opener.ts` under `write-satellite-content`, `loadSwapContext`, `groupCitingPages`, `selectSwapCandidates`, `pendingIdeas`, `coveredCitingSlugs`, `recordSwapIdeas`; both opener `main` functions. Supports F1-F3 and Q1-Q3/Q5/Q9. Read 2026-11-05.
- E4. Better-than-training, inspected code: satellite-network `lib/update-cycle.ts`, `UpdateIdea`, `CycleSite`, `effectiveIdeas`, append helpers; `schemas/ledger.schema.json` dilutor idea has closed properties and no withdrawal reason. Supports the provenance limit. Read 2026-11-05.
- E5. Better-than-training, inspected code: `arch-plan-satellite-network/scripts/dilutor-contract.ts`, `EligibilityPage`, `eligibleBySlug`, `projectedDilutorTally`; `write-satellite-content/scripts/update-units.ts`, `isValidChoiceFile`, `resolveDilutorEntry`. Supports E/C separation and existing choice invalidation. Read 2026-11-05.
- E6. Better-than-training, inspected code: `test-audit-satellite-network/scripts/audit-core.ts`, `checkDilutorLiveness`, probe helpers, `failPerSite`; URL outcome rows enter readiness and failed audit directories are archived when phase logging supplies an event. Supports available evidence, not universal archive completeness. Read 2026-11-05.
- E7. Better-than-training, inspected code: `assemble-page.ts`, `swapContexts`, assembly manifest upsert; `verify-network.ts`, `applyDilutorResolutions`; `finalize-network.ts`, output assembly; `link-allocator.ts`, `applyDilutorSwaps`. Supports F4/Q4/Q7. Read 2026-11-05.
- E8. Model inference: option costs, future failure modes, and D1-D5 are recommendations from E3-E7, not claims of implemented behavior or inspected client state.

## Fog

- F5. No additional material fog beyond Q6-Q9. Missing historical provenance and stale applied inventory remain unproven, explicitly bounded questions.
