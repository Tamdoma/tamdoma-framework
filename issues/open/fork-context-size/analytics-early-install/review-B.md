# Review B: analytics-early-install

Date: 2026-10-05
Phase: check.review (initial, blind)
Base: `e3b3d39b425db79e46ac39ae9f2be6ec26b20e12`
Reviewed head: `ee310ca0c652a978bff665a43c8b504922af1ca4`
Verdict: **fix**

Read brief, plan, design, implementation/report and the check-issue/ponytail instructions before reviewing the whole diff. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed or committed in the reviewed worktree.

## Fixes

### F1: Website handoff blocks the intended no-OAuth declined branch

Locations: `.claude/workspaces/website/blueprints/local-business-website.md:1449-1452`, `national-brand-website.md:1438-1442`, `ecommerce-website.md:1380-1384`.

Realistic source: the operator supplies `gtm.container_public_id`, `ga4.measurement_id`, and `analytics_apply.decision: declined`, with GOOGLE_OAUTH_* absent. This is the explicit 39a/40a and final-shape design scenario. The changed integrations validation line now requires that election, but its adjacent validation still requires all OAuth credentials, and its failure action explicitly blocks execute when credentials are absent.

Consequence today: an orchestrator following the blueprint stops the handoff to analytics-apply-execute instead of reaching the new declined-import step. Following the failure instruction to add OAuth also changes the election to apply-elected: `api/check-credentials.md:215-220` elects apply automatically when api_mode is enabled. This defeats the manual import path described by the changed handoff.

Contract hit: brief criterion 3 (execute delivers the declined import), design final-shape declined scenario and its documented no-OAuth limit. The live skill confirms the intended behavior in `arch-create-analytics-config/SKILL.md` Phase 3: an explicit declined run must not halt. `api/check-credentials.md` Step 4 honors the recorded declined election when api_mode is disabled.

Repair: make these three handoff validation/failure instructions branch-aware. A recorded declined branch must proceed without OAuth. Keep the existing credential requirement for elected API apply. This is a documentation contract correction, not a change to credential election.

Verification: read the three actual handoff sections and traced their credential conditions to check-credentials Step 4. No credentials were opened or printed, and no external operation was attempted.

### F2: Claimed proof does not cover the new installation, guards, or CTA rule

Locations: `.claude/hooks/tests/analytics-config-contracts.test.ts`, `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`; plan's criteria 1/2/6 verification rows; implementation/report.md Done-criteria.

Named scenarios: criterion 1 requires the configured provider ID from nested integrations keys, a missing-key halt naming file/key, and bound offers ending not applicable. Criterion 2 requires provider guards and installation verification after consent/provider execution. Criterion 6 requires CTA markup read from analytics_config_path. Design's standing verification also names a fixture-site template check for valid ID, missing ID, and bound offer.

Existing tests miss these outcomes: injector tests assert route order, handoff-schema tests assert required/optional inputs, and the added analytics-config-contracts assertions check blueprint input presence plus declined-import references/exclusions. They do not check the changed provider guards, integration-key selection/halt, or component-build CTA rule. The serializer own-test exercises the import side only. The report's assertion that contracts pin criteria 1/2/6 is unsupported, and it records no fixture-site installation proof.

Concrete deliberate-break probe: allocated a detached temporary worktree at the reviewed head, linked the existing node_modules, and changed only that temporary copy. Removed the opening offer guards from all four analytics entries (also removing the provider guards in those paragraphs), changed apply-config's GTM read from `integrations.gtm.container_public_id` to `integrations.gtm.parent_account_id`, and removed component-build's Analytics Event Markup rule. Then ran the exact cited contract/injector/handoff suites:

```text
bun test --isolate ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts
324 pass, 0 fail, 1524 expect() calls, exit 0
```

Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/tmp.5bCXBBIuPs`. Temporary worktree was removed before this verdict. Reviewed head and working tree stayed unchanged.

Consequence today: these explicit acceptance outcomes have no test/proof that catches their failure, while the implementation report declares them verified. This is a missing-test Fix under the named-done-criterion rule, not a general coverage request or an assertion-style preference.

Repair: supply the smallest meaningful proof for the missing outcomes, including the design's fixture-site installation check, and demonstrate deliberate breaks turning the relevant checks red. Check function rather than requiring exact prose. Correct the report to identify what each proof actually establishes. Keep the accepted fixture-subset mirror for declined-import within its stated limitation.

## Verification evidence

- `bun run hooks:selftest`: exit 0, 2088 pass, 0 fail, 17316 assertions across 141 files. This rerun filled the report's missing evidence for configured checks.selftest. Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/analytics-review-B-selftest-3487897.log`.
- `bun run hooks:parity`: exit 0, 17 pass, 0 fail. Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/analytics-review-B-parity-3508889.log`.
- `bun run contracts:verify`: exit 0, `contracts: ok`, with the report's known backlink-portfolio warnings. Together with parity this verifies the components of configured test/test_changed checks.
- `bun test ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts`: exit 0, 3 pass, 17 assertions. Real serializer/verifier checks cover export envelope, branch IDs, no pending placeholders, missing measurement ID refusal and enabled Clarity.
- `bun run test:analytics-apply-gate`: exit 0. Declined GTM with a valid import passes, missing import fails; ga4-direct and offer-import continue passing.
- Report evidence reused for GTM import regression, library coverage generation and skills typecheck. No unresolved concern justified repeating those checks. Merge checks were not run.
- Blueprint diff preserves phase order and exclusions. Changed docs were checked against their live consumers, including analytics-tracking.md, skill route/catalog entries, provider docs, declined-import, generate-desired-state, shared goal-to-gtm, contracts and ownership-record. F1 records the live documentation contradiction. No AREA.md changed, so no AREA path listing was required.
- No operator actions, live fixtures or external API calls.

## Test-Change trailers

Path rule checked in `/home/ivan/Work/infra/akrogon/src/test-files.ts` (test/fixture directory segments and test/spec/e2e basenames).

`ee310ca0c`:

```text
Test-Change: .claude/hooks/tests/inject-context.test.ts route expectations updated for the landed page-assembly-prep list plus a new execute-route test
Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts contract assertions extended for the new inputs, execute-route bounds, and declined-import step
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts manifest rows corrected to landed frontmatter
Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by hooks:verify-libraries
```

Judgment: route expectation changes are sourced by brief criterion 1/D1. Manifest changes match D2/D3 and landed frontmatter. Added contract assertions are sourced by D5/D7/D9; F2 concerns absent proof, not removal of a valid regression. Coverage output is sourced by D6 and the scanner. No unjustified existing assertion/fixture deletion found.

`3853ebc9b`:

```text
Test-Change: .claude/skills/arch-create-analytics-config/test/declined-import.test.ts new test file covering the declined-import step
```

Judgment: new test, so no existing-expectation source is required. Matches criterion 5/D10 within the plan's accepted prose-mapper mirror limitation. Other fixture files added in this commit are new files and require no existing-test-change trailers.

`4b49cc2c2`: no Test-Change trailers and no existing test files changed.

## Disposition

`akrogon phase analytics-early-install check.repair --slot B --verdict fix` returned `recorded`. B's verdict is recorded, awaiting the other initial verdict. No phase movement is claimed.

## check.repair — 2026-10-05

Starting head: `ee310ca0c652a978bff665a43c8b504922af1ca4`. Read both initial reviews. A has no Fixes. A's Nits remain deferred.

### F1 repaired

Updated the three website blueprints' phase prerequisites and handoff gates. OAuth is conditional on API apply. Explicitly declined runs may enter preflight without OAuth and execute from the recorded branch artifact. National-brand's execute inputs and preflight output now carry that artifact rather than unconditionally requiring credential/workspace results. Repeated mandatory-OAuth summary claims were made conditional as part of the same correction. No credential-election code or phase order changed.

Before evidence, all three blueprints:

```text
OAuth credentials exist: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN env vars are set
Failure action: block (credentials not configured = cannot apply/cannot execute)
```

After evidence:

```text
National/ecommerce preflight entry: analytics_apply.decision: declined permits preflight without OAuth. API apply requires GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_OAUTH_REFRESH_TOKEN
Local execute handoff: preflight records decision: declined in analytics-apply-branch.json, or records decision: apply-elected with the OAuth variables configured. A declined run does not require OAuth credentials
```

Agent check against `api/check-credentials.md` Step 4: missing OAuth plus recorded declined now passes the written handoffs. API-elected runs retain their credential requirement. Entry to preflight does not require its not-yet-written branch artifact. The local post-preflight handoff and national execute handoff require the artifact after preflight writes it.

`bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts`: exit 0, 1 pass, 234 assertions. Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/F1-contracts.log`. This is a docs repair, so quoted before/after and agent contract review are its primary evidence, not a prose-wording test.

Commit: `f0b762edbf5ac11d469657e148719bd3ea009048` (`fix(website-blueprints): allow declined analytics without OAuth`). Only the three blueprint docs changed. No test files changed, so no Test-Change trailer applies. `git diff --check` passed before the commit.

Criterion 7 phase-order check: compared the YAML-frontmatter phase-name sequences with base using git-show plus the current saved files. All 48 local-business phases, 46 national-brand phases and 46 ecommerce phases retain their base order. No preview-traffic handling was added.

Post-repair skill proof: `test:gtm-import-gate` and `test:analytics-apply-gate` exited 0; `declined-import.test.ts` had 3 pass, 0 fail, 17 assertions; `hooks:verify-libraries` passed 96 skills without changing tracked coverage; `skills:typecheck` exited 0. Logs are `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/check-repair-{gtm-import,analytics-apply,declined-import,libraries,typecheck}.log`.

### Handed to A

- **F2** — Missing planned verification unit: criteria 1/2/6 need the fixture-site installation/guard/CTA proof named in design and plan, plus correction of implementation/report.md. The current suites remain green after those instructions are deliberately broken. Supplying more literal prose assertions would not satisfy the user's function-over-form rule. This requires executing the prose implementation steps, retaining meaningful generated-site evidence and demonstrating that the relevant outcome checks fail under deliberate breaks. `check-issue` assigns missing planned units to A. No plan/design edit or operator permission is needed.

### Final verification and handoff

- Configured `checks.selftest` (`bun run hooks:selftest`): exit 0, 2088 pass, 0 fail, 17316 assertions across 141 files, 96.62 seconds. Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/check-repair-selftest.log`.
- Configured parity, contracts, test and test_changed commands: exit 0 for each. Parity reports 17 pass. Contracts reports `contracts: ok` with the previously recorded backlink-portfolio warnings. Logs: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/check-repair-{parity,contracts,test,test_changed}.log`. test_changed ran with the leaf-exported AKROGON_BASE.
- Re-ran the plan's injector/contracts/handoff suites together: 324 pass, 0 fail, 1524 assertions. Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/check-repair-criteria-contracts.log`.
- Criteria 1/2: route/input checks pass and agent inspection confirms the written installation/guard instructions. The missing behavioral proof remains F2; not claimed fully verified.
- Criterion 3: execute-route injector and contract checks pass. F1's corrected handoff now permits the documented declined scenario. Declined-import's branch/config reads, mapping/serializer steps and exclusions are unchanged from the reviewed head.
- Criteria 4/5: real gate fixtures and regeneration/serializer own-test pass as recorded above.
- Criterion 6: input wiring passes and the written CTA rule is present. The missing markup proof remains F2; not claimed fully verified.
- Criterion 7: contract suites and the independent phase-sequence comparison pass. Operator-ID/election text remains present. No phase movement or preview-traffic changes.
- Saved tracked worktree is clean after F1 commit. No operator actions or external calls. Temporary own-test output was removed. No merge checks run.

F1 is repaired. F2 is handed to A. `akrogon phase analytics-early-install check.fix --slot B` returned `moved check.fix`.

## Re-check — 2026-10-05

Prior reviewed head: `ee310ca0c652a978bff665a43c8b504922af1ca4`.
B's already-verified repair head: `f0b762edbf5ac11d469657e148719bd3ea009048`.
A's repair diff reviewed: `f0b762edb..8a46ba1b8e100f2d29d8d3baefad7f6fb0088e3f` (`832876fba`, `8a46ba1b8`).
Verdict: **fix**. F1 stays closed. F2 is partly addressed and remains open. No new blocking finding.

### F2 confirmation: the missing-key halt and offer guard still lack outcome proof

The new real-build fixture is useful evidence that tracked CTA markup survives Astro compilation and that the existing ID verifier rejects an installed placeholder. The injector now checks the presence of selected references. Those parts of F2 are addressed.

The remaining criterion 1 outcomes are different:

- Missing `gtm.container_public_id` or `ga4.measurement_id` in the operator's integrations file must halt installation and name that file and the selected key. The new `run.js:286-326` negative replaces an already-installed sink value with `G-XXXXXXXXXX`, explicitly requires the Astro build to succeed, and checks the downstream `ANALYTICS_ID_PLACEHOLDER` diagnostic. It never supplies a missing integrations key or exercises `MISSING_ANALYTICS_ID`. It does not prove the required halt.
- A bound `offer_slug` must cause the analytics entries to end without installing shared analytics. The new `run.js:332-373` negative deletes the component, sink and layout wiring itself, then verifies the already-clean output. It never supplies `offer_slug` or runs a guarded entry. It cannot catch the guard being reversed.

These are the original F2 scenarios, not extra edge cases or a new acceptance bar. Their source is brief criterion 1 and the standing fixture-site proof named in design. The repair report's `Unverified criteria: None` remains materially unsupported for them.

Deliberate-break confirmation in a detached temporary checkout of the repaired head:

1. Removed apply-config's `IF resolved_public_id is missing or empty` block and its file/key HALT. Left the unrelated malformed-ID HALT and diagnostic catalog intact.
2. Reversed the four opening offer guards from `When offer_slug is bound` to `When offer_slug is absent`. This would install shared analytics for a bound landing offer and skip it for an ordinary website.
3. Ran the repaired injector suite. Both new tests still passed: **35 pass, 0 fail, 145 assertions, exit 0**. Log: `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/tmp.fYe2dbQ4Ms`.

The temporary checkout was removed. These edited prose files are not read by `mpa-navigation/run.js`, so its manually prepared fixture cases cannot detect either break. The required outcomes consequently still have no proof that catches their failure. Request the missing-input and bound-offer scenarios through the actual prose installation steps, with retained input/output and halt evidence. Update the report to distinguish that proof from downstream verifier fixtures. Do not add another implementation of the installation logic just for tests.

### Nonblocking test concern

N3: `inject-context.test.ts` newly asserts the prose strings `is not gtm`, `is not ga4-direct` (including backticks) and `emit no tracking markup`. These couple passing checks to grammar rather than the user's function-over-form rule. Deferred as wording coupling that does not currently fail; a legitimate same-behavior wording change blocked by these checks would promote it to a Fix. Input names, paths, error codes and selector references are literal interfaces and are not this concern.

### Evidence and trailers

- Live repaired-head `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts`: exit 0, 35 pass, 145 assertions. Rerun justified by the changed test code and the specific F2 concern.
- `git diff --check f0b762edb..HEAD`: exit 0. Working tree clean at reviewed head `8a46ba1b8e100f2d29d8d3baefad7f6fb0088e3f`.
- Reused A's reported passing full `test:mpa-navigation` run. A new full run cannot resolve the missing-input/guard concern because the harness never reads those inputs or executes the installation entries. No failed check or base comparison applies.
- `832876fba` trailer: `Test-Change: .claude/hooks/tests/inject-context.test.ts new section-body assertions cover criteria 1, 2, 6 outcomes that section-title lists missed`. Cited source is the original F2 gap. Existing route assertions are preserved; the helper refactor supports the new checks. The outcome-coverage claim is limited by the open F2 above.
- `8a46ba1b8` trailers cover all five changed existing fixture paths: `run.js`, `analytics-config.yaml`, `src/components/ContentBlock.astro`, `src/data/pages/index.json`, `src/pages/index.astro`. Their cited source is criteria 1/6 and F2. They add scenarios and a tracked CTA without weakening an old assertion or deleting a regression.
- Reviewed only the repair diff and updated report/repair briefs. No AREA.md changed. No code committed or edited in the reviewed worktree, no operator actions and no external API calls.

`akrogon phase analytics-early-install check.repair --slot B --verdict fix` returned `moved check.repair` for the remaining F2.

## check.repair, second pass — 2026-10-05

Head remains `8a46ba1b8e100f2d29d8d3baefad7f6fb0088e3f`; tracked working tree is clean. The latest re-check has one open Fix, F2, and no doable code defect for B. F1 stays closed. N3 is not a blocking finding and is not repaired in this pass.

### Handed to A

- **F2** — The missing planned proof remains an implementation unit under the check-issue exception for missing planned units. Complete it by having an agent execute the actual current analytics entries with fixture inputs, rather than testing a separately implemented installer or hand-deleting output. Retain the fixture inputs, handoff, executed-entry results, source revision and final generated artifacts/HALT evidence under this leaf's implementation folder. Check the results with agent judgment and the existing output verifiers. Required cases: (1) configured GTM with missing `gtm.container_public_id` halts with the integrations path and that selected key, (2) configured ga4-direct with missing `ga4.measurement_id` halts with the path and that selected key, (3) bound `offer_slug` causes all four analytics entries to log not applicable and avoid shared analytics installation. Use the missing-halt and reversed-offer-guard deliberate breaks recorded in the re-check to demonstrate that the resulting proof rejects the wrong outcomes. Keep all operations local to fixture roots. Update implementation/report.md to distinguish agent execution proof from token-presence checks and downstream placeholder/no-output verifier fixtures. No plan/design change, external operation or additional production implementation is requested.

No code edits or commits made in this pass. No tests repeated: the head and available proof are unchanged from the completed re-check. The live 35-pass injector result and the recorded deliberate-break 35-pass result remain the relevant evidence; repeated fixture builds cannot exercise the missing installation inputs. The earlier criterion/check evidence remains recorded above, with criterion 1 explicitly incomplete under F2. No operator action is open.

`akrogon phase analytics-early-install check.fix --slot B` returned `moved check.fix` with the narrowed F2 handoff.

## Re-check, second repair — 2026-10-05

Prior and current reviewed head: `8a46ba1b8e100f2d29d8d3baefad7f6fb0088e3f`.
Tracked repair diff: empty. Reviewed the new `implementation/f2-proof/` artifacts and updated implementation/report.md only.
Verdict: **nits**. F1 and F2 are closed. No blocking finding or operator action remains.

### F2 closed

Read `f2-proof.md`, all six execution logs, fixture handoffs/integrations, retained generated component/layout/sink artifacts, scratch mutation diffs, build logs, verifier outputs and the bound-offer absence listing.

- **P-install-ga4:** agent executed the analytics prose against an initially stripped fixture site. Retained sink is `ga4_measurement_id: G-F2PROOF123` with `spa_mode: false`; component imports that sink and embeds consent; layout diff adds one head mount. Build records `P_BUILD=0`; ID and consent verifier outputs each record exit 0.
- **C1/C2:** actual integrations fixtures omit `gtm.container_public_id` and `ga4.measurement_id`, respectively. Execution records `MISSING_ANALYTICS_ID` with the required integrations path and selected key. Sink is not written. The subsequent diagnostic build fails on the intentionally missing sink, consistent with stopping rather than shipping. These are deliberate negative fixture results, not failed configured checks.
- **C3:** handoff binds `offer_slug: f2-offer`. Agent execution records all four entries ending not applicable. Retained absence listing contains only input files; layout diff is empty. Clean build and both no-analytics verifier results support the zero-install outcome.
- **N1/N2:** retained scratch diffs match the two re-check probes. Removing the missing-key HALT block loses the required file/type diagnostic even though the malformed-ID block still halts. Inverting the offer guards produces a component, layout mount and public-ID sink on the bound offer. Their outcomes are rejected by the corresponding case expectations. This supplies the missing discrimination through agent judgment, rather than adding a duplicate installer or more prose-token tests.

The updated report now distinguishes this agent-executed proof from the existing placeholder/no-output verifier fixtures. The remaining F2 scenarios are established. Previously reviewed route ordering, gate/serializer proof, CTA build proof and phase-order evidence remain applicable at the unchanged source head.

### Nits retained

N3 remains as recorded above: grammar-dependent injector assertions are a nonblocking concern under the wording-coupling rule.

N4: proof handoffs and logs execute `ga4-direct` before `gtm`, while the actual route lists `gtm` before `ga4-direct`. Consequently this evidence establishes the missing-key/offer outcomes, not literal full-route ordering. Deferred because provider guards make only one provider applicable in each retained case, so swapping them does not change these results; route ordering has separate injector proof. Promote to Fix if both providers become applicable or the swap changes an acceptance outcome. No source route was changed.

### Verification disposition

No tests rerun: code and tests are unchanged since the completed re-check, and the requested evidence is now retained. Reviewed the real build/verifier logs instead. No new Test-Change trailers or AREA.md changes. Temporary fixture worktree is absent from the current checkout; no tracked files changed here. No commits, external calls or operator actions.

`akrogon phase analytics-early-install merge --slot B --verdict nits` returned `moved merge`.

## Merge — 2026-10-05

Prior reviewed head: `8a46ba1b8e100f2d29d8d3baefad7f6fb0088e3f`.
Fetched origin and rebased onto `origin/main` at `e3b3d39b425db79e46ac39ae9f2be6ec26b20e12`. Git reported the lane up to date; no conflicts or rewritten commits. Refreshed config after rebase: AKROGON_BASE remains that target. Tracked worktree clean.

An exploratory `bun run framework:verify --help` unexpectedly started verification. Stopped its isolated process group with SIGTERM (exit 143) and restarted the exact configured commands with saved logs. The interrupted exploratory run is not a configured-check result.

Running configured checks (parity, contracts, test, test_changed, selftest), then merge_checks.verify (`bun run framework:verify`), serially. Logs are under `/tmp/akrogon-1000/analytics-early-inst-b7f7ca8b731f/merge-<name>.log`.

Recorded the reusable N3 lesson in registered checkout `learnings/LESSONS.md` and `learnings/history/2026-10-05-analytics-guard-proof.md`, left uncommitted for the operator. No lesson files are part of the merge lane.

Gathered all ten parent issue leaf briefs before completion may move the folder. No grants or external proof cleanup applies to this leaf; git push is authorized by the invoked merge skill.

Merge verification: all configured checks passed, including full framework verification (core 1741.30s). Logs: `$TMPDIR/merge-{parity,contracts,test,test_changed,selftest,verify}.log`. The initial trailer check refused a verification-created Python bytecode cache. Removed that generated cache, leaving code unchanged. The repeated trailer check returned `ok`. Push rejected non-fast-forward because origin/main advanced to `cc9e7c6f905feb5a8acd3f859a677b93c52aa86b`. Fetch/rebase completed without conflicts. Refreshed AKROGON_BASE to that target and will rerun every configured check before another push.

Rebased head: `085deae2d330bb870d61eed094a68bde71e8eab6`. Range-diff confirms unchanged leaf patches:

```text
1:  4b49cc2c2 = 1:  ebb38f84c feat(dev-build-astro): install analytics as flat page-assembly-prep entries
2:  3853ebc9b = 2:  27f94157b feat(arch-create-analytics-config): declined-import subroutine + apply-output gate import check
3:  ee310ca0c = 3:  8a6ac1181 feat(website-blueprints): wire analytics_config_path into build + apply phases
4:  f0b762edb = 4:  8d3b5278c fix(website-blueprints): allow declined analytics without OAuth
5:  832876fba = 5:  90c8fe48b test(inject-context): assert emitted subroutine section content
6:  8a46ba1b8 = 6:  085deae2d test(dev-build-astro): prove analytics-id halt and bound-offer no-op on mpa fixture
```

Rebased parity, contracts, test, and test_changed returned exit 0. hooks:selftest passed 2109 tests with zero failures. Full framework verification still running; logs use `$TMPDIR/merge-rebased-*.log`.

Second full merge verification passed (core 1805.92s, log `$TMPDIR/merge-rebased-verify.log`). Removed generated Python bytecode cache. Trailer check returned `ok`. Push again rejected non-fast-forward. Fetched and rebased without conflicts onto `273afb497de7a7880c2d72a70d18fdd7151d3a8e`. Refreshed AKROGON_BASE. New head `bd7367bcf81156459b193e27d6d85730c7619d44`. Rerunning all checks. Range-diff:

```text
1:  ebb38f84c = 1:  04b072936 feat(dev-build-astro): install analytics as flat page-assembly-prep entries
2:  27f94157b = 2:  c424aea88 feat(arch-create-analytics-config): declined-import subroutine + apply-output gate import check
3:  8a6ac1181 = 3:  569e99724 feat(website-blueprints): wire analytics_config_path into build + apply phases
4:  8d3b5278c = 4:  a1bac46d9 fix(website-blueprints): allow declined analytics without OAuth
5:  90c8fe48b = 5:  6d3f72b47 test(inject-context): assert emitted subroutine section content
6:  085deae2d = 6:  bd7367bcf test(dev-build-astro): prove analytics-id halt and bound-offer no-op on mpa fixture
```

Latest integration: parity, contracts, test and test_changed returned exit 0. hooks:selftest passed 2143 tests, zero failures, across 142 files in 137.13s. Full framework verification is completing browser review. Logs: `$TMPDIR/merge-rebased2-*.log`. No code changes were made during this merge pass.

Third full verification passed: exit 0, core 1790.53s, log `$TMPDIR/merge-rebased2-verify.log`. Removed generated bytecode cache and trailer check returned `ok`. Push rejected non-fast-forward. Fetch/rebase onto `d4dc8cefa30742169cc8d2484e9216c4eb06f6fd` completed without conflicts. Refreshed config and AKROGON_BASE. New head `4dec4274ef7a523ca61b07b1f97154d0b1592c6f`. Remote change contains 278 issues/ records and 2 learnings/ files, with no code, configuration, or test changes. Leaf patches unchanged by range-diff. Reusing the successful check run under merge-issue unchanged-code/integration rule.

```text
1:  04b072936 = 1:  b578a9b98 feat(dev-build-astro): install analytics as flat page-assembly-prep entries
2:  c424aea88 = 2:  f25f9bd11 feat(arch-create-analytics-config): declined-import subroutine + apply-output gate import check
3:  569e99724 = 3:  fcde509be feat(website-blueprints): wire analytics_config_path into build + apply phases
4:  a1bac46d9 = 4:  b3317688e fix(website-blueprints): allow declined analytics without OAuth
5:  6d3f72b47 = 5:  1d1080dc6 test(inject-context): assert emitted subroutine section content
6:  bd7367bcf = 6:  4dec4274e test(dev-build-astro): prove analytics-id halt and bound-offer no-op on mpa fixture
```

Final trailer check returned `ok`. Fast-forward push succeeded: `d4dc8cefa..4dec4274e HEAD -> main`. Fresh fetch confirms origin/main is `4dec4274ef7a523ca61b07b1f97154d0b1592c6f`; `git merge-base --is-ancestor` returned exit 0. Worktree clean. Running merged transition after confirmed push.
