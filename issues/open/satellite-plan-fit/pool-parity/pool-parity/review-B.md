# Review B: pool-parity

Date: 2026-10-18
Base: `07c25cf8a24ce252ac15bd6903bba6c0a6fbfef2`
Reviewed head: `f8ab4705c7eeac774bef3bcbe251bb3a2716466d`
Verdict: **fix**

## Findings

### F1 — Print-plan builds pools before its required provider dossier (Fix)

Location: `.claude/workflow/scripts/run-satellite-live-replay.ts:1057-1067`.
Real source: the supported `bun .claude/workflow/scripts/run-satellite-live-replay.ts --print-plan --evidence-dir <temporary-directory>` command creates a fresh consumer and calls `buildResearchOutputs` at line 1194. That function invokes build-pools before build-providers. The new preview reads `00-network/providers.json` for the fixture's review/comparison site. The file does not exist yet.

Consequence today: the actual command exits 1 with `POOL_DRAWS_FAILED: site-2: ENOENT`, naming the scratch `00-network/providers.json`, and blocks sites 3 and 4. It never prints its plan. The exit-4 adaptation does not repair this ordering. The implementation already reordered the equivalent test callers, but missed this production caller.

Contract/gap: D8/U2 caller adaptation and the existing deterministic print-plan interface. Build the provider dossier before any pool check/build requiring it. Add a regression at this real boundary.

Evidence: `check review-B-print-plan: 1 implementation/check-review-B-print-plan-1792353941608-691270.log`, read back with `akrogon log`. The trace names `buildResearchOutputs:1061` and `printPlan:1194`. This is caused by the new preview, so the unrelated-red retry rule does not apply.

### F2 — Candidate staging discards existing update peer inputs (Fix)

Location: `.claude/skills/arch-discover-providers/scripts/build-pools.ts:966-983`.
Real source: build-pools' documented build command on an existing network with an open update cycle containing fewer than all sites. This is a supported lifecycle state, produced by `openUpdateCycle`/`affectedSites` and used by `run-satellite-update-replay.ts:updateRunToGate` (network-research routes through finalize/build-pools-file). `parityGate` reads the real ledger but receives a scratch artifact root containing only candidate pools, citations and providers. `previewSiteDraws:481-490` then reads every unaffected site's persona and sitemap from that scratch root. None were staged, even when all exist under the real artifact root.

Consequence today: candidate validation returns `POOL_DRAWS_UNCERTIFIED` for inputs it discarded itself. Rebuilding identical pool bytes is refused on an otherwise certifiable draw. This is different from the design's allowed uncertified result when state inputs are actually absent.

Contract/gap: D1's same-input preview in both modes and D3's update-ledger handling. Preserve access to the real update state while previewing candidate pools. Add a build-mode update regression with existing peers. No new machinery or live access is required.

Evidence: temporary probe reused the committed pool-parity fixture staging, ran a fitted first plan, published each site's snapshot, opened a cycle for site-1 only, then invoked the real check and build on unchanged observations. Check returned 0 (`OK 17 files pass`), while build returned 1 naming six missing scratch paths for sites 2–4. `check review-B-update-probe: 1 implementation/check-review-B-update-probe-1792353911025-687051.log`, read back with `akrogon log`.

A follow-up invoking full network-plan also reached an unrelated existing `PLAN_DRIFT` link allocation check. It is not evidence of successful full update planning and is not a finding in this review. F2 concerns the lost inputs to the shared draw preview, established by the traced lifecycle source and the check/build comparison. The temporary probe was removed after review.

## Verification

- Planned proofs: read `implementation/check-criteria-all-1792353793218-662544.log` through `akrogon log`: 34 pass, 0 fail, including all five pool-parity tests and all 29 build-pools tests. These runs follow the latest changes to their dependencies.
- Required checks: implementation's `akrogon verify` at reviewed head is green. Read `implementation/check-cheap-1792353824073-663166.log`; no planned runner/config changes or skipped checks were introduced. No redundant full check rerun.
- Red-before proof: read `implementation/check-pool-parity-tests-1792352593496-203768.log`: four failures and EMPTY passing before implementation. The new tests were unchanged afterward.
- Read the final readable-outbound-links run `implementation/check-u2b-rol-e2e-1792353776314-657136.log`: 10 pass, 0 fail, after the fixture changes.
- Dependency setup for review proofs: `check review-B-probe-setup: 0 implementation/check-review-B-probe-setup-1792353896488-686335.log`, using the configured frozen install under its lock.
- Reviewed the whole initial diff, the brief/design/plan/report, reference index, skills/workflow area pointers, build-pools subroutine and network-plan skill, shared preview, fit loader and allocator. No AREA.md or lessons changes occur in this diff. No debate artifacts exist for B. No peer review was read.
- Documentation now describes the new draw/fit verdicts and exit-4 routing. F1/F2 concern executable behavior. The build subsection's old halt-code enumeration is incomplete, but it still instructs surfacing every halt verbatim and does not create a separate blocking defect.
- No operator actions, code edits or commits. Worktree remains clean at the reviewed head.

## Test-Change trailers

The following trailers occur in base..HEAD. The path rule from the installed akrogon `src/test-files.ts` covers all changed existing test/fixture files. Async-only edits preserve assertions. Eligibility seeding follows the new fit gate and existing producer order. Question-group changes repair the actual qa_topics child-key mismatch. The readable-outbound-links fixture expansion follows the actual provider-review/group/count requirements exposed by the new preview, while retaining its content, URL and evidence checks. The changed ranking and citation expectations follow those added fixture entries. No regression assertion was removed without a source.

- `Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts providers built before pools, minProviders 8, eligibility seeded before --check, 8-name ranking order`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/provider-observations.json five added sub-client providers with resolved GBP`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/pool-observations.json two article records and two citations added`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json provider_context regenerated from the built dossier`
- `Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts async main + --check full pass seeds eligibility`
- `Test-Change: .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts await build-pools main`
- `Test-Change: .claude/skills/arch-discover-providers/test/fixtures/observations-pools.json qa_questions group aligns with qa_topics`
- `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts await build-pools main`
- `Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts await build-pools main`
- `Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts await build-pools main and expectHalt`
- `Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts await main and seed eligibility before --check`
- `Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts await build-pools main`
- `Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts await build-pools main`
- `Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts await main, exit 4 is pools-good before the fit step`
- `Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts await main and seed eligibility before --check`
- `Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts await build-pools main`


## check.repair — 2026-10-18

Starting head: `f8ab4705c7eeac774bef3bcbe251bb3a2716466d`.
Repaired head: `294e69a14872a908ee20cccbf08e8863f1e03f51`.

### Repairs

- **B F1:** reproduction commit `2592cec2e`, fix commit `674076c92`. The real print-plan CLI now builds its provider dossier before checking or building pools. The regression invokes that CLI against its recorded fixture, checks its exit, and cleans the whole child scratch root. No mocked producer or output-wording assertion.
- **B F2 / A F1:** reproduction commit `d3334e638`, fix commit `294e69a14`. Candidate staging now copies each existing config site's persona and sitemap into the scratch artifact root. This covers both unaffected peers and existing sitemap collision inputs for affected sites. Candidate pools still replace only the pools the build would write. Missing source context remains missing and is reported by the preview. The regression runs a real fitted first plan, snapshots the sites, opens a one-site cycle, and requires both check and rebuild to succeed while peer bytes remain unchanged.
- **A F1's additional name_topics.json claim / A N4:** no such path is consumed by the current preview or planner. The actual name-topics pool is already materialized among candidate pool files. `site-draws.ts:461-463` checks the skill-owned editorial identity pool unconditionally, independently of scratch files. No extra legacy file was copied. Context search: `check repair-B-context-search: 0 implementation/check-repair-B-context-search-1792354107312-823512.log`, read back with `akrogon log`.

These are initial repairs, not repeats of an earlier repair round. The search of all artifact-root reads in site-draws found candidate pools/citations, the provider dossier, every config-site sitemap, and peer personas. Snapshot reads resolve through the network control root, which remains unchanged. Both actual missing-context inputs are now staged.

### Red / green evidence

All cited logs were read back through `akrogon log`.

| Finding | Reproduction command | Before | After |
|---|---|---|---|
| B F1 | `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts -t 'print-plan builds the recorded'` | `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792354110293-821258.log` (missing providers) | `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792354122699-833691.log` |
| B F2 / A F1 | `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'update rebuild'` | `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1792354132010-845176.log` (missing scratch peers) | `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792354140915-850520.log` |

Planned proofs on the repaired head: `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — 35 pass, 0 fail. `check repair-B-planned-proofs: 0 implementation/check-repair-B-planned-proofs-1792354142090-850993.log`. All original planned criterion tests, written before this repair by A, pass unchanged. This reruns every criterion whose build-pools dependency changed. No eligibility producer, fixture, runner configuration, or original expectation changed.

No Fixes handed to A. No operator actions or new live access. No additional reusable Nits held by B. A's deferred concerns did not require widening this repair. Both behavior fixes have separate test and fix commits, and each modified old test file has its source in a Test-Change trailer.


Final verification at `294e69a14872a908ee20cccbf08e8863f1e03f51`:

- `akrogon verify`: green. `verify cheap: 0 implementation/check-cheap-1792354176004-854045.log`, read back with `akrogon log`. No merge_checks run.
- Final replay regression suite after both repairs: 7 pass, 0 fail. `check repair-B-final-replay: 0 implementation/check-repair-B-final-replay-1792354202246-875822.log`, read back with `akrogon log`. Combined with the 35 planned pool tests, 42 relevant tests passed.
- Final diff check passed. Four changed files, two separate behavior fixes and their reproductions, clean worktree. No iteration helpers left behind. All pass artifacts saved under the authoritative leaf.

Disposition: all Fixes repaired, no handoff or operator action remains. Requested phase: merge.


## merge — 2026-10-19

Attempt: `5ac8ccb4-eb05-41af-96ac-1d3f5a71155a`, solo.
Prior reviewed/repaired head: `294e69a14872a908ee20cccbf08e8863f1e03f51`.
Old base: `07c25cf8a24ce252ac15bd6903bba6c0a6fbfef2`.
Fetched/rebased target: `66e7b4c04a31f5295195fbd7b3d04d17d99f140b` (`origin/main`).
Resolved head: `fc125f70b701c25ef66bdc09f5c7780580f7eab3`.

Three rebase conflicts resolved, preserving both true sides. Main moved fixture eligibility seeding after init because init freezes hosting labels and updates the config hash. The two fixture helpers keep that post-init seeding and run the awaited pool check immediately afterward. Their pool builds remain awaited. The planner dilutor-fit criterion-2 setup keeps main's post-init preview and the leaf's awaited buildInputs. No existing assertion or expected output changed.

Range comparison run before merge verification: `git range-diff 07c25cf8a24ce252ac15bd6903bba6c0a6fbfef2..294e69a14872a908ee20cccbf08e8863f1e03f51 66e7b4c04a31f5295195fbd7b3d04d17d99f140b..fc125f70b701c25ef66bdc09f5c7780580f7eab3`. Only the caller-adaptation commit changes as described. `check merge-B-range-diff: 0 implementation/check-merge-B-range-diff-1792368217939-2532232.log`.

Retired-lesson re-removal helper returned `none`: `check merge-B-retired-lessons: 0 implementation/check-merge-B-retired-lessons-1792368218055-2532322.log`. No removal commit needed. No external proof fixtures or live mutations are involved.

### Merge verification red — handoff to A

`akrogon verify --attempt 5ac8ccb4-eb05-41af-96ac-1d3f5a71155a` exited 1 on target/base `66e7b4c04a31f5295195fbd7b3d04d17d99f140b`, tested head `fc125f70b701c25ef66bdc09f5c7780580f7eab3`. Fast checks passed; core failed. Kept merge-check log: `implementation/check-verify-1792368977873-2532658.log`, read through `akrogon log` for the failing unit and surrounding output.

Configured failing merge command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing unit: `test:satellite-fixture-network`, invoked as `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. Its `fixture-network/phases/negative-suite.ts:41-44` case `schema-violation-in-real-step-output` removes the provider schema version immediately after provider discovery and expects the first refusal at `network-plan`. The new pre-write shared draw preview correctly refuses this invalid provider input earlier at `network-pool-build`, with `PROVIDERS_SCHEMA_INVALID`. The old phase expectation is contradicted by this leaf's requested earlier validation, so this is causally related to the leaf, not an unrelated red eligible for retry/known-red handling.

Observed failure: `PHASE_FAIL negative-suite.ts: NEGATIVE_STEP: schema-violation-in-real-step-output: failing step network-pool-build != network-plan`.

Current-head reproduction with exact arguments: `akrogon run-check --name merge-B-fixture-repro -- bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` → `check merge-B-fixture-repro: 1 implementation/check-merge-B-fixture-repro-1792369005646-2857976.log`, read back with `akrogon log`. The normal fixture plan, audits and deterministic replay passed before this negative-suite expectation stopped the command.

Handed to A: correct the outdated failure-step expectation while keeping the provider-schema refusal assertion, citing the earlier-validation brief outcome as the Test-Change source. Merge skill forbids B correcting an existing test expectation at merge. No product behavior was weakened or test changed by B. No push or completion broadcast occurred.

A's check.fix report must record the rejected base/head above, rerun this exact reproducing command green on its updated base/head, and rerun the merge command as required by the red-merge repair workflow.

Actual phase result: `moved check.fix` under attempt `5ac8ccb4-eb05-41af-96ac-1d3f5a71155a`.

## check.review re-check — 2026-10-19

Verdict: **ready**.
Prior reviewed head: `fc125f70b701c25ef66bdc09f5c7780580f7eab3` (rebased head recorded by B at merge).
Prior and handed-off base: `66e7b4c04a31f5295195fbd7b3d04d17d99f140b`.
Reviewed repaired head: `5c1b9685c8ad3f3f36368cb9e6471c567120ba59`.

Computed `git range-diff 66e7b4c04a31f5295195fbd7b3d04d17d99f140b..fc125f70b701c25ef66bdc09f5c7780580f7eab3 66e7b4c04a31f5295195fbd7b3d04d17d99f140b..5c1b9685c8ad3f3f36368cb9e6471c567120ba59` myself. All ten existing commits are unchanged. Only repair commit `5c1b9685c` is added. Inspected its entire one-line diff and surrounding injected-fault contract. Evidence: `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1792369131627-2926052.log`, read back with `akrogon log`.

The repair changes the first expected refusal from network-plan to network-pool-build. This matches the real failing fixture and the brief's pre-freeze validation outcome. It preserves the injected invalid provider schema and the PROVIDERS_SCHEMA_INVALID assertion. No product behavior, other negative case, runner, fixture input or acceptance proof is changed. No documented behavior changes in this repair; the pool-build subroutine still describes the pre-write refusal. No AREA.md or lesson files changed.

New Test-Change trailer, accepted against the observed rejected run and the earlier-validation brief outcome:

- `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/negative-suite.ts pool-parity's parity gate validates providers.json before network-plan, so the first refusing step is network-pool-build; refusal reason unchanged`

Red-merge evidence is present in implementation/report.md: the recorded failed command, exact reproducing command and arguments, rejected base/head, unchanged refreshed base and repaired head, and the green rerun. Read `implementation/check-checkfix-fixture-repro-1792369080107-2872251.log` through `akrogon log`: the same `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` invocation now passes NEGATIVE_SUITE, including schema-violation-in-real-step-output=network-pool-build and the neighboring nonexistent-pool-path case still at network-plan. Determinism compared 328 files with zero mismatches.

Required checks at the repaired head are green per A's `akrogon verify` result and kept `implementation/check-cheap-1792369112520-2881307.log`, read through `akrogon log`. No dependency/test changes followed those runs, so no duplicate rerun was needed. Full merge verification remains the next merge pass's responsibility.

All earlier product Fixes remain repaired. The rejected merge's outdated fixture expectation is now repaired. No new Fixes, Nits, operator actions or reusable Nits held. Worktree clean. No code edits or commits by B during this re-check.

## merge attempt 2 — 2026-10-19

Attempt: `8fc5a881-c742-4ea3-88ac-a1f1799ab6f0`.
Applied memberless top: `e06b2e8a7bdd33b2e119d620f0d06e408fc93853`.
Built on: `3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb`.
Previous holder head: `5c1b9685c8ad3f3f36368cb9e6471c567120ba59`.

Confirmed HEAD equals the supplied top and the worktree is clean. No fetch, rebase or edits by B on this applied-top turn. Started `akrogon verify --attempt 8fc5a881-c742-4ea3-88ac-a1f1799ab6f0`. Gathered the completion owner's issue/epic metadata and current epic leaf briefs. No external proof grants, live mutations or fixtures needed.

### Merge attempt 2 red — handoff to A

Command: `akrogon verify --attempt 8fc5a881-c742-4ea3-88ac-a1f1799ab6f0`.
Rejected base: `3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb`.
Rejected/tested head: `e06b2e8a7bdd33b2e119d620f0d06e408fc93853`.
Result: red, exit 1. Fast stage passed; core failed.

Configured failing command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing unit: `test:satellite-content`, exactly `bun test --isolate ./.claude/skills/write-satellite-content/test/`. The real test `readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green` fails at its pool-build success assertion, line 307:

`HALT: POOL_DRAWS_FAILED: site-2: PAGE_RECORD_GROUP_CAPACITY need 10 have 8`.

Merge-check evidence: `verify verify: 1 implementation/check-verify-1792376391555-1317470.log`, read with `akrogon log` around the actual failed test and summary (288 pass, 1 fail for this unit).

Focused reproduction on the same head: `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` → `check merge2-B-content-repro: 1 implementation/check-merge2-B-content-repro-1792376444521-1650821.log`, read back with `akrogon log`. Nine other cases pass; the same first case fails with need 10/have 8. Configured frozen install under lock ran before this reproduction.

Cause: this leaf's earlier shared draw validation now exposes the fixture's underfilled article groups under the current integrated draw. The fixture currently has article counts AC Coil Care=4, Ductwork Care=4, Thermostat Care=3, Refrigerant Care=3. The earlier implementation added only two article records for its previous draw (report U2b). This is a causally related fixture adaptation gap, so the unrelated-red retry/known-red rule does not apply. Do not weaken the pre-write capacity gate or accept a failed valid-flow test.

Handed to A: repair the readable-outbound-links input fixture for the real integrated draw, preserving the content/link assertions and documenting the source for any fixture change. This requires supplying fixture content, rather than a mechanical generator/lint/schema/version fix or a re-recording available in this merge pass. No code, fixture or expectation edited by B. Worktree remains clean. No push or broadcast occurred.

A's check.fix report must retain this rejected base/head and command, record its rerun base/head, and show this exact focused reproducing command green after repair. The full merge check remains required for the next merge attempt.

## check.review re-check 2 — 2026-10-19

Verdict: **ready**.
Prior reviewed/rejected merge head: `e06b2e8a7bdd33b2e119d620f0d06e408fc93853`.
Base for both rejected and repaired ranges: `3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb`.
Reviewed repaired head: `040376af156c2fbf21cbc64761ebcbdc1d7f1d19`.

Computed `git range-diff 3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb..e06b2e8a7bdd33b2e119d620f0d06e408fc93853 3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb..040376af156c2fbf21cbc64761ebcbdc1d7f1d19`. All eleven existing commits are unchanged; only fixture repair `040376af1` is added. `check recheck2-B-range-only: 0 implementation/check-recheck2-B-range-only-1792376613099-1780260.log`, read back with `akrogon log`. The worktree is clean and merge-base with origin/main confirms the same base.

Reviewed the entire repair diff: four article observations added to the readable-outbound-links pool fixture, two each in Thermostat Care and Refrigerant Care. Existing records, content/link assertions, production code, allocation rules, configuration and runners are unchanged. Inspected the real jointSelection loop: it tries section combinations and requires enough exact-group children. The newly available pair contains ten articles and satisfies the integrated fixture draw that previously refused need 10/have 8. The earlier capacity check remains intact. No documented behavior, AREA.md or lessons files changed.

New Test-Change trailer, accepted against the rejected integration run and the plan's fixture-adaptation scope:

- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/pool-observations.json site-2's joint draw under the current applied top needs 10 articles across two picked groups; raised Thermostat Care and Refrigerant Care to five records each so the best pair covers 10`

Confirmed implementation/report.md records rejected attempt/base/head, failing unit, exact focused reproducing command and arguments, repaired head and green results. The repaired range retains the rejected base. All evidence below follows the final fixture change and was read through `akrogon log`:

- Same focused reproduction `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`: 10 pass, 0 fail, `check checkfix2-rol-green2: 0 implementation/check-checkfix2-rol-green2-1792376531470-1674698.log`.
- Same rejected unit `bun test --isolate ./.claude/skills/write-satellite-content/test/`: 289 pass, 0 fail, `check checkfix2-satellite-content: 0 implementation/check-checkfix2-satellite-content-1792376543565-1681849.log`.
- Required `akrogon verify` green at repaired head, `implementation/check-cheap-1792376579246-1693189.log`.

No verification rerun needed for this evidence-only review. Full merge verification remains for the next merge attempt. Earlier product Fixes remain repaired, and the latest fixture adaptation gap is repaired. No new Fixes, Nits, reusable Nits or operator actions held. No edits or commits by B.

## merge attempt 3 — 2026-10-19

Attempt: `a155506f-e5bb-4f01-bbfd-d52804e896ff`.
Applied memberless top: `473f1eb2457dc72f82d37308b6a3bbfd1487fda3`.
Built on: `6d65772a8d2c82aacf2b5515ee2b3dba132f543a`.
Previous holder head: `040376af156c2fbf21cbc64761ebcbdc1d7f1d19`.

Confirmed clean worktree and HEAD equals supplied top. No fetch, rebase or edits by B. Started `akrogon verify --attempt a155506f-e5bb-4f01-bbfd-d52804e896ff`. Completion owner metadata and current epic leaf briefs gathered. No external proof grants or live fixtures involved.

### Merge attempt 3: mechanical integration repair

First full merge verification exited 1 at applied head `473f1eb2457dc72f82d37308b6a3bbfd1487fda3`, base `6d65772a8d2c82aacf2b5515ee2b3dba132f543a`. Kept log: `verify verify: 1 implementation/check-verify-1792378006486-1991995.log`, read via `akrogon log` around the actual failing test. Fast stage passed. Core's only failed test is `fixture-network-bookstore > seeds a valid research pass` under unit `test:satellite-network`, exactly `bun test ./.claude/workspaces/seo/satellite-network/test/`. It receives pool build exit 1 instead of 0.

Configured merge command remains:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The bookstore test arrived on main after the caller-adaptation implementation. It computes providers through buildProviders, then invokes the candidate pool build in a fresh directory without writing the generated providers.json. The shared preview requires that dossier. This is a causal caller integration failure, not an unrelated red eligible for retry/known-red handling.

Mechanical repair commit `010aa85b9`: stage the already generated providers.json in the test output directory before poolsMain. No fixture content, expected value, assertion, production rule or locked decision changes. This is generated-artifact staging under the memberless mechanical repair allowance, not correction of a test expectation. A Test-Change trailer names the actual integrated test source and unchanged expectations.

Same focused command before/after: `bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`.

- Before: `check merge3-B-bookstore-red: 1 implementation/check-merge3-B-bookstore-red-1792378038518-2312774.log`, one failure at the pool-build exit assertion.
- After: `check merge3-B-bookstore-green: 0 implementation/check-merge3-B-bookstore-green-1792378041976-2312985.log`, both tests pass with all five assertions unchanged.

Both logs read with `akrogon log`; configured frozen install under lock ran first. Started the required full `akrogon verify --attempt a155506f-e5bb-4f01-bbfd-d52804e896ff` rerun on the committed repair head. No push or broadcast yet.

Full merge verification rerun is green on `010aa85b9d30b588f33137dc7c78df9f954825c0`: `akrogon verify --attempt a155506f-e5bb-4f01-bbfd-d52804e896ff` exit 0. `verify verify: 0 implementation/check-verify-1792378782429-2313376.log`, read through `akrogon log` for stage completion and the previously failing bookstore test. Both fast and core stages pass. This is the full configured merge check after the mechanical staging repair. No advisory failures. Ready for merged --check and the command-owned push.

### Merge committed; completion follow-up failed

`akrogon phase pool-parity merged --slot B --check --attempt a155506f-e5bb-4f01-bbfd-d52804e896ff` returned `ok`.

`akrogon phase pool-parity merged --slot B --attempt a155506f-e5bb-4f01-bbfd-d52804e896ff` printed `moved merged` and then exited 1 with MoveCommittedError: the move to merged is committed but completion follow-up failed. Local origin/main now points to tested commit `010aa85b9d30b588f33137dc7c78df9f954825c0`, and the leaf state is `phase: merged`. The command-owned push and state transition completed before the completion-owner exception.

Observed follow-up errors:

- `checkout pending: error: Entry 'learnings/LESSONS.md' not uptodate. Cannot merge.; 263 behind origin/main; commit or finish the overlapping edit`.
- `Completion destination exists: /home/ivan/Work/infra/tamdoma/framework/issues/closed/satellite-plan-fit`.

The command owns GitHub closure and completion-folder moves. B did not overwrite the existing closed epic destination, alter the unrelated registered-checkout lessons edit, retry the committed transition, or mark the merged leaf failed. Owner/operator follow-up is needed to reconcile the existing closed epic destination and finish the registered checkout's overlapping lessons edit, then resume completion bookkeeping through akrogon.

Read-back: `check merge3-B-post-push: 0 implementation/check-merge3-B-post-push-1792378847844-2640133.log` records HEAD and merged phase, but its unauthenticated git ls-remote subcommand failed and is not independent remote proof. `check merge3-B-remote-evidence: 1 implementation/check-merge3-B-remote-evidence-1792378853402-2640379.log` records local origin/main at the tested SHA; a separate gh API read returned 404 for that credential and adds no remote proof. Push completion is grounded in the command's committed merged transition plus its updated origin/main ref.

No `issue complete` or `epic complete` line was printed, so no completion broadcast was sent. Final state: code merged and verification green, completion-owner bookkeeping incomplete.
