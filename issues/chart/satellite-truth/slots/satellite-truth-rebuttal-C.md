# Rebuttal: satellite-truth, slot C

Date 2026-12-02. Only points I would change in the merged notes. Evidence tier is better-than-training (code read today) unless marked.

## Q1

### R1 · `PROVIDER_WEBSITE_LINKED`: still delete

B keeps it for hallucinated provider links in prose. `OUTBOUND_LINK_UNPLANNED` already refuses those: `assertPageLinks` ends by throwing on every absolute link outside `dilutorUrls`, `clientUrl` and the provider Google profile URLs. The kept veto would only change the error name. It is also empty on info pages (`EMPTY_GEOGRAPHY`), which B's own pitfall 1 names. Signpost 2a: delete duplicate vetoes.

One condition on the delete, see R3.

### R2 · Old networks: I withdraw my mechanism and take B's check, with one addition

My note said the append filters the whole merged list, so old networks go `STALE` on their own. That is wrong for the common case. `build-pools.ts` `runRecordedBuild` returns early with "citations.json unchanged: no new citations" when `mergedCitations` gives `null`, so a refresh with no fresh citations never filters the frozen list.

Change:
- B's `--check` refusal of a frozen provider-site citation is the trigger. It uses the same predicate on the same file, so it is one rule, not a second veto.
- The build must be the repair. The whole-list filter runs before the "no new citations" return, so a rebuild with zero fresh observations rewrites `citations.json` without the provider URLs. Without this the check halts with no command that clears it.
- The halt and the drop lines name the remedy for pages already planned or written with the URL: `predeploy-dilutor-swap.ts <network_id> <url>` (the #999 workaround), then the existing refit route for the `STALE` fit.

### R3 · Open point the merged notes do not hold

After citations are cleaned, a provider URL can still sit in a planned `dilutors.json`. It is in `dilutorUrls`, so assembly allows it. I did not find a check that a planned dilutor is still a frozen citation outside the cadence lane's `requireCitation`. The leaf should confirm which existing step refuses or redraws that dilutor (the `STALE` refit and replan route is the candidate). If none does, that is the one case where the kept veto would still do work, and only on pages with provider context. I would still delete and fix the route, not keep a partial veto.

### R4 · `providers.json` absent: halt, do not skip

B reads it when present and falls back to the client host alone. A missing provider set then turns the filter off without a word. That is this chart's own loop (absence reads as pass, #994). The finalize order always builds providers first, so a halt blocks no valid run. The build-pools tests that run without the file get a providers fixture.

### R5 · Matcher home: export from `build-providers.ts`, no shared module

`build-providers.ts` guards its CLI with `import.meta.main`, so `build-pools.ts` can import the predicate with no side effect. Both users sit in the same `scripts/` folder. A new module adds a file for two callers.

### R6 · Client-host matchers: leave them

B folds `verify-network.ts` `isClientDomain`, `link-payload-core.ts` `isClientHost` and the `audit-core.ts` attribution into the shared matcher. No report names a defect in them, `isClientDomain` already matches subdomains, and B's own Q4 pitfall says touching `audit-core.ts` collides with the TTL leaf. Signpost 1a: live defects only.

### R7 · Excluded providers (my open question)

My view: leave them out of the filter. `excluded-providers.json` records an operator choice about ranking, not about linking, and no report shows an excluded provider's site as a dilutor.

## Q2

No disagreement. On the `NaN` guard I prefer the inverted comparison (same line count) over B's two finite asserts, but either closes the gap.

## Q3

### R8 · Unset log path: I move to B, no throw

The trap still blocks the request when the log path is unset, so no paid call leaves. The armed line already fails the check when no process could write. The throw adds a crash mode for no extra proof.

### R9 · Other three runners (my low-confidence question)

Resolved in B's favor. `run-satellite-cadence-capture.ts` calls `runBun` at three sites and `applyConsumerEnv` sets the preload flag, so it does spawn trapped processes. `record-homepage-chain.ts` and `run-satellite-update-replay.ts` do too. Demanding an armed line there is one condition per runner on the shared parser. The leaf should confirm each runner spawns at least one trapped process before its hit read on every path, so the demand cannot fail a valid run.

## Q4

No disagreement.
