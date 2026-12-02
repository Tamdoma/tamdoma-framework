# Merged notes: satellite-truth (A from satellite-truth-A.md, B from -B.md, C from -C.md)

## Q1 provider-site URLs (#998, #999)

Options:
- a. Drop provider-site URLs where citations are frozen, one shared matcher. (A,B,C) all pick a, and differ on the assembly veto (below).
  - Matcher: the host rule already in `build-providers.ts` `matchField` (`new URL(...).hostname`, lowercase, `www.` stripped both sides, equal or `.`-suffix). (A,B,C). B adds stripping a trailing dot. C: export the predicate from `build-providers.ts`, no new file. B: a small shared module.
  - Provider set: every provider in every geography of `providers.json`, plus the client's host from config `client.primary_site`. (B,C). B also adds `providers.client.website`.
  - Drop, not halt, with one printed line per dropped URL naming the matched provider, like `build-providers.ts` excluded-provider lines. (A,B,C)
  - Drop at fresh build and at append. C: the append filters the whole merged list, so an old network's frozen provider URLs leave and dilutor fit and topic facts read `STALE`, which routes to the existing refit. B: `--check` refuses a frozen `citations.json` holding a provider-site URL.
  - B: also test `citation.probe.final_url` against the matcher (a redirect can land on a provider site).
  - One sentence in `discovery/search-pools-citations.md` telling the researcher not to collect ranked-provider pages. (A,C)
- b. Citations stay raw, filter at fit and assembly. Rejected (A,B,C): no citation consumer needs a provider-site URL (B and C each listed every reader: `dilutor-fit.ts`, `network-plan.ts`, `proposal-context.ts`, `run-drip-cadence.ts` `requireCitation`, `topic-facts.ts`, the five allowlist readers, the hash-only readers), so each reader would need its own filter.
- c. Fix only assembly. Rejected (A,B,C): halts late after pages are written; the #998 cost was 139 links on 51 pages.
- Platform-host rule: no (A,B,C). No fixture or report has a platform website. A `facebook.com` provider over-drops in the safe direction.

Where slots differ:
- `PROVIDER_WEBSITE_LINKED`. (C) delete it and `providerByWebsiteHost`: `OUTBOUND_LINK_UNPLANNED` in the same `assertPageLinks` already refuses every absolute link outside dilutor URLs, the client URL and provider Google profiles, so a writer cannot add a provider-site link on its own; and the veto is empty on info pages, where #998's links were, because `assemble-page.ts` and `verify-network.ts` pass `provider_context ?? EMPTY_GEOGRAPHY`. (A spot-checked both, `content-weaver-contract.ts` `allowedTargets` and `assemble-page.ts` `EMPTY_GEOGRAPHY`, 2026-12-02.) (A,B) keep it on the shared matcher, B for hallucinated provider links in prose. B's own pitfall 1 names the same empty-geography gap.
- Old networks. (B) `--check` refuses frozen provider-site citations. (C) the append's whole-list filter plus the drop lines; a network never rebuilt is not caught, and the exact-host veto never caught subdomains or empty-geography pages either.

Evidence (better-than-training, code read 2026-12-02 by A, B, C): `content-weaver-contract.ts` `urlHost`, `providerByWebsiteHost`, `PROVIDER_WEBSITE_LINKED`, `allowedTargets`/`OUTBOUND_LINK_UNPLANNED`; `build-providers.ts` `stripWww`/`matchField`; `build-pools.ts` `citationRejection`, `assertCitationsAccepted`, `mergedCitations`, `runRecordedBuild` ("citations.json unchanged" on empty fresh); `dilutor-contract.ts` `assertJudgmentsUsable`; `SKILL.md` runs build-providers before build-pools. Practitioner: #998, #999.

Pitfalls:
- `providers.json` absent when pools freeze. Removed by: the finalize order already builds it first (A,B,C); C halts when absent; B reads it when present and keeps the client host from config either way (build-pools tests run with no providers file).
- The pool goes short after the drop. Removed by the existing shortage halt in `site-draws.ts`, with the drop lines printed above it. (B,C)
- Host parsing by regex breaks on ports and case. Removed by `new URL().hostname`. (B,C)
- Accepted gaps: a provider whose website is itself a subdomain does not match the bare domain, and vendor-hosted pages do not match; closing these needs a public-suffix list. (C)

Open questions raised:
- Excluded providers' domains (`excluded-providers.json`) dropped from citations too? (C)
- The other client-host matchers (`verify-network.ts` `isClientDomain`, `link-payload-core.ts` `isClientHost`, `audit-core.ts` QA attribution)? (B) fold them; (C) leave them, no report.

## Q2 TTL default (#990)

- a. One exported reader in `satellite-ledger.ts` (configured, else schema default, refusing a non-positive-integer), called by `resolve-gate.ts` and `audit-core.ts`, whose `attestationTtlDays` is deleted; type marks the field optional. (A,B,C)
  - The gate's comparison fails closed on `NaN`: an unparsable `network_audit_completed_at` passes today for the same reason. (B,C). C: `!(now - completedAt <= ttlMs)`; B: assert both timestamps finite.
  - Error: the shared reader throws a plain error; `audit-core.ts` keeps its `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`. (B,C)
  - The stale error message prints the resolved days, not the raw field. (B)
- b. Ajv `useDefaults`. Rejected (A,B,C). B probe 2026-12-02 (bun 1.4.5, scratch): it injects 5 keys into each shipped example and 15 and 16 keys into the frozen legacy configs, changing their canonical hash, which `legacy-config-compat.test.ts` asserts is unchanged. C: it does not reach the audit, whose `audit-io.ts` `readConfig` is a raw read.
- c. Inline `??` at the gate. Rejected (A,B,C): two copies, and the type still lies.
- Not listed and rejected (C): make the field required (shipped examples fail), or delete the knob (fixtures use 14).
- Pitfalls: every fixture sets the field, removed by one gate test from the shipped example config with an audit older than 30 days (B,C); the type check bites only with strict null checks, removed by running `bun run hooks:typecheck` with the gate line unfixed first (C).
- Open: other optional-with-default fields typed as required (B,C). C: leave until a report, per signpost 1a.

## Q3 armed trap (#994)

- a. The preload appends one `armed` line at load; one parser in `satellite-replay-consumer.ts` returns armed count and hits; `readTrapHits` returns its hits; `checkTrap` fails on a missing log, zero armed lines, or any hit; the private parse in `checkTrap` is deleted. (A,B,C)
  - Unset `SATELLITE_REPLAY_TRAP_LOG`: (C) the preload throws at load. (B) no armed line reaches the log, so the check already fails; no throw.
  - Failure order and names (B): missing log `trap-not-armed`, malformed line `shape-invalid`, any hit `trap-hit`, zero armed `trap-not-armed`.
  - The passing checker fixture writes one armed line. (B,C)
  - Hit lines keep `{url, at}` so hit fixtures stay valid. (B)
- b. Empty log at setup. Rejected (A,B,C): proves setup, not loading.
- c. Argv or `BUN_OPTIONS` inspection. Rejected (A,B,C): sessions never carry the preload by design (the claude CLI is bun-compiled), so receipts never show it.
- Evidence: C probe 2026-12-02, bun 1.4.5, scratch: a `BUN_OPTIONS=--preload` file ran in the parent script, a child `bun child.ts`, `bun -e` and `bun test`, each writing its own line; not for `bun --version`.
- Pitfalls: `readTrapHits` would throw on armed lines, removed by the one parser (A,B,C); stub consumers with empty `trap_log_path` keep `readTrapHits` returning `[]` (B); old evidence dirs fail a re-check, which is correct and named in the leaf (C); one armed line proves one process, stated in the check's comment (C).
- Open: should the other three runners (`run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`) also demand an armed line? (B) yes when `trap_preload_flag` is set; (C) unconfirmed whether cadence capture spawns any trapped process, low confidence.

## Q4 split

- a. Three standalone issues: provider-site links (#998, #999), audit TTL default (#990), armed fetch trap (#994). (A,B,C). Touched files are disjoint (B,C).
- b. One leaf. Rejected (A,B,C).
- B pitfall: if Q1 folded `audit-core.ts` host matching, it would collide with Q2. Removed by keeping Q1 out of `audit-core.ts`.
