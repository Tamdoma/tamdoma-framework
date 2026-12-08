# implementation report: satellite-plan-trim-area

Base: 8264fb305ed22ea8a4f996e1d45bf8b7299603f2 (origin/main at refresh; branch rebased once mid-pass from 38692cd833)
Committed head: 87b19f624c, rebased onto origin/main aac2ffaf6b after the pass (clean), refreshed again onto origin/main d035b11efd after main moved with satellite-render restore commits (clean, zero overlapping files); the orphan-fixture commit was re-messaged after rebase so every deleted fixture file carries its own Test-Change trailer — the tree is byte-identical to the green-tested 26b8038ab5 tree, so the proofs stand. Pure-deletion diff: 35 files changed, 2081 lines deleted, no insertions.
Route: no-lifecycle implement (lean-tests forks/cut-order.md correction 2026-12-07): implemented straight from brief.md and design.md, no plan.md, no review pass, named-test-file proofs through akrogon run-check, cheap through akrogon verify; land verify is the proof.

## Keep rule applied (2026-12-05)

A case stays only with a named keep reason: lint/types/schemas/contracts:verify surfaces; protection negatives (P1-P11 rows and gate/refusal machinery with the same shape); money and spend, data loss, outside service contracts, crash and recovery, races, migrations; kept end-to-end spines; step-bench dependencies; walk-control replays; the renderer sweep; flag-C regression catchers. Any other case stays only when its wrong result is silent and reaches a deliverable or outside system, and is not a small detail. Loud refusals (halt nonzero, nothing written) are not a keep reason by themselves: a stuck workflow is visible to the agent at once. Test-harness self-tests are not a keep reason. "reproduce/red-first/criterion-tests" commit provenance marks planned acceptance evidence, not a caught regression, unless the reproduction names a defect found in production or review (F-numbered repair citations, issue-numbered reproducers and named defect reproducers count).

## Proofs on the final head

`akrogon verify` on the committed head 87b19f624ce60df90d46c7a2bc2d03d414bc2bfa: setup 0 (check-setup-1796631388761-2791022.log), cheap 0 (check-cheap-1796631397876-2791022.log), receipt "verify leaf 87b19f624ce60df90d46c7a2bc2d03d414bc2bfa: green". Wall time about 2 minutes.

Final refresh proofs on the committed head 87b19f624c: `check final2-archplan: 0` (254 pass / 0 fail, 66.0s), `check final2-rest: 0` (386 pass / 0 fail, 60.2s), `check cheap-final2: 0`. Earlier post-rebase proofs on 26b8038ab5 (tree-identical apart from the trailer re-message): `check final-rebased-archplan: 0` (254 pass / 0 fail, 68.2s), `check final-rebased-rest: 0` (386 pass incl the e2e spine / 0 fail, 75.5s), `check cheap-rebased: 0`. Pre-rebase proofs on the pre-rebase head:

- `check final-archplan: 0` — arch-plan-satellite-network lane minus the e2e spine: 254 pass / 0 fail, 13 files, 69.0s (was 288 pass / 13 files / 93.97s on the last green merge log)
- `check final-archplan-e2e: 0` — one-client-link-e2e spine: 1 pass, 21.6s
- `check final-rest: 0` — discard, decommission, define-entity, anatomy, discover-providers, cadence-capture, update-replay, fixtures-verify: 385 pass / 0 fail, 38 files, 41.0s
- `check cheap: 0` — full framework:verify:cheap incl lint, both typechecks, skills:scan, contracts:verify, wiring-checks
- Plant records (scratch worktree of the final head, `plant<N>-red.txt`): every defect planted in a risk area the leaf trimmed went red under a surviving named case; see "Plant records" below.
- Survivor-reader check: no tracked file outside the leaf references any deleted test file or fixture (grep over package.json, verify-on-demand.txt, .claude hooks and skills); the three readers named in the order (`test:audit-satellite-network:unit`, `verify-on-demand.txt`, `test-run-isolation-fixture-roots.test.ts`) are clean.

## Totals

- Files on the leaf list: 57 + the stray `Test-Change` extraction artifact ignored; the design lists 57 substantive files.
- 3 files deleted whole by this leaf: link-resolution.test.ts, shutdown-proof.test.ts (decommission), acceptance.test.ts (anatomy).
- 2 files already gone upstream before the pass (state "gone"): e2e/satellite-live-replay.spec.mjs, e2e/satellite-update-replay.spec.mjs.
- 17 files trimmed per case; 35 files kept unchanged with a named keep reason.
- Roughly 63 test cases deleted (exact counts per file below); the arch-plan lane runs 34 fewer cases than its last green merge (288 → 254 + the separate e2e spine), the rest of the area 385 pass.
- 13 fixture files deleted (12 anatomy personas/jaccard/providers orphans + acceptance-era fixtures), no script lines deleted (every lane line is a directory glob that still runs live tests), no custom runner deleted (shutdown-proof.ts keeps its negative readers; init-preload, replan-kill-child, the e2e runner and the discover helpers all keep surviving readers).
- No file over 512 KB in the area's fixture folders.

## Per-file ledger

### admin-satellite-network-decommission (commit 39c400d026)

| file | verdict | detail |
|---|---|---|
| delete-worker-hosting.test.ts | kept unchanged | all 7 cases crash/recovery and outside-service-contract negatives of the paid decommission path; one reproduces the narrowed retry-budget defect of 9373b70e42 |
| link-resolution.test.ts | deleted whole | 5 loud-refusal negatives already exercised through the real teardown entry by shutdown-proof.ts runner cases negative.plan-version and negative.missing-slug plus run-fixtures.ts schema-skew coverage |
| shutdown-proof.test.ts | deleted whole | single case tested the runner's own runSteps aggregation helper; harness self-test |

### arch-define-entity (commit 7a23f3b43f)

| file | verdict | detail |
|---|---|---|
| generate-persona.test.ts | kept, trimmed 6 cases | deleted: canonical-output-path pin (wiring), harness sweep (self-test), voice-pool transition depth (tuple pin), local_qa QA generation (tuple pin), long-inputs cap test (small detail), persona-id derivation (pure-function pin, sha256 helper removed with it). Kept: allocator exhaustion/reserved-clash negatives, byte-identical rerun, schema minLength negative |
| business-name.test.ts | kept, trimmed 1 case | the case/punctuation/& vs and normalization row duplicates the locked-rule tuple block |
| business-name-pool-input.test.ts | kept unchanged | regression catcher: 8d2f47a761 reproduce commit for the parsed-pool traversal failure |
| editorial-identity-e2e.test.ts | kept unchanged | the large single end-to-end chain case |
| about-title-catalog.test.ts, select-identity.test.ts | kept unchanged | clash-rule tuples, exhaustion/handoff refusals, catalog matrices: distinctness-of-identity logic whose wrong result is silent and reaches deliverables |

### arch-differentiate-satellite-anatomy (commits 68301f8fdf, 2ff8111e05, c4428947a8)

| file | verdict | detail |
|---|---|---|
| acceptance.test.ts | deleted whole | assert-at-import script, not a bun test file. Mutation negatives are loud-refusal pins; pool floor counts pin static data size (small detail); smell rows duplicate pool-smell-rows.test.ts; determinism proven by network-plan byte-identity cases; provider_review ordering, sourced titles and accent folds are covered by network-plan's about-identity-title and accent-safe-slugs cases using the same mutant literal aroe-health-wellness-co; the Jaccard pin compared a fixture against itself |
| page-records-e2e.test.ts | kept, trimmed 6 cases | the pool-build negatives block is byte-equivalent helper coverage of arch-discover-providers build-pools.test.ts cases (dangling group, duplicate title, formulaic title, reserved slug, summed need, hub minimum); the positive e2e chain case stays |
| question-records.test.ts | kept, trimmed 1 case | the missing-group halt duplicates the missing-slug case on the same empty-required-field validation branch |
| contact-fallback.test.ts, maps-read.test.ts, provider-contract.test.ts | kept unchanged | regression/criterion catchers for contact-pair fallback, unrated-provider draws and the shared provider-rule contract |

### arch-discover-providers (commit ee668b7f8c; audit had already trimmed upstream)

| file | verdict | detail |
|---|---|---|
| build-pools.test.ts | kept, trimmed 6 cases | publisher missing/blank pins duplicate the whitespace-only pin on the same validation branch; about-pool and neighborhoods summed-need rows duplicate the kept geo-cluster-size row on the same sizing math; the two QA-network-need rows duplicate each other. 40 cases kept: schema surface, sizing logic, parity gates |
| build-providers.test.ts | kept, trimmed 2 cases | the Google-rating label default/override pair is copy detail |
| topic-facts.test.ts | kept, trimmed 1 case | the --preview token-print case duplicates the capitalized-EPA regression case on the same print path |
| path-scope.test.ts | kept unchanged | path-traversal refusals (P3 shape) |
| topic-ownership.test.ts / -absent / -check, provider-exclusion.test.ts, pool-parity.test.ts, topic-facts-snapshot.test.ts, dilutor-fit.test.ts, probe-source.test.ts, provider-paths*.test.ts, about-titles.test.ts | kept unchanged | ownership-binding correctness (silent deliverable corruption), exclusion composition, deep replay parity, outside-service probe contract pins |

### arch-plan-satellite-network (commits 6833427e34, 8c3a37ff5e, e5c373798c, ee668b7f8c)

| file | verdict | detail |
|---|---|---|
| network-plan.test.ts | kept, trimmed 17 of 120 cases (commit body names each) | halt-code pins on loud refusals (SLUG_POOL_MISSING, TITLE_COLLISION peer, PLAN_IDEA_UNPLACEABLE, INIT_CONTROL_ROOT_MISMATCH, INSUFFICIENT_FOOTER_CANDIDATES, RANK_TOPN_PAGE_MISSING, HOME_PAGE_MISSING, 0.5.0 config, config_hash missing, about-pool short, oversized identity pool), CLI exit smoke, bookkeeping subsets (completed-entry count, one-site clean run), CONFIG_HASH_MISMATCH second vector, snapshot-covered pool-edit and update-preview duplicates of stronger equality cases. Kept: every write-transactionality vector, byte-identical reruns, snapshot-reuse family, recorded-pair rederive, withdrawn-drop replans, crash-recovery c10 (the only >30s case, kept: it plants a killed writer at each write boundary), all distinctness invariants, placement/anchor semantics, #322 and #631 regression reproductions, working-title rules, about-title identity family, expert/Organization author schema contrast |
| init.test.ts | kept, trimmed 7 cases | closed-cycle and drifted NO_UPDATE_TARGET pins duplicate the all-terminal halt branch; config_hash and control-root pins are loud refusals; two CLI smoke cases are wiring detail; the no-request scan retests the crash-adoption path. Dead helpers spawnInitCli/SPAWN_SEED/closedCycle removed with them (e5c373798c). Kept: D1 account-assignment money semantics, crash-after-commit recovery, sibling-collision family (multi-client isolation), working-title clash gates, taken-reply recovery |
| init-early-check.test.ts | kept, trimmed 1 case | the CLI taken-reply replay duplicates the two in-process recorded-reply cases; the CLI missing-token case stays as the single end-to-end wiring proof of the P10 purchase-adjacent gate |
| link-allocator.test.ts | kept, trimmed 2 cases | MISSING_REQUIRED_INPUT halt-code pins, loud refusals of malformed internal input |
| schema-mapper.test.ts | kept, trimmed 2 cases | provider-name intake-missing pins duplicate the kept service_city MISSING_TOKEN case on the same branch. Kept: the full mapping matrix (E-E-A-T schema correctness, silent in deliverables), purity gates |
| artifact-contracts.test.ts | kept, trimmed 2 cases | the one-link-plan-schema describe is a pair of source-shape grep scans (one self-testing the other). Loader MISSING/UNREADABLE/INVALID matrix stays as the schema contract surface |
| slot-planner.test.ts | kept, trimmed 1 case | the token-reader case regex-pins script source text |
| site-draws-preview.test.ts | kept, trimmed 1 case | the no-EXHAUSTED positive-size case duplicates the size-matrix draw test and the exhaustion halt |
| one-client-link-e2e.test.ts | kept unchanged | the kept end-to-end spine (also the file verify-on-demand.txt names); 21.6s |
| dilutor-fit.test.ts, dilutor-site-cap.test.ts, about-titles-plan.test.ts, topic-ownership-plan.test.ts, appended-page-records-e2e.test.ts | kept unchanged | cap/refusal fit semantics (link equity composition), ownership admission gates, single positive chains |

### admin-satellite-discard (commit 07724e60d9)

| file | verdict | detail |
|---|---|---|
| reject-branch.test.ts | kept, trimmed 1 case | the receipt-emphasis partial-reject success duplicates the fuller partial-reject case |
| edge-cases.test.ts | kept, trimmed 1 case | the empties-affectedSites pin is a detail consequence subsumed by the peer-isolation case |
| body-binding-gate.test.ts, discard-update.test.ts, intent-approve.test.ts, late-case.test.ts, refusals.test.ts, restart.test.ts | kept unchanged | the area gates content discard and restoration (data loss) and human-gate semantics (rework protection); every surviving case pins a write-negative, a restart/crash-recovery state or a regression reproduction (#705 in late-case) |

### workflow scripts (commits b2fa61ead8, 8bcf2675c7)

| file | verdict | detail |
|---|---|---|
| run-satellite-update-replay.test.ts | kept, trimmed 1 case net | env-composition copy test deleted. The three liveHosting flag rows were deleted then restored in-pass: liveHosting is the runner's own product logic deciding whether a paid live deploy runs (money/spend, outside-service contract), not harness plumbing — they stay under the keep rule |
| run-satellite-cadence-capture.test.ts | kept, trimmed 2 cases | the exclusion-list scan is a static source-content pin; the session-roles case reads constants back out of the source |
| fixtures/satellite-update-replay/fixtures-verify.test.ts | kept unchanged | the kill-shim behavior is the crash-injection mechanism the replay's recovery evidence depends on |
| e2e/satellite-live-replay.spec.mjs, e2e/satellite-update-replay.spec.mjs | gone upstream | deleted on main before the pass; their package.json lines already read "true" upstream |

## Fixture and runner sweep

- Deleted (orphaned by acceptance.test.ts, verified zero surviving readers by grep over every tracked test): jaccard-threshold.fixture.json, providers-inactive.json, providers-undersized.json, personas/persona-02..10 and persona-about (13 files).
- Kept with readers named: decommission fixtures (peer-skill-mocks, shutdown-proof networks, teardown-fixture — read by shutdown-proof.ts and delete-worker-hosting.test.ts), anatomy providers.json/personas/persona-01/byte-freeze/local-qa/page-records (surviving anatomy tests), arch-discover observations/operator-ranking/catalog fixtures (build-providers, build-pools, about-titles tests), arch-plan one-client-link-e2e fixtures and plumbing-plan-baseline (e2e runner, site-draws-preview), update-replay proposals + wrangler-kill-shim (recorded-cadence-chain test in write-satellite-publish-cadence, outside this leaf — left in place per the shared-fixture rule).
- Custom runners: shutdown-proof.ts kept (negative readers in delete-worker-hosting.test.ts and its own verify lane line); run-fixtures.ts kept; one-client-link-e2e-runner.ts, init-preload.ts, replan-kill-child.ts, about-titles-helpers/stage, fit-helpers, ownership-helpers all kept with surviving readers.
- package.json lines: none deleted — every area line runs directory globs whose tests survive; test:e2e:satellite-update-replay already reads "true" upstream.

## Plant records (brief criterion 2)

Scratch worktree of the pre-rebase final head (tree-identical in the touched areas after the clean rebase), each defect planted in product source, then the named survivor run red; source restored after. Logs: implementation/plant<N>-red.txt.

1. money/spend — the EARLY_CHECK halt in init removed (`void early`): every init-early-check case red, including the surviving in-process missing-token and taken-reply cases (7 fail / 0 pass). Proves the P10-adjacent purchase-gate coverage survives the deleted CLI duplicates.
2. outside-service contract — liveHosting treats a partial flag set as skip instead of failing AC9: the restored surviving case `a partial set fails AC9` red (33 pass / 1 fail). The mutation is exactly what the kept rows pin.
3. rework/data loss — approve resolve-gate ignores the site-set drift check: surviving `site-set drift refuses GATE_INTENT_MISMATCH naming the sets and writes nothing` red.
4. silent schema corruption — schema-mapper substitutes empty string instead of refusing MISSING_TOKEN: surviving `MISSING_TOKEN when a service_city page carries no city` red; the two deleted provider-name rows sat on the same branch.
5. citation-pool integrity — pool-observations schema weakened from `pattern \\S` to `minLength 1` for publisher: surviving whitespace-only regression case red; the deleted missing/blank rows duplicated it.
6. data loss — discard-update proceeds with no deployed snapshot: surviving `a missing snapshot refuses UPDATE_BASELINE_MISSING` red.

## R-flagged files (brief criterion 3)

No file on the leaf list carried an R flag on the base (the design's flag scan lists only network-plan.test.ts as C). Nothing to rescue.

## Flag-C catchers (brief criterion 4)

network-plan.test.ts is the C-flagged file; its catching cases (#322 sibling-name clash criterion 1, #631 anchor double-charge reproduction, withdrawn-dilutor-drop, network-distinct-slugs, about-identity-title, accent-safe-slugs) all survive unchanged. The discarded-late-case #705 reproduction survives. No unmatched titles encountered.

## Notes for the merger

- Before merge: rebase onto the then-current main and re-grep the three survivor readers named in the order (clean at this head).
- The branch is rebased onto origin/main d035b11efd with green proofs on the committed head. If main moves again before merge, rerun the three final2 checks.
- Lane effect: test:satellite-network-plan drops ~25s (94s → 69s) and rest-c runs the same globs with fewer files.
