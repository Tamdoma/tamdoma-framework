# satellite-truth fork notes: slot C (blind)

Date 2026-12-02. Paths are under `.claude/` unless they start with `issues/` or `learnings/`. Evidence tiers: operator, practitioner, better-than-training (code read or probe run today), model-knowledge.

Summary of picks: Q1 a-minus (drop at the citation source, delete the assembly veto), Q2 a plus a fail-closed comparison, Q3 a with one shared log parser, Q4 a.

## Q1 · Provider-site URLs (#998, #999)

### Pick: a-minus

Option a, with one change: delete `PROVIDER_WEBSITE_LINKED` instead of rewiring it to the shared matcher.

- P1.1 `build-pools.ts` drops every citation whose host is a provider website host or a subdomain of it, at fresh freeze and at append. The provider set is every provider in `providers.json` across all target cities, plus `config.client.primary_site`.
- P1.2 The matcher is the host rule already in `build-providers.ts` `matchField` (`www.` stripped both sides, equal or `.`-suffix). Export that one predicate from `build-providers.ts`. `matchField` and `build-pools.ts` both call it. No new file.
- P1.3 Delete `PROVIDER_WEBSITE_LINKED`, `providerByWebsiteHost` and its map plumbing from `content-weaver-contract.ts`. `OUTBOUND_LINK_UNPLANNED` in the same function already refuses every absolute link outside dilutor URLs, the client URL and provider Google profile URLs. A writer cannot add a provider-site link on its own. The only way one reaches a page is as a planned dilutor, and dilutors come only from citations.
- P1.4 Each dropped citation prints one line (URL and matched provider), the same way `build-providers.ts` prints excluded providers. A drop is not a halt.

Reason. The defect is split truth: two host matchers and no provider knowledge where dilutor candidates are born. One filter at the source removes the class for every downstream reader: dilutor fit, the plan, the content lane and the cadence lane. The second matcher then has no job, so it goes. Net code goes down.

Cost. One exported predicate, a filter in `citationsPoolFile` and `mergedCitations`, one print, test fixture updates, and the deletion in the contract with its tests moved to expect `OUTBOUND_LINK_UNPLANNED`. Networks planned before the fix keep provider-site dilutors until their pools are rebuilt (see T1.2).

### Does any citation consumer need a provider-site URL? No.

- `topic-facts.ts` `buildTopicFactsFile`: a fact needs a usable capture for its `source_url`. The citation is only a publisher lookup with the capture publisher as the second source. A fact source does not have to be a citation.
- `build-providers.ts`: provider facts and `website` carry their own `source_url`. The script never reads citations.
- `content-weaver-contract.ts` `sentenceCredit`: a provider claim sourced from the provider's own site is credited when the sentence names the host as text. No link, no citation lookup.
- Review and comparison pages: provider links must target the Google profile. A provider website link inside an item is refused today (contract tests "A provider's own website link inside an item stays refused").
- `prepare-briefs.ts`, `assemble-page.ts`, `verify-network.ts`, `home-display.ts`, `check-editorial-direction.ts`: citations feed only the proper-noun allowlist, and only for URLs that are the page's dilutors.
- `dilutor-opener.ts`, `dilutor-fit.ts --check`, `topic-facts.ts` binding: hash of the file only.
- `network-plan.ts`, `site-draws.ts`, `run-drip-cadence.ts` `requireCitation`: citations become dilutors, outbound authority links and refresh candidates. These are the uses that must never see a provider site.

### Rejected

- Fork a as written (keep `PROVIDER_WEBSITE_LINKED` on the shared matcher). It keeps a duplicate veto for a case `OUTBOUND_LINK_UNPLANNED` already refuses. It also cannot do the job it is kept for: info pages without `provider_context` run with `EMPTY_GEOGRAPHY`, so the host map is empty, and the map is per geography, so another city's provider passes. Signpost 2a says delete duplicate vetoes.
- b (citations stay raw, filter in `dilutor-fit.ts`). No consumer needs the raw provider URLs, so keeping them buys nothing. The cadence lane reads `citations.json` directly through `requireCitation` and would still accept a provider site. Every new citation reader would have to remember the filter.
- c (fix only the assembly matcher). The model still judges provider pages eligible, the plan still draws them, and the run halts late at assembly after pages are written. The reporter's cost was 139 links on 51 pages and 18 rewrites. It also misses pages with empty geography.
- Sub-question, platform-host rule: no. A provider whose website is `facebook.com/<page>` makes the filter drop all `facebook.com` citations. That over-drops in the safe direction, and social hosts are poor dilutors anyway. No report shows the case. Adding a URL-prefix mode adds a second matching rule to the one place we are trying to make single.

### Evidence

- E1.1 better-than-training, code read 2026-12-02: `content-weaver-contract.ts` `assertPageLinks` ends with `allowedTargets = dilutorUrls + clientUrl + providerByGbp keys` and throws `OUTBOUND_LINK_UNPLANNED` for any other absolute link.
- E1.2 better-than-training, 2026-12-02: `assemble-page.ts` and `verify-network.ts` call `assertClaimBindings` with `brief.provider_context ?? EMPTY_GEOGRAPHY` and `site.geography ?? EMPTY_GEOGRAPHY`.
- E1.3 better-than-training, 2026-12-02: `build-pools.ts` has no host filter and reads `providers.json` only for a scratch copy. `mergedCitations` validates fresh entries only. `dilutor-contract.ts` `assertJudgmentsUsable` checks exact citation membership only.
- E1.4 better-than-training, 2026-12-02: `run-drip-cadence.ts` `requireCitation` checks banned domains, sibling domains and citation membership. No provider check.
- E1.5 better-than-training, 2026-12-02: two `urlHost` functions exist. The contract one strips `www.`. The `verify-network.ts` one keeps `www.` and the port, and its `isClientDomain` already matches subdomains.
- E1.6 better-than-training, 2026-12-02 (Haiku read, spot-checked on the lines above): the citation consumer list in "Does any citation consumer need" above.
- E1.7 practitioner, #998 and #999, 2026-12: 7 provider hosts bound as dilutors, `catalog.fscj.edu` passed against `www.fscj.edu`, hand repair of 51 pages.
- E1.8 operator, 2026-12-02 door message 2: reduce code first, remove the complexity that causes the issue.

### Pitfalls

- T1.1 `providers.json` missing when pools freeze. Removed by: the fresh build and the append both require it and halt when it is absent. The finalize route already runs build-providers before build-pools.
- T1.2 Existing networks. Filtering the whole merged list at append changes `citations_sha256`, so dilutor fit and topic facts read `STALE` and the network must replan. That is the wanted repair for an affected network, and a no-op for a clean one. Removed as a surprise by: the drop print names each URL, and the leaf says in its remedy line that a drop on append needs a refit and replan. Deleting the assembly veto means a network that is never rebuilt is not caught. Its exact-host check never caught subdomains or empty-geography pages either.
- T1.3 The filter leaves too few citations. `site-draws.ts` already halts on a dilutor shortage. Removed by: the drop lines sit right above that halt, and one sentence in `search-pools-citations.md` tells the researcher not to collect pages on a ranked provider's site.
- T1.4 Host parsing. Use `new URL(...).hostname` as `matchField` does, not the contract's regex, so ports, case and userinfo cannot split the result.
- T1.5 Gaps the host rule leaves, accepted: a provider whose website is itself a subdomain (`beauty.school.edu`) does not match `www.school.edu`, and a provider page hosted on a vendor domain does not match. Closing these needs a public-suffix list, which is a new dependency for no reported case.
- T1.6 The client. `PROVIDER_WEBSITE_LINKED` exempts only the exact `clientUrl`. The source filter must include the client's host from the config, not rely on the client being in `providers.json`.

### Questions the fork does not ask

- Q1.1 Should domains in `excluded-providers.json` also be dropped from citations? Those providers are not in `providers.json`, so the filter as picked lets their sites through as dilutors.
- Q1.2 `verify-network.ts` keeps its own `urlHost` and `isClientDomain`. Same split, client side. In scope for this leaf or left alone? My answer: leave it, no report.
- Q1.3 Does the cadence lane's `bannedOutboundDomains` need the provider hosts, or is the citation filter enough? My answer: the filter is enough, because `requireCitation` demands membership.

## Q2 · TTL default (#990)

### Pick: a, plus a fail-closed comparison

- P2.1 One exported reader in `satellite-ledger.ts` returns the configured value, else the schema default, and refuses anything that is not a positive integer. `resolve-gate.ts` and `audit-core.ts` both call it. `audit-core.ts` `attestationTtlDays` is deleted.
- P2.2 `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days` becomes optional, so a raw arithmetic read fails the type check.
- P2.3 In `approveSatelliteGate`, write the test as `!(now - completedAt <= ttlMs)`. Any `NaN` then refuses. `readDeployReadiness` is a raw `readJson`, so a malformed `network_audit_completed_at` gives `NaN` today and passes the same way the missing TTL does. Same line count.

Reason. The type lies (required number for a field the schema makes optional), and the rule "configured, else schema default" already exists once in `audit-core.ts`. Moving that one function to the config owner and making the type true removes the trap without a new mechanism. Net code is flat.

Cost. Move one function, one type character, two call sites, one new test for the absent-field case. The audit's halt code for a bad value may change name unless the reader's error is mapped.

### Rejected

- b (`useDefaults` in `readSatelliteConfig`). It does not reach the audit: `audit-io.ts` `readConfig` is a raw `readJson` with no Ajv, so two readers still disagree. It mutates the parsed object, which changes about 30 other defaulted fields at once, including ones read with their own inline rules (`lighthouse_sample_size_per_site || 0`, `lighthouse_floors || {}` in `audit-core.ts`). One live defect does not justify a behavior change that wide.
- c (inline `??` in `resolve-gate.ts`). The rule then lives in two files and the type still lies, so the third reader repeats #990.
- Not listed, make the field required in the schema: both shipped examples and every consumer config that follows them would fail validation. That blocks valid work.
- Not listed, delete the knob and use a constant 30: `strategy` is `additionalProperties: false`, so configs that set the field would fail, and fixtures use 14.

### Evidence

- E2.1 better-than-training, 2026-12-02: `resolve-gate.ts` `approveSatelliteGate` multiplies the raw field. `satellite-ledger.ts` compiles Ajv without `useDefaults` and types the field as `number`.
- E2.2 better-than-training, 2026-12-02: `audit-core.ts` `attestationTtlDays` holds the full rule and is the only other non-test reader. `audit-io.ts` `readConfig` does not validate.
- E2.3 better-than-training, 2026-12-02: the schema marks the field `integer`, `minimum: 1`, `default: 30`, not required. `strategy` has `additionalProperties: false`.
- E2.4 practitioner, `learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md`: the same mechanism already cost one review round in the audit.
- E2.5 model-knowledge: Ajv `useDefaults` writes defaults into the validated object in place.

### Pitfalls

- T2.1 The typecheck only bites if strict null checks are on. Removed by: the leaf runs `bun run hooks:typecheck` with the gate line unfixed and sees it fail first.
- T2.2 Every fixture sets the field, so the absent case is untested. Removed by: one gate test built from the shipped example config with an audit older than 30 days.
- T2.3 `workflow/scripts/test-satellite-network-blueprint.ts` has its own config type and its own stale arithmetic. It sets the field, so it is not a defect. Leave it.

### Questions the fork does not ask

- Q2.1 Which other optional-with-default fields does `SatelliteNetworkConfig` declare as required? The type lie is the reinforcing part of this loop. A one-time comparison of type against schema would show whether #990 has siblings. Charted here or left until a report shows one? Signpost 1a says leave it.

## Q3 · Armed trap (#994)

### Pick: a, with one parser

- P3.1 The preload appends one `armed` line at load. It throws at load when `SATELLITE_REPLAY_TRAP_LOG` is unset, which removes the silent `if (logPath)` skip.
- P3.2 One parser in `satellite-replay-consumer.ts` takes a log path and returns the armed count and the hit list. `readTrapHits` returns its hits. `checkTrap` calls it and fails on a missing log, on zero armed lines, and on any hit. The private parsing in `checkTrap` is deleted.

Reason. Absent evidence and clean evidence look the same on disk. Only the trapped process can say it loaded the trap, so the proof has to be written by the preload. This is a missing fact, not excess complexity, so a few added lines are allowed. Net: about 5 lines added, about 5 removed.

Cost. Preload change, parser move, checker change, and an armed line in every passing checker fixture.

### Rejected

- b (consumer creates an empty log). It proves setup ran. A dropped preload flag still passes, and that is the first failure the lesson names.
- c (inspect session argv or `BUN_OPTIONS`). Sessions never carry the preload by design: the claude CLI is bun-compiled and would trap its own calls (`satellite-replay-consumer.ts` header). The trap rides only on driver-spawned bun scripts, which the receipt's session argv does not record. The check would be wrong for every run, and it would test a flag, not a load.

### Evidence

- E3.1 better-than-training, probe 2026-12-02, bun 1.4.5, scratch folder outside the repo: a preload passed through `BUN_OPTIONS=--preload=<file>` ran in the parent script, in a child `bun child.ts`, in `bun -e` and under `bun test`, and each wrote its own line. It did not run for `bun --version`. A preload that throws on an unset log path exits 1 before user code.
- E3.2 better-than-training, 2026-12-02: `satellite-replay-fetch-trap.ts` writes only on a caught request and skips the write when the env var is unset. `checkTrap` returns pass on a missing file. `readTrapHits` returns `[]` on a missing file.
- E3.3 better-than-training, 2026-12-02: `run-satellite-live-replay.ts` `spawnBun` adds `BUN_OPTIONS` only after `applyConsumerEnv` sets the module flag. `run-satellite-update-replay.ts` also injects the preload into session-spawned bun through a PATH shim.
- E3.4 practitioner, `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md`, review-A Nit N3.

### Pitfalls

- T3.1 Many processes write `armed` lines. `readTrapHits` callers that treat every line as a hit would fail every run. Removed by: the single parser tells the two line kinds apart, and nothing else parses the log.
- T3.2 One armed line proves one process loaded the trap, not all of them. The checker cannot know how many bun scripts ran. Accepted. State it in the check's comment as what the check proves.
- T3.3 Throwing on an unset log path crashes any bun process that preloads the trap without the env var. Removed by: `consumer.env` and `trialEnv` both set it, and the leaf greps the four runners and the update-replay shim for a spawn that drops it.
- T3.4 Old evidence dirs have no armed line and fail a re-check. Correct result, since they never proved arming. Name it in the leaf so nobody reads it as a regression.
- T3.5 Concurrent appends. Short single `appendFileSync` lines in append mode do not interleave on Linux. model-knowledge.

### Questions the fork does not ask

- Q3.1 Three other runners report zero trap hits (`run-satellite-update-replay.ts` AC1, `run-satellite-cadence-capture.ts` verdict `trap_hits`, `record-homepage-chain.ts`). Should each also demand an armed line, or keep counting hits only? I did not confirm that the cadence capture spawns any trapped bun process, so its `trap_hits: 0` may prove nothing today. Low confidence. With the shared parser the demand is one condition per runner.
- Q3.2 The live replay does not trap bun scripts that a session starts, only driver spawns. The update replay covers them with its PATH shim. Is "zero paid API calls" in the live replay meant to cover session-spawned scripts? Not part of #994.
- Q3.3 Side note for whoever owns it: `workflow/scripts/lib/fetch-call-log-shim.ts` says `BUN_OPTIONS` does nothing (bun 1.4.2). Probe E3.1 shows it works on 1.4.5. Not this chart's work.

## Q4 · Split

### Pick: a, three standalone issues

Reason. No shared code, no shared files, and each has its own proof: a pools fixture with provider-site citations, a gate test with the field absent, a checker fixture with no armed line. Q1 changes frozen artifacts and prose for a model-run lane and will take review rounds. Q2 and Q3 are a few lines each and should not wait behind it.

Cost. Three lifecycle runs instead of one.

### Rejected

- b (one leaf). One review finding on the provider filter would hold the two small fixes, and the check slot would review three unrelated diffs as one.
- Not listed, two issues (Q1 alone, Q2 with Q3 as "absence reads as pass"): they share a loop name, not code or a test. Pairing saves one run and couples two unrelated proofs.

### Evidence

- E4.1 better-than-training, 2026-12-02: the touched files are disjoint. Q1 `arch-discover-providers/scripts/*` and `content-weaver-contract.ts`. Q2 `satellite-ledger.ts`, `resolve-gate.ts`, `audit-core.ts`. Q3 `workflow/scripts/lib/satellite-replay-*.ts` and `check-satellite-live-replay.ts`.
- E4.2 operator, fork text: "The three outcomes are independently checkable."

### Pitfalls

- T4.1 Q1 and Q2 both edit satellite test fixtures. Removed by: file ownership per leaf, as E4.1 lists. No fixture file is shared.

### Questions the fork does not ask

- Q4.1 Order. My answer: Q2 and Q3 first because they are small and silent today, Q1 next because it has an operator workaround.

## Inputs

Read: brief, INTAKE.md, fork `## Question` and `### Carries`, signposts `## Taken` and the `## Needs` correction, both lesson histories, the named sections of the live surfaces. The citation-consumer facts came from one Haiku read. I spot-checked the lines my picks depend on (E1.1, E1.2, E1.4, `sentenceCredit`, `buildTopicFactsFile`). Not read: `map-merged.md`, real network data under `.spec`, `link-allocator.ts` beyond what the Haiku read reported.
