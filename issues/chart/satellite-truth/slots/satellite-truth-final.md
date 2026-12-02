# Proposed final shape: satellite-truth (A's picks under Full autopilot, one pick for the fork)

Corrections to the merged notes are marked [corr]. Slot tags name who holds each line.

## Q1 pick: a, with the assembly veto deleted (A's)

1. One predicate, exported from `arch-discover-providers/scripts/build-providers.ts` (no new module): a URL's host (`new URL().hostname`, lowercase, leading `www.` and trailing dot stripped) equals a website's host or is a subdomain of it. `matchField` uses it for domain entries. (B,C; A takes C R5)
2. `build-pools.ts` reads `<output dir>/providers.json` and halts when it is absent [corr, C R4; B dissents: read when present]. The provider set is every provider website in every geography plus config `client.primary_site`. (B,C)
3. A citation is dropped when its `url` or its `probe.final_url` matches the set (B). One printed line per drop names the URL and the matched provider (A,B,C). Drop, never halt (A,B,C).
4. The drop runs at fresh build and in `mergedCitations` over the frozen and fresh lists together, before the "citations.json unchanged" early return, so a rebuild with zero fresh observations rewrites `citations.json` without provider URLs [corr, B 2 and C R2].
5. `build-pools.ts --check` refuses a frozen `citations.json` holding a provider-site URL, naming the URL, the provider and the remedy: rerun the build (step 4 drops it); pages already planned or written with it go through `predeploy-dilutor-swap.ts <network_id> <url>`, then the existing refit for the `STALE` fit [corr, B 2 and C R2].
6. Delete `PROVIDER_WEBSITE_LINKED`, `providerByWebsiteHost`, the contract's `urlHost` and the `provider_website_linked` finding record; its tests move to expect `OUTBOUND_LINK_UNPLANNED` [corr, B 1 yields to C R1].
7. One sentence in `discovery/search-pools-citations.md` saying pages on a ranked provider's or the client's site are not collected as citations (A,C).
8. Open for the plan (C R3): which existing step refuses or redraws a planned dilutor that is no longer a frozen citation. If none does, the plan names the smallest route, never a restored assembly veto.
9. Not built: platform-host rule, excluded-provider domains, the other client-host matchers (A,B,C after rebuttals).

## Q2 pick: a (A's)

1. One exported reader in `satellite-ledger.ts`: configured value, else `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')`, refusing anything not a positive integer with a plain error. `resolve-gate.ts` and `audit-core.ts` call it; `audit-core.ts` `attestationTtlDays` is deleted and its caller keeps `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`. (A,B,C)
2. `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days` becomes optional. (A,B,C)
3. The gate comparison fails closed on `NaN`: `!(now - completedAt <= ttlMs)` refuses (C; B agrees). The stale message prints the resolved days (B).
4. Not built: Ajv `useDefaults`; other optional-with-default fields read raw (recorded for the operator).

## Q3 pick: a (A's)

1. The preload appends one `{"event":"armed","at":...}` line at load when `SATELLITE_REPLAY_TRAP_LOG` is set; no throw when unset [corr: A takes C R8; B rebuttal 5 now prefers the throw]. Hit lines keep `{url, at}`. (B)
2. One parser in `satellite-replay-consumer.ts` returns armed count and hits and throws on any other line; `readTrapHits` returns its hits and keeps `[]` for an empty `trap_log_path` (stub consumers). (A,B,C)
3. `checkTrap` uses that parser: missing log `trap-not-armed`, malformed line `shape-invalid`, any hit `trap-hit`, zero armed `trap-not-armed`; its private parse is deleted. (B; A,C agree)
4. The other three runners (`run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`) and `run-satellite-live-replay.ts`'s own hit read refuse a run whose log has no armed line when `trap_preload_flag` is set, after the leaf confirms each spawns a trapped bun process on every path before its hit read [corr, B 6 and C R9].
5. With 3 and 4 the "missing guard evidence passes" mechanism is stopped on every reachable trap-log reader, so this leaf retires the lesson line for learnings/history/2026-09-29-missing-guard-evidence-must-fail.md [corr, A: lesson rule Retire clause].

## Q4 pick: a (A's)

Three standalone issues, parallel, no blocked-by: `provider-site-links` (#998, #999), `audit-ttl-default` (#990, keeps its lesson line because other defaulted fields stay raw), `armed-fetch-trap` (#994). (A,B,C)
