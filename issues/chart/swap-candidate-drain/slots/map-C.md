# Map C: swap-candidate-drain (#551)

## Stock, flows, broken loop
- Stock: per-network dead/withdrawn dilutor URLs. Today it has no home. `dilutor-eligibility.json` pages carry only `eligible: string[]`; audit liveness outcomes live in a per-site check result; the ledger idea records `replace_url` with no reason.
- Fills it: deploy/audit liveness probe (`checkDilutorLiveness`, outcomes live/unverified/challenge/dead), then a human runs `predeploy-dilutor-swap.ts <network> <failed_url>`.
- Drains placed links: predeploy swaps (dead), rebalance swaps (healthy, over-cap), assembly on swap repair, then verify/finalize resolution.
- Broken loop: eligibility never loses the dead URL, and `selectSwapCandidates` subtracts only each idea's own `replace_url`, its citing pages' linked URLs, and same-site pending `candidate_urls`. Nothing subtracts other sites' or earlier cycles' dead `replace_url`s, so a withdrawal on one site refills candidate pools on others.

## Forks
F1. Where does the dead set come from?
- O1a: every `dilutor_refresh` `replace_url` in ledger history. Cost: rejects healthy rebalance targets too (carried lock says this over-drains; a carrier site may legally reuse an over-cap URL under `maySiteTakeUrl`).
- O1b: mark the withdrawal on the idea predeploy already writes (reason field), dead set = marked `replace_url`s across all cycles and outcomes plus the current run's `failed_url`. Cost: `UpdateIdea` shape and any ledger validation change; old networks hold unmarked ideas.
- O1c: cycle provenance (`cycle_id` prefix, `suggestionsHash`). Cost: `recordSwapIdeas` appends into the last open cycle, so appended predeploy ideas inherit a rebalance cycle name and lose the mark.
- O1d: re-probe liveness or read audit results. Cost: audit rows are per-site check output, not a network record; re-probing adds an external HTTP call and transient answers.
- Pick O1b. One explicit record at the withdrawal moment, no new file, no probe. Legacy unmarked ideas are the migration cost (see F4).

F2. Where is the dead set subtracted?
- O2a: in `loadSwapContext` when building `eligibleByKey`. Both openers, `groupCitingPages` and `selectSwapCandidates` then see one pool.
- O2b: a new parameter inside `selectSwapCandidates` only. Cost: `groupCitingPages` has already grouped pages on the dead URL as their shared filtered candidate, so groups can be wrong before the selector drains it.
- O2c: remove the URL from `dilutor-eligibility.json`. Cost: the file is frozen and hash-bound (`assertFitCurrent`); every death forces a citations/fit rerun.
- Pick O2a (subtract at the one reader, per 1a). Cost: selector unit tests bypass it, so coverage must sit at opener level; exhausted counts shrink with no `after_dead` step, so the halt no longer tells the operator whether to widen fit or unban a URL.

F3. How wide and how long does a withdrawal bind?
- Options: same-site only vs network-wide; pending only vs pending+applied+rejected history; permanent vs until a later live probe.
- Pick: network-wide and all outcomes, permanent for the network. Reason: the cross-site offer and the applied-then-reoffered circle are both in the intake; a rejected predeploy idea still asserts the URL is dead. Cost: pools shrink for good, so `PREDEPLOY_NO_CANDIDATES` / `REBALANCE_NO_CANDIDATES` fire more and the runbook remedy (citations refresh, fit, rerun) becomes the only refill.
- Breaks later: a URL dead from a transient 503 can never return even if it recovers; nobody can tell a deliberate ban from a stale one.

F4. What repairs an existing network whose open ideas already offer a dead URL (7a)?
- O4a: fix new lists only. Fails 7a: `coveredCitingSlugs` makes a rerun skip slugs a pending idea covers, so no corrected idea is ever created and the bad `candidate_urls` stay.
- O4b: on rerun, inside the locked ledger write, scrub dead URLs from pending `candidate_urls`. Cost: a list scrubbed to empty is a pending idea a writer cannot satisfy; its fate (regenerate, halt, reject) is undecided, and `RejectReason` has no fitting value.
- O4c: reject tainted pending ideas and let the rerun create fresh ones. Cost: `repeatsRejectedCandidates` halts on an identical list; safe only because the drained list differs.
- Pick O4b with an explicit empty-list fate to settle. Legacy unmarked withdrawals (F1) also need a rule here, or 7a only repairs networks hurt after the fix ships.

F5. Pages that already took the dead link, and swaps that now contradict (A replaced by B, B replaced by A)?
- Options: in scope as a repair flow, or detection/halt only and leave page repair to a rerun of predeploy for that URL.
- Pick: out of the candidate fix; name it as its own leaf if wanted. Reason: draining candidates does not rewrite bodies, applied outcomes, or `swapContexts` expectations in assembly. Cost of picking this: apollo-house-class networks stay blocked until someone runs that repair.

F6. Is stale `dilutors.json` part of this fix?
- Facts: openers read carriers and the projected tally from saved `dilutors.json`; `assemble-page.ts` swap repair writes pages and `weave-manifest.json` but never `dilutors.json`; verify (`applyDilutorResolutions`) and finalize do rewrite it.
- Pick: leave it alone unless Q2 shows an opener reruns between assembly and verify. Reason: after F2 the dead URL cannot re-enter a pool; staleness then only skews cap counts and rebalance targets. Cost: that skew is real later (rebalancing a URL no page places; missing the new carrier).

## Practitioner questions
- Q1: Can a withdrawn URL ever come back (transient 503), and who would unban it?
- Q2: In practice, does anyone rerun an opener after assembly but before verify resolves the swap?
- Q3: Are `unverified` and `challenge` liveness outcomes ever passed to predeploy as `failed_url`, or only `dead`?
- Q4: Do deployed-network cadence cycles ever carry agent-written `dilutor_refresh` ideas? Only the two openers emit that kind in code; both are never-deployed only.

## External operations
- None in the picks (records decide, 3a). If O1d is chosen instead, the HTTP probe in `fetchDilutorOnce` needs a real proof call before handoff.

## Evidence (read 2026-11-05)
- Operator tier: INTAKE.md (#551, two incidents, expected behavior); signposts section Taken (1a, 3a, 4a, 7a) and carried findings in the brief.
- Better-than-training (inspected code): `dilutor-opener.ts` `loadSwapContext`, `groupCitingPages`, `selectSwapCandidates`, `pendingIdeas`, `coveredCitingSlugs`, `recordSwapIdeas`, `repeatsRejectedCandidates`; `rebalance-dilutors.ts` `main`; `predeploy-dilutor-swap.ts` `main`; `update-cycle.ts` `UpdateIdea`, `RejectReason`; `dilutor-contract.ts` `EligibilityPage`, `eligibleBySlug`, `projectedDilutorTally`, `maySiteTakeUrl`, `assertFitCurrent`; `assemble-page.ts` header contract and `swapContexts`; `verify-network.ts` `applyDilutorResolutions`; `audit-core.ts` `checkDilutorLiveness`, `fetchDilutorOnce`; runbook section on `predeploy_dilutor_swap`.
- Practitioner tier: none yet. Q1 to Q4 are open.

## Fog
- Whether ledger idea records are schema-validated anywhere that would reject a new reason field on old or new writes.
- Whether initial placement (`network-plan.ts`, allocator) offering a once-dead URL on a fresh plan is in scope; F2 only drains the two swap openers.
- What an empty scrubbed candidate list should become (F4) cannot yet be stated as one clean question; it depends on who owns regeneration.
