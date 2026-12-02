# Implementation report: provider-site-citations

Base `d26110e93704474a205e8c2e7d4213433b8c2ebc` (origin/main), committed head `b54aead2e59acd9e0da7f08d51333a52b608c43b`. Branch commits: `ac536632ca` red-first acceptance tests (planning), `b418469280` U2 assembly-veto deletion, `40b012d7e4` U1 predicate/drops/refusal/docs, `b54aead2e5` negative-suite expectation correction.

## Refreshes

1. Implement start: prior base `c87d6f386fb81877da6bb54c757ae6ac1918ef42`, prior head `fd35b924632e0799634d08ee12e1ecdca4b4d3b1`; rebased clean (no conflicts) onto origin/main — new base `148ce5e882a61d51207c2076cd2f9d3a9a20d625`, new head `5935c477c894c20a1c410c282cc9ed6f62e1963b`.
2. Implement end (after both wave commits landed): main had moved to `d26110e93704474a205e8c2e7d4213433b8c2ebc`; rebased clean (3/3 replayed, no conflicts) — new base `d26110e937`, head before the negative-suite correction `40b012d7e4`.

## Delegation

Config `implement: subagents`, wave 1 = [U1, U2] in parallel, both worker worktrees created at `5935c477c894c20a1c410c282cc9ed6f62e1963b`, both removed after cherry-pick. No empty commits. No paid sessions and no grant-covered operations: every proof is in-process `bun test` with mkdtemp scratch; no budgets apply.

### U1 (worker psc-u1 / t4sj) — predicate, drops, check refusal, pool docs

Commit `95b75fdeb5` (cherry-picked as `40b012d7e4`). Changed files and reasons:

- `build-providers.ts` — D1: exported `hostOrSubdomainOf` plus `normalizeHost`; `matchField` re-expressed as the single predicate call. `stripWww` deleted — `matchField` was its only remaining caller.
- `build-pools.ts` — D2 `loadProviderSites` (schema-compile-only, FROZEN_POOLS_INVALID halts naming providers.json); D3 `citationHost` + `dropProviderSiteEntries` printing `drop citation <url>: provider site <name>`; D4 fresh-build drop before `assertCitationsAccepted`; D5 `mergedCitations` rework (frozen drop, fresh dedupe against original frozen URLs then drop, null only when nothing dropped frozen-side and no fresh survives, sources/item_sources re-derived); D6 `assertNoProviderSiteCitations` in both check routes after validation+smell before `parityGate`, one offender line each then the remedy carrying the invocation's paths and `--pages plan` when invoked so; D7 prospective route writes citations.json right after a non-null merge before the ownership split, post-gate write deleted.
- `search-pools-citations.md` — one sentence: pages on a ranked provider's or the client's site are not collected as citation candidates.
- `build-pools-file.md` — every citation-behavior claim updated (exit-1 preflight, recorded-check sentence, exit-0 append sentence, planned-network route, exit-1 code list, POOLS_SOURCE_REJECTED note).

Worker evidence (all exit 0): `check u1-build-pools: 0 …/check-u1-build-pools-1796217860750-3668677.log` (53 pass), `check u1-pool-parity: 0 …/check-u1-pool-parity-1796217864324-3668825.log` (3 pass), `check u1-exclusion: 0 …/check-u1-exclusion-1796217866897-3669057.log` (11 pass), `check u1-about-titles: 0 …/check-u1-about-titles-1796217867608-3669141.log` (1 pass). Worker limitation noted: one transient run-check hang on the first pool-parity run, killed at its tool timeout before the runner produced output; no capture pair, no `check` line and no stray process existed afterward (verified — nothing to clean, no grant applies), rerun through the identical command passed cleanly.

### U2 (worker psc-u2 / t4sk) — assembly veto deletion

Commit `092cc0a108` (cherry-picked as `b418469280`). Changed files: `content-weaver-contract.ts` (PROVIDER_WEBSITE_LINKED removed from the code list, `providerByWebsiteHost` construction/threading/type entry/veto block removed, `urlHost` kept for `sentenceCredit`); `finding-records.ts` (`provider_website_linked` record deleted, its remedy sentence moved verbatim into `outbound_link_unplanned`). No test files touched. Evidence: `check u2-finding-records: 0 …/check-u2-finding-records-1796216811173-3101436.log` (13 pass), `check u2-weaver-contract: 0 …/check-u2-weaver-contract-1796216820851-3114787.log` (98 pass), `check u2-e2e: 0 …/check-u2-e2e-1796216824248-3115565.log` (11 pass).

Post-pick lane verification of U2's three suites: `check lane-u2-tests: 0 …/check-lane-u2-tests-1796216903924-3131338.log`.

## Test-expectation correction (b54aead2e5)

One wrong expectation, corrected under the implement-seat exception with a `Test-Change:` trailer: `fixture-network/phases/negative-suite.ts` `schema-violation-in-real-step-output` expected `/PROVIDERS_SCHEMA_INVALID/`. The leaf's `loadProviderSites` halts `FROZEN_POOLS_INVALID: providers.json: providers schema: …` on the same corrupted input before any later validation step can run — the first failing verify output (`check-cheap-1796218086946-3678862.log`) is the cited real output. The negative case still exercises the same corruption, fails at the same step, and proves the pipeline refuses a schema-violating providers.json. No other expectation changed.

## Done-criterion proof results

All run on the rebased head in the lane worktree; commands exit 0 unless noted.

1. C1 — `check proof-c1-build-pools: 0 …/check-proof-c1-build-pools-1796218015750-3675902.log` (53 pass, on commit `40b012d7e4` tree). Deliberate break (plan implementation note): `hostOrSubdomainOf` forced to return false — `check proof-c1-deliberate-break: 1 …/check-proof-c1-deliberate-break-1796218056345-3678222.log` turns exactly the two criterion-1 drop tests red; break reverted, `check proof-c1-post-revert: 0 …/check-proof-c1-post-revert-1796218062126-3678618.log`.
2. C2 — `check proof-c2-pool-parity-full: 0 …/check-proof-c2-pool-parity-full-1796218040828-3677230.log` (28 pass, full file, on `40b012d7e4` tree; the negative-suite correction commit touches no input of this proof).
3. C3 — covered inside the C1 and C2 suites (53/28 pass) plus the about-titles exemption fence: full-file `check proof-c3-about-titles: 0 …/check-proof-c3-about-titles-1796218028291-3677004.log`.
4. C4 — `check proof-c4-unit: 0 …/check-proof-c4-unit-1796218023526-3676218.log` (content-weaver-contract 98 pass + finding-records 13 pass), `check proof-c4-e2e: 0 …/check-proof-c4-e2e-1796218026895-3676802.log` (11 pass). Repo grep `grep -rn "PROVIDER_WEBSITE_LINKED\|provider_website_linked" .claude/` prints nothing (exit 1, empty — kept at `/tmp/psc-c4-grep.txt`, 0 lines).
5. C5 — `check proof-c5-exclusion: 0 …/check-proof-c5-exclusion-1796218019485-3676134.log` (11 pass, file unchanged).

The corrected negative suite itself: `check proof-negative-suite: 0 …/check-proof-negative-suite-1796218208609-3705230.log` (the exact `test:satellite-fixture-network` command) — red before the correction inside the first verify run, green after: fail-before/pass-after recorded.

## Checks

`akrogon verify` on the committed head `b54aead2e5`: first run red on cheap (the outdated negative-suite expectation above, cause in the leaf's diff — not a retry/known-red case); after the correction `verify leaf b54aead2e59acd9e0da7f08d51333a52b608c43b: green` — `verify setup: 0 …/check-setup-1796218216516-3715057.log`, `verify cheap: 0 …/check-cheap-1796218240573-3715057.log`. No `merge_checks` run (the land run owns them). No advisory entries configured. No removals of checks, gates or tests in this leaf beyond the deleted veto code and the single corrected expectation, both listed above.

Wall times: every command seconds-scale as printed in the logs (verify cheap ≈ 4 min end-to-end including setup; pool-parity 9s; the negative-suite fixture run ≈ 40s inside its 75s timeout). No command sized hours or unknown ran. No slow-run in-branch fixes, no reused stages.

## Docs

`build-pools-file.md` (all citation claims, D14) and `search-pools-citations.md` (locked sentence) edited by U1. SKILL.md/AREA.md lines verified still true — no edits needed, matching the plan.

## Known limitations and unverified criteria

- Design-accepted limits: no public-suffix list (a provider website itself a subdomain, or vendor-hosted pages, escapes the match); a `facebook.com` provider website over-drops in the safe direction.
- D7 consequence as locked: the prospective-route citations write lands even when an owned build's draw gate later fails.
- Unverified criteria: none — every done-criterion's proof passed on the committed head.

## check.fix round 1 (2026-12-02)

B's check.repair handed one item to A: F1 — the `/not collect[\s\S]{0,120}provider/` assertion in build-pools.test.ts was a sourceless proxy for the researcher-model's wording choice. B repaired F2 (runbook no-write promises, `ec4c7828a8`) and F3 (no-new-citations rebuild cases, `eabd0d9807`, deliberate-break evidence `check repair-b-f3-deliberate-break: 1 …/check-repair-b-f3-deliberate-break-1796218890409-3810187.log`, green `check repair-b-f3-pool-parity: 0 …/check-repair-b-f3-pool-parity-1796218906774-3810791.log`) itself.

A's F1 repair, before commit `eabd0d98074af2624165a8fde5918e44de65dd59` → after commit `0836e59bc456123d26c4b26f51c7d4ed628f7cbd`:

- Model-choice reading recorded under plan.md `## Implementation notes` (dated 2026-12-02): the instruction wording is the researcher-model's choice with no named one-right-answer source; the choice is read on the sentence itself at `search-pools-citations.md` line 36; the function assertions on literal tokens stay.
- Proxy assertion removed from build-pools.test.ts in its own commit citing the refused output (an equally correct phrasing the regex rejects, per review-B F1) and standing-design's model-choice line, with the `Test-Change:` trailer. The removal is the only test-removal in this pass; the instruction text itself is unchanged and states the rule.
- Refresh after the repair commit: origin/main unchanged at `d26110e937`, branch already up to date, no rebase needed.
- Proof rerun: `check fix-f1-build-pools: 0 …/check-fix-f1-build-pools-1796219028139-3835939.log` (53 pass) on content identical to the committed tree — the build-pools suite is the only criterion-proof input this pass changed; pool-parity green proof on `eabd0d9807` (B's run) covers C2/C3-append because this pass changed no input of it; C4/C5 inputs unchanged since their greens.
- `akrogon verify` on committed head `0836e59bc456123d26c4b26f51c7d4ed628f7cbd`: green — `verify cheap: 0 …/check-cheap-1796219779597-3852317.log`. No merge_checks run. Wall times seconds-to-minutes-scale as before (verify cheap ≈ 12 min end-to-end).
