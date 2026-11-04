# Design: fair-share-candidates

## Binding decisions, verbatim

From issues/chart/recorded-plan-fit/forks/recorded-fit.md, Taken. A's pick under autopilot 2026-11-02 (not operator words).

Q3: one candidate selector in `dilutor-opener.ts` for both openers. Pass 1 finds one candidate per idea across the whole run by exact capacity matching: a URL's capacity is the cap minus its projected carrier sites, a site already carrying the URL uses none, and a site's ideas never share a candidate. Pass 2 extends lists round-robin from leftover capacity under the same rules. Every offered URL is reserved (dilutor-overlap K2/K7 kept). True exhaustion halts before any write naming each exhausted site with counts after each filter; its remedy is Q2. Rejected: removal terminal (new outcome across four surfaces; Q2 now gives exhaustion a remedy), greedy refusal only (leaves the four-site impossibility), list bound of 3 (reuses the site-cap constant for another meaning). Cost: a list from leftover capacity can still miss the only body-suitable URL; the choice unit's `null` shows it (rebuttal-B B2).

Lock carried (issues/chart/dilutor-overlap/forks/dilutor-overlap.md Taken): per-URL new-site cap of 3 in one shared projected-tally rule; all repairs through `dilutor_refresh` ideas; pending candidates reserve their URL.

Standing dissent: C wants a removal terminal after fair share (rebuttal-C R4); declined.

Exclusions: fit pages and the recorded marker (recorded-fit-pages) and citation refresh (recorded-citation-refresh) are not this leaf's; it changes only how candidate lists are chosen from the eligibility and tally `loadSwapContext` already returns. Runbook text belongs to recorded-citation-refresh; the halt codes keep their names.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a bug fix with red-first reproductions. Criteria 1 and 2 fail on main (`PREDEPLOY_NO_CANDIDATES` on the fourth citing site; the greedy-blocked later site) and pass after; criterion 3 the same for rebalance. Build them in the existing `predeploy-dilutor-swap.test.ts` and `rebalance-dilutors.test.ts` with their `stageNetwork` helpers, which are test setup, not machinery. Criteria 4 and 5 are consequential negatives and edges written here. The selector's matching is logic where a small direct test of the exported selector catches bugs cheaper than the CLI; the CLI tests prove the wiring. Existing criterion-5 test in `predeploy-dilutor-swap.test.ts` (a later site losing a candidate an earlier site's list reserved) encodes whole-list starvation: rewrite it to the new contract with the reason, keeping its reservation assertion. No model or outside call. Proof commands: `bun test --isolate` on the touched test files and `bun run framework:verify:cheap` (blocking `checks`).

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`: one exported selector taking the run's ideas (site, replace URL, citing pages, already-linked URLs), each site's pending `dilutor_refresh` candidate lists, `eligibleByKey` and the projected tally, returning each idea's ordered candidate list or the per-site filter counts for exhausted ideas. Capacity is counted per URL in sites: a site already carrying the URL (saved or reserved) uses none; any other offer adds that site as a carrier. A URL appears in at most one idea's list per site, counting the site's pending ideas from earlier runs. (B,C) Pass 1: maximum matching of ideas to URLs under these capacities (augmenting paths over a graph of ideas × eligible URLs). Pass 2: round-robin over ideas in run order, each turn adding the next takeable URL in eligibility order, until no idea can take another. Deterministic: ideas in config-site then replace-URL order, URLs in the first citing page's eligibility order.
- `predeploy-dilutor-swap.ts` `main` and `rebalance-dilutors.ts` `main`: build the run's ideas from the pre-write ledger, leaving out a site that already holds a pending idea for the same replace URL (as `rebalance-dilutors.ts` does with `pendingIdeas`; the re-check inside `ideasFor` stays), (C) call the selector, halt on exhaustion with its counts, then `admitDilutorUrls` every offered URL and the single `recordSwapIdeas` write as today.
- Tests named above.

Consumers of changed state:
- `projectedDilutorTally` and `maySiteTakeUrl` (`dilutor-contract.ts`): unchanged; every offered URL is admitted so later runs see the reservations.
- `dilutor-choice` unit, `update-units.ts` `resolveDilutorEntry`, `finalize-network.ts` `resolveCycleSite`, `link-allocator.ts` `applyDilutorSwaps`: read `candidate_urls` and the choice; unchanged. Disjoint per-site lists keep two ideas of one site from choosing the same URL, which `applyDilutorSwaps` would leave half-applied (final-check B).
- `rebalance-dilutors.ts` `REBALANCE_SAME_CANDIDATES`: compares a rejected idea's list with the new list; Open for the plan: confirm the deterministic order keeps that check meaningful.
- `verify-network.ts` `DILUTOR_SITE_OVERLAP`: the cap keeps it clear. (C)

Excluded: the cap value, removal of a dead link without replacement, per-page ideas.
