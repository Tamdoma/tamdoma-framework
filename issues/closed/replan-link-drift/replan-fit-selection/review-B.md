# Review B: replan-fit-selection

Date: 2026-11-08
Base: `da9092d74c68b304232f199ec2a0f317a70ab1f8`
Reviewed head: `d456dad5a62897eae52b8fda3742d264cfefdbf8`
Verdict: **fix**

## F1: Criterion 1's changed-page facts outcome has no discriminating proof

Location: `.claude/skills/arch-discover-providers/test/pool-parity.test.ts:817` (criterion 1+5), `:895` (criterion 3), and `plan.md` Notes for review.

The brief explicitly requires the plan-selection preflight to report recorded-only facts stale when prospective pages differ, and plan-selection topic-facts to bind the same final projection as the fit producer and network-plan. The design requires topic-facts to receive that choice and does not exclude either outcome.

The changed-provider case seeds recorded fit **and facts**, then observes the preflight while the fit is still stale. `parityGate` returns at the fit verdict before it calls `factsVerdict`. After the prospective fit freeze the test proceeds straight to `runPlan`, which does not check topic-facts. No assertion reaches the recorded-only facts verdict with a current prospective fit. The only explicit plan/recorded facts comparison is criterion 3, where the two page sets are equal. The fresh-network facts tests and old-title snapshot remedy do not exercise the divergent recorded-network case.

Source and consequence: the criterion's provider-change replan, after its prospective fit has been frozen while topic-facts still binds recorded pages. The green proof cannot establish that research refuses those facts, or that the facts producer actually binds the prospective projection on that recorded network. This is a missing named done outcome, not a claimed product defect or an extra coverage case. Sharing a hash implementation does not observe the caller's selection at the preflight/producer boundaries. The plan's assertion that design removes the facts observation is unsupported.

Required repair: extend the existing fixture case using `runFactsPages` and `checkPoolsPages`. With different recorded/prospective pages and a current prospective fit, observe `build-pools --check --pages plan` refusing recorded-only facts with `STALE pages`. Preview/freeze/check topic-facts under `--pages plan` using supplied fixture judgments and captures, assert its binding equals the prospective fit's binding and its topic-page projection equals the prospective topic pages, then observe the preflight accept. Show a deliberate violation of that selection makes the case red and keep a green run after the latest test/helper change. This needs the existing runner and fixture only, with no paid stage or new machinery. The two recorded `boundFactsInput` calls at lines 890 and 922 should state `'recorded'` when updating this case, matching the required API.

Route: missing case on existing proof machinery, so check.repair should hand F1 to A under the skill's missing-case exception. No brief/design change is requested.

Trace read back: `check review-b-criterion-rest: 0 implementation/check-review-b-criterion-rest-1794151990871-1077400.log`. Product trace: `build-pools.ts:852` returns on the fit verdict before `factsVerdict` at `:860`; `topic-facts.ts:298` receives the separate page-source argument.

## Verification reviewed

- `check impl-rebase-criterion: 0 implementation/check-impl-rebase-criterion-1794151877829-742418.log`: planned criterion command on the reviewed head, 5 pass, 0 fail. It proves the exercised fit/maintenance/equal-page/failed-draw outcomes, with F1 still missing.
- `check impl-final-suites: 0 implementation/check-impl-final-suites-1794151818291-547898.log`: the four planned directory commands report 107/760/229/193 passes and zero failures. These ran on `583822dee4` before the last base refresh. Comparing that head to the reviewed head shows only the five upstream write-satellite-content files listed in the report changed, including two upstream tests. This run is not represented as a fresh whole-directory run on the reviewed head. The unchanged leaf criterion test and its producer helpers have the later current-head run above.
- `check impl-final-typecheck: 0 implementation/check-impl-final-typecheck-1794151824493-698975.log`: planned hooks typecheck. Current-head `check cheap: 0 implementation/check-cheap-1794151901525-746162.log` includes hooks/skills typechecking and the fixture-network command. Its output names the reviewed head, completes the fixture spine, and records zero determinism mismatches. Logs were read with `akrogon log`; timing rows confirm successful completion.
- Planning red and deliberate-break logs were read back. The latter genuinely fails the criterion cases when plan selection returns recorded pages. The red-first report overstates one detail: the saved red run's criterion 1 fails on preflight exit 0 versus expected 4, while the other four cases fail on the missing flag. This does not invalidate the intended red evidence.
- The required checks are green. No checks were rerun in this review because there was no code change or concern needing another execution. No live or paid operation was launched. `grants` is empty. Recorded fixture/model/external stages in the cheap output are replay results, not new launches.

## Diff, documentation and scope

Reviewed all 26 changed files against the brief, design, plan and report. The shared title projection is used by plan production and the fit gate. Plan and recorded selections are separate named functions, recorded maintenance calls `recordedFitSites`, and failed plan draws cannot reach a successful producer check. No product defect was established beyond F1's verification gap.

Read the research skill, quick reference, all three finalize subroutines, planning skill, runbook rework guidance and reference-index/skills entry points. The documented research path states `--pages plan` and the maintenance path keeps the recorded default. The subroutines' preceding instruction supplies the source for their generic command blocks, so omission from those blocks alone is not a functional defect. No `AREA.md` or lesson file changes occur in this diff. No reusable Nit or operator action remains.

## Test-Change trailers in base..HEAD

The rule in akrogon's `src/test-files.ts` covers test-directory helpers and fixtures as well as test files. All changed existing paths it matches have trailers. Exact trailers:

```text
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts recorded-network cases name 'recorded', fresh checks name 'plan'; added replan-fit-selection cases earlier
Test-Change: .claude/skills/arch-discover-providers/test/fit-helpers.ts seed helpers take an explicit page source, default 'plan'
Test-Change: .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts fresh-network producer calls pass --pages plan and boundFitInput 'plan'
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts fresh-network calls pass --pages plan
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts recorded artifact reads STALE pages then rebinds via --freeze --pages plan (legacy drawn-title binding, real producer remedy)
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts --check helper passes --pages plan
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts post-setup name mutations reseed the fit on the emitted titles before the gate
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json eligibility+topic-facts hashes updated: binding now hashes emitted-title pages (product change)
Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts criterion 3b names 'plan', 3c/3d bind 'recorded'
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts --check passes --pages plan
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts execDilutorFit/execTopicFacts take an explicit page source; execPoolBuild check passes --pages plan; recorded refits name 'recorded'
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts post-plan refit calls name 'recorded'
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts added replan-fit-selection criterion cases; no existing expectation changed
```

Judgment: the initial pool-parity additions cite the brief's new outcomes. Implementation changes to pool-parity, fit-helpers, dilutor-fit, topic-facts, build-pools, recorded-fit-pages, readable-outbound-links and fixture runners follow plan D3/D5/D7's explicit source choice. The topic-facts snapshot expectation change cites the design's old-title staleness and real producer remedy and retains the recorded excerpt-quality assertions. The four network-plan reseeds follow the real pool/persona edits immediately above them, which change emitted home titles under D2/D4. The two baseline hashes are the eligibility and facts artifacts affected by that final-title binding, with per-site artifact expectations retained. These changes have valid behavioral sources and do not skip, filter or disable the planned cases. F1 concerns the missing changed-page facts case, not unjustified modification of an existing expectation.

Trailer/scope evidence read back: `check review-b-scope: 0 implementation/check-review-b-scope-1794151955343-990240.log`.

## check.repair — 2026-11-08

Head at handoff: `d456dad5a62897eae52b8fda3742d264cfefdbf8`; base remains `da9092d74c68b304232f199ec2a0f317a70ab1f8`. Read both initial reviews for this head. A records no Fixes or operator actions. B/F1 is the only Fix and is a missing proof case, not a demonstrated product bug.

Repaired by B: none. No code, test, plan or design edits and no commits were made. No proof inputs changed, so the earlier results remain available with the same F1 limitation. No test suite, live proof, paid operation or merge check was run during this handoff.

Evidence read back: `check repair-b-handoff-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/replan-link-drift/replan-fit-selection/implementation/check-repair-b-handoff-audit-1794152266396-1255736.log`. The worktree is clean at the reviewed head, the authoritative leaf is unique, and `runFactsPages`/`checkPoolsPages` already exist in the criterion fixture.

### Handed to A

- **F1 — criterion 1:** missing-case exception in check-issue/check.repair. Use existing `bun test`, `pool-parity.test.ts`, `runFactsPages`, `checkPoolsPages` and fixture captures/judgments to prove the divergent recorded/prospective case: a current prospective fit plus recorded-only facts yields `STALE pages` at plan preflight, then prospective topic-facts preview/freeze/check binds the fit's final page projection and clears that preflight. Keep the deliberate-break red evidence and a green run after the latest case/helper edit. State `'recorded'` in the two existing recorded `boundFactsInput` calls while completing the case. No new proof machinery, live authorization or locked decision change is needed.

Operator actions: none. Requested next phase: `check.fix` for A to complete F1.

## check.review re-check — 2026-11-08

Verdict: **ready**. F1 is closed. No new Fixes, Nits or operator actions.

Prior reviewed head: `d456dad5a62897eae52b8fda3742d264cfefdbf8`. Repaired head: `a07790a649d2ed15c4c45eb7bf646e80a7bce5ec`. Base remains `da9092d74c68b304232f199ec2a0f317a70ab1f8`; check.fix did not refresh the branch, so no range-diff is required. Reviewed only repair commit `a07790a649`, which changes `pool-parity.test.ts`. Worktree is clean.

### F1 resolution

The changed-provider case now checks plan preflight after the prospective fit is current and while facts still bind recorded pages, observing exit 4 with the pages staleness verdict. It then runs the real topic-facts preview/freeze/check with `--pages plan`, verifies preview and frozen pages bindings against the prospective fit, verifies the frozen topic pages and final titles against the preview, and observes preflight exit 0. The existing assertion then compares the fit preview with the actual emitted sitemaps. `boundFactsInput` derives its topic-page projection directly from that bound fit input, preserving its titles. The two maintenance calls now explicitly pass `'recorded'`.

The capture and judgments are deterministic boundary inputs permitted by the design. The actual producers and preflight are not mocked. Existing assertions remain, and no runner configuration or planned case was disabled. No documented behavior changed in this test-only repair; the topic-facts subroutine was reopened to confirm the page-source contract.

### Verification evidence

- `check checkfix-f1-break: 1 implementation/check-checkfix-f1-break-1794152411964-1343365.log`: the deliberate violation makes topic-facts ignore the plan selection. The new preview assertion fails with prospective hash `16a1a8fa…` versus recorded hash `b4f20e64…`. This is relevant red evidence for F1.
- `check checkfix-f1b: 0 implementation/check-checkfix-f1b-1794152404529-1338122.log`: 5 criterion cases pass with 279 assertions. This run preceded the commit and deliberate break. The later restored-head suite below supersedes it for final proof.
- `check checkfix-poolparity: 0 implementation/check-checkfix-poolparity-1794152451076-1374770.log`: planned arch-discover-providers directory command, 107 pass, 0 fail, 1110 assertions. It includes all five repaired criterion cases and ran after repair commit `a07790a649` and restoration of the deliberate break. No subsequent test/helper change appears in the diff or report.
- `check cheap: 0 implementation/check-cheap-1794152440161-1349919.log`: configured check from A's `akrogon verify`, completed on the repaired head, which its output names. Timing rows confirm exit 0. The fixture spine completed successfully.

All four logs were read with `akrogon log`. The earlier `checkfix-f1` red was a missing `mkdirSync` import during test development, corrected in the committed diff; it is not relied on as behavioral red evidence. No proof-command correction was made. Existing unaffected proofs retain their prior disposition. No checks were rerun in this review because current evidence is present and no additional concern requires execution. No live or paid operation was launched.

Repair scope and trailer evidence read back: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1794152479724-1399916.log`.

### Repair Test-Change trailer

```text
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts review-B F1 repair: adds the divergent-page facts legs to criterion 1+5 and names 'recorded' in two boundFactsInput calls (check-issue missing-case exception)
```

Accepted against F1 and brief criterion 1. The new observations complete the previously missing outcome; the two source arguments satisfy the changed API without altering existing expectations. The path matches akrogon's `src/test-files.ts`. Initial trailers and judgments remain recorded above. No reusable Nit remains to record.

## Merge red ending — 2026-11-08

Attempt: `e73fdb18-d08c-4e31-9592-7eb74ddf7eb5`. Command-applied top and tested head: `a07790a649d2ed15c4c45eb7bf646e80a7bce5ec`. Rebase target/built-on base: `da9092d74c68b304232f199ec2a0f317a70ab1f8`. The command applied no new code relative to the reviewed head; worktree is clean. B did not fetch, rebase, edit code, commit or push.

Rejected merge run: `1a6761cb-350c-4fe5-a204-511162fdb4a9`. The land command ran `akrogon verify --attempt e73fdb18-d08c-4e31-9592-7eb74ddf7eb5`; its receipt records the failing member command exactly as `bun run framework:verify`, exit 1, setup 0, completed at 2026-11-08T15:49:42.902Z. Kept log, read through `akrogon log`: `implementation/check-verify-1794152982014-1460980.log`.

### F2: Fresh editorial-identity fixture omitted the plan page source

The configured merge suite executes `test:entity-identity`, whose command is `bun test --isolate ./.claude/skills/arch-define-entity/test/`. Its test `editorial identity end-to-end > real generator, planner, prep and repeat check over a mixed peer network` fails before planning.

Real source: `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:160` calls `seedEligible` after init and before runPlan. `editorial-identity-e2e.fixtures.ts:253` seeds plan-bound eligibility, then calls `build-pools` with `--check` and no page source. This leaf changed the default selection to recorded pages, so that check tries to load a sitemap that planning has not yet written. The source choice must follow the fresh-plan/research contract, rather than changing the recorded default or inventing a sitemap.

Observed failure excerpt:

```text
BUILD_POOLS_FAILED: exit 1 HALT: SITEMAP_MISSING: site-1 .../site-1/03-ia/sitemap.json
at seedEligible (.../editorial-identity-e2e.fixtures.ts:254:29)
```

Consequence today: the configured merge check fails and the editorial identity end-to-end regression never reaches planning, preparation or verification. This is caused by the leaf's default-selection change, despite the caller file being unchanged. It is not a known-base failure. Prior green cheap checks did not execute this unit.

Narrow reproduction for A, preserving the configured isolate runner and the failing test:

```sh
akrogon run-check --name checkfix-editorial-source -- bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator, planner, prep and repeat check over a mixed peer network'
```

A must record the narrow red on the rejected head, adapt the fixture's fresh-plan caller to the explicit plan source without weakening assertions, then record the same narrow command green on the repaired head. Keep the original merge command/arguments, base, head and failing output in implementation/report.md alongside the repaired run evidence. This follows the merge skill's red ending; no in-place generator/lint/schema/version/re-record repair was attempted.

### F3: Discard timeout in the same merge run

Member command: `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` (`test:satellite-update-discard`). Test `discard edge cases > a reconciled deploy (pending written then removed) followed by discard leaves no deploy_pending.json` timed out after 5000 ms, then its pending command returned -1 instead of 0. Output reports 49 pass, 1 fail, 1 error. No touched file or plausible leaf cause was established for this separate unit. Its narrow entry is `.claude/skills/admin-satellite-discard/test/edge-cases.test.ts` with that test name.

### F4: Variant-parity self-test failure in the same merge run

Member command: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` (`test:variant-parity`). The actual self-test refusal is:

```text
[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

Both paths reported opacity end expected 1, got 0. Other negative-fixture FAIL messages in this unit are expected results and are not additional findings. No touched file or plausible leaf cause was established for this separate unit.

The overall merge run has the concrete leaf-caused F2, so the unchanged-head retry rule for a run with no leaf cause does not apply. No whole-suite retry, known-red judgment or base-red filing was performed. F3/F4 remain unclassified failures, not waived, not claimed flaky and not claimed present on base. A should handle any still-red narrow units under the applicable retry/proof-command rules. The red configured merge check blocks landing regardless of those classifications.

Source/diff trace read back: `check merge-b-failure-trace: 0 implementation/check-merge-b-failure-trace-1794153082032-2256936.log`. The research skill states `--pages plan` on fresh research preflight. `merge-b-red-locate` exit 1 was an inspection search with no matching receipt path, not a test failure; the verify receipt was subsequently found in `issues/verify-runs.jsonl`.

Requested disposition: `check.fix` for A, with the current attempt ID. No operator action, paid/live launch, merge gate or push was attempted. F1 remains closed.

## check.review re-check 2 — 2026-11-08

Verdict: **ready**. F2 is closed; F1 remains closed. F3/F4 are inconsistent on retry, with no base-red claim. No new Fixes, reusable Nits or operator actions.

Prior reviewed/rejected head: `a07790a649d2ed15c4c45eb7bf646e80a7bce5ec`. Reviewed repaired head: `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`. Base remains `da9092d74c68b304232f199ec2a0f317a70ab1f8`. No branch refresh occurred, so no range-diff is required. Reviewed only commit `737a3c5c4`, the one-line addition of `--pages plan` to the fresh-plan pool check in `editorial-identity-e2e.fixtures.ts`. Worktree is clean.

### Findings confirmed

- **F2:** `seedEligible` now states the same prospective source as its plan-bound evidence. It no longer attempts a recorded sitemap read before runPlan. No assertion, fixture expectation, runner configuration or test selection was weakened. The unchanged research skill was reopened and confirms `--pages plan` on this preflight. No documented behavior changed in this test-helper repair.
- **F3:** the originally timed-out discard case passes its narrow retry. The earlier merge failure and retry are retained as inconsistent evidence. No discard code or tests changed.
- **F4:** the variant-parity self-test passes its retry, including `fail-fallback-never-runs` with the expected failure confined to the forced-fallback scenario. Other negative-fixture FAIL messages are expected. No parity code or expectations changed.

### Red-merge repair evidence

Implementation report round 2 identifies the rejected run, original `bun run framework:verify` failure, base, rejected head, repair commit, narrow red and same-command green. This is a caller repair, with the reproduction genuinely red before the fix, not a proof-command substitution. The narrow F2 command specified by the merge handoff is:

```sh
bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator, planner, prep and repeat check over a mixed peer network'
```

Read-back evidence:

- `check checkfix-editorial-source: 1 implementation/check-checkfix-editorial-source-1794153178035-2315894.log`: rejected-head test fails at the missing-source caller with `SITEMAP_MISSING` before runPlan.
- `check checkfix-editorial-source-green: 0 implementation/check-checkfix-editorial-source-green-1794153184814-2319332.log`: the same test passes after the repair, 561 assertions. This run preceded the commit; the following post-commit whole entity suite is the final proof.
- `check checkfix-entity-suite: 0 implementation/check-checkfix-entity-suite-1794153257053-2366368.log`: `bun test --isolate ./.claude/skills/arch-define-entity/test/`, 51 pass, 0 fail, including the repaired end-to-end case. Timing rows place it after commit `737a3c5c4`.
- `check checkfix-adp-full: 0 implementation/check-checkfix-adp-full-1794153254792-2363140.log`: planned provider suite, 107 pass, 0 fail, all five leaf criterion cases included.
- `check checkfix-discard-retry: 0 implementation/check-checkfix-discard-retry-1794153190592-2324118.log`: the original discard test passes, 2 assertions.
- `check checkfix-variant-retry: 0 implementation/check-checkfix-variant-retry-1794153245504-2324396.log`: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` completes its fixtures successfully.
- `check cheap: 0 implementation/check-cheap-1794153277727-2368784.log`: current-head configured check. Verify receipt `17f23d1b-b7b2-44a3-bcb3-4e9e8dc28795` records setup 0 and cheap exit 0 on `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`.

The original merge log `implementation/check-verify-1794152982014-1460980.log` was reopened to compare F2/F3/F4 with these runs. F3/F4's retries resolve their review disposition without a known-red/base filing. The old whole-merge receipt remains red; this re-review does not claim that a new merge suite has passed. The next merge turn must obtain its own green merge receipt.

No evidence gap or new concern requires another test run here. No live or paid operation was launched. No code was changed by B.

### Repair trailer

```text
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts merge-red F2 repair: the fresh-plan build-pools --check states --pages plan; no existing expectation changed
```

Accepted against F2's actual failing integration and the documented caller-stated source contract. The helper matches the test-directory rule in akrogon's `src/test-files.ts`. Initial and earlier repair trailers retain the judgments above. Scope/trailer evidence read back: `check recheck2-b-repair-diff: 0 implementation/check-recheck2-b-repair-diff-1794153313846-2414347.log`.
