# Review B: network-distinct-slugs

Date: 2026-11-09. Phase: check.review. Verdict: **fix**.

Base: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0`.
Reviewed head: `a072fd7b5e8ae38bc5803c28ed82fc6d4de23dce`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/network-distinct-slugs`.

Initial blind review. No peer review was read or requested. No product or test files changed, no commits made, and no covered live or paid operation launched. Temporary reproductions reused the existing network-plan fixture helpers and cleaned their generated test files and project roots.

## Fixes

### F1: Reserve recorded slugs of affected sites before any fresh draw

Location: `.claude/skills/_shared/scripts/site-draws.ts:833`, with the peer scan at lines 643-648 and retained picks at lines 1079-1085.

Source and trace: an update cycle can contain both an unrecorded site and a recorded site, in that config order. The implementation's own criterion-6 fixture uses this mixed recorded/fresh update state, but tests only the reverse order. On a legacy repeated network, the later affected site's recorded about slug must survive. `peers` excludes every affected site, so `heldUrlSlugs` contains none of that later site's recorded slugs when the earlier fresh site draws. The later site then emits its retained slug without a collision check.

Observed consequence: a completed plan gives the fresh site the recorded site's about slug. The reproduction staged two partner sites, represented the legacy repeated about value in site-2's valid recorded sitemap, removed site-1's sitemap to make its next draw fresh, and opened both sites in an update cycle. `runPlan` completed and emitted:

```text
{"completed":"completed","slugs":["default-about-4","default-about-4"]}
Expected: 2
Received: 1
```

This violates brief criterion 1's exclusion of recorded peers for newly drawn pages. Preserve the recorded page under criterion 6 while making its slug unavailable to the earlier fresh draw. Seed the held state from recorded affected sites as well as unaffected peers, before entering the draw loop, using the existing snapshot/artifact precedence.

Evidence, read back with `akrogon log`:

```text
check review-b-later-recorded-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-review-b-later-recorded-proof-1794218429829-3467631.log
```

### F2: Keep exclusions within the specified page-kind and pool scope

Location: `.claude/skills/_shared/scripts/site-draws.ts:829` and `:1073`, plus the fixture namespace changes in `network-plan.test.ts` and `one-client-link-e2e-runner.ts`.

Source and trace: discovery collects neighborhoods independently for each city (`search-pools-citations.md`, Procedure 1-3). Two cities can have the same neighborhood name. The brief specifies draws from one geography's neighborhoods and sizes each file to that file's summed need. Instead, the implementation flattens every kind and geography into one held set and copies the entire set under every kind. A Chicago neighborhood therefore removes the same name from Evanston's independently sized file. Different page kinds also block each other, contrary to the brief's per-kind rule. Equal leaf slugs do not imply equal URL paths: `parent-child-rules.json` parents `service_city` under `service`.

Observed consequence: restoring the existing fixture helper's pre-change neighborhood values while retaining its new summed sizes makes a two-city partner plan fail at site-2 with `NEIGHBORHOOD_POOL_TOO_SMALL` (`pool_size: 0`, `required: 1`, `evanston-illinois.json`). Each geography file has only one site's demand and includes that demand plus the helper's existing two-entry slack. The implementation hides this regression by adding geography names to every fixture neighborhood instead of honoring the pool scope. That is not a sourced replacement for real neighborhood names, and it is not required by the brief.

This breaks the criterion-1 geography scope and the design's per-file sizing contract. Use held state keyed by the specified kind and shared source file/geography. Remove the widened rule and the test-data changes justified only by that rule. Reconcile plan D1 with the binding brief/design rather than treating D1's wider interpretation as authorization.

Evidence, read back with `akrogon log`:

```text
check review-b-geography-scope: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-review-b-geography-scope-1794218442049-3479483.log
```

### F3: Record the required test-discrimination proof

The binding design requires a deliberate break ignoring the exclusion input to turn criterion 1 red. The implementation report records green runs only. The implementation log inventory contains no recorded deliberate-break run or red run of the test commit against the pre-feature product. Both stored site-draws-preview runs are green. Committing tests first does not demonstrate that they detect the missing behavior.

Consequence: the required proof that the acceptance test detects disabled exclusion is missing. Record the planned deliberate-break command, red result, restoration, and current green result using the existing runner and tests. This is a verification gap under the design's Standing design paragraph and check-issue's new-behavior discrimination rule, not a request for additional coverage. Hand the missing proof case/recording to A under the repair split.

## Verification

The implementation report's three criterion commands match the plan. Their current committed tests are covered by the report's current green logs and the broader suites below. No planned runner or test was skipped, filtered, or disabled in the diff. The four planned neighboring suites omitted from the report were run in this review to close that evidence gap:

| Command | Result | Kept evidence |
| --- | --- | --- |
| `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/` | 18 pass, 0 fail | `check review-b-anatomy: 0 implementation/check-review-b-anatomy-1794218298444-3327592.log` |
| `bun test --isolate ./.claude/skills/arch-discover-providers/test/` | 142 pass, 0 fail | `check review-b-discover: 0 implementation/check-review-b-discover-1794218303393-3327560.log` |
| `bun run test:satellite-network-plan` | 238 pass, 0 fail | `check review-b-plan-suite: 0 implementation/check-review-b-plan-suite-1794218343304-3327561.log` |
| `bun run test:satellite-network` | 193 pass, 0 fail | `check review-b-network-suite: 0 implementation/check-review-b-network-suite-1794218459505-3327603.log` |

All paths in the table are relative to this leaf. Every cited log was read with `akrogon log`. Dependency setup first ran under the configured install lock (`check review-b-setup: 0 implementation/check-review-b-setup-1794218283872-3321184.log`).

Existing implementation evidence audited:

- `check site-draws-preview: 0 implementation/check-site-draws-preview-1794218145911-2940326.log`: 14 pass, including unchanged plumbing baseline bytes, ten-site distinctness and both shortage families.
- `check build-pools: 0 implementation/check-build-pools-1794218173691-3072368.log`: 39 pass, including summed about/neighborhood needs, keep-max behavior and frozen shortages.
- Reported `akrogon verify` at the reviewed head is green. Its kept `check cheap: 0 implementation/check-cheap-1794218202075-3103613.log` was read. No configured check is red and no known-red exception is used.

The two red review proofs have direct causes in this diff and named criterion/contract consequences, so they do not enter the unrelated-red retry or base-red filing path. `review-b-later-recorded` was an empty Python stdin invocation and proves nothing. `review-b-network-progress` failed to read capture paths and also proves nothing. The completed named proofs and completed suite logs above supply the evidence.

Final inspection confirmed the same reviewed head and a clean tracked worktree (`check review-b-final-inspection: 0 implementation/check-review-b-final-inspection-1794218492150-3530335.log`).

## Test-Change trailers

Range: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0..a072fd7b5e8ae38bc5803c28ed82fc6d4de23dce`. Only `00868e770d0c749dae30a9a38d2da7ae6353cf96` has trailers. All six changed old test/fixture files match the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` and have trailers:

```text
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts network-distinct-slugs criteria 4/5: about-sum and neighborhoods-sum halts, topic_cluster keep-max, frozen --check sizing
Test-Change: .claude/skills/arch-discover-providers/test/fixtures/observations-pools.json criterion 4: about entries grow to three so the valid fixture serves the summed need
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts criterion 4: partner about entries grow from four to five for the summed need
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts criterion 6 repeated recorded slug keeps its page through an update cycle; neighborhoods values gain a geo key since held slugs apply network-wide; writeSizedPools sums needs
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts fixture slug/neighborhood values gain per-file/per-geo namespaces and summed sizing for the network-wide held set
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts criteria 1 and 3: ten-site distinct slugs, preview-equals-commit, pool-short and all-held halts naming the file
```

Judgment: build-pools tests, both count fixture increases and preview tests cite relevant brief outcomes. Updating the ten-site identity-title fixture to a sufficient pool preserves its original distinct-title guard. Moving the atomic PLAN_DRIFT test to QA content preserves its failure/atomicity assertions under criterion 6's retained-slug contract. The neighborhood and per-file namespaces in the network-plan and one-client-link fixtures cite only the widened implementation rule, not a brief outcome or real source contradicting their old values. Those portions are rejected under F2. No test guard was deleted.

## Documentation and scope audit

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the three affected skills' `SKILL.md` pages, and `search-pools-citations.md`. The documented discovery path explains the independently sourced geography files used in F2. No additional documentation defect found. No `AREA.md`, documentation, lessons, runner configuration, QA exclusion or record-ID exclusion changes occur in the diff. The shared URL-slug kind definition and summed build/--check sizing follow the binding kind-set clarification. The legacy network repair exclusion remains intact.

## Operator actions

None. No grants or paid/live launch counts apply. No reusable Nits held.

## 2026-11-09 check.repair B

Input: both initial reviews of `a072fd7b5e8ae38bc5803c28ed82fc6d4de23dce`. A has no Fixes. B's F1 is repaired. F2 and F3 remain for A under the exceptions below. No brief or design change, branch refresh, live operation, or paid launch occurred.

### F1 repaired

- Reproduction commit: `1df35dc5f569218c584bf547c89113687d59c82f`. Added one regression test at the existing `runPlan` boundary. An update's fresh earlier site must avoid the later affected site's legacy recorded about slug, while that recorded page keeps its slug. The commit carries a `Test-Change` trailer citing F1 and brief criteria 1/6. Existing expectations and fixtures were not corrected in this pass.
- Product commit: `014d685d6c9a83ecb2957fb0f27913a9b9483643`. Before drawing any affected site, the shared preview resolves all affected recorded sitemap paths with the existing snapshot-first/artifact-second precedence and reserves their pool-drawn URL slugs. The per-site draw reuses the selected path. Unaffected peer reservation and recorded retention remain in place.
- Added the dated F1 step under `plan.md`'s `Implementation notes`, citing the brief's already-required criteria 1/6. No other plan text changed.
- This is the first repair round for F1. Caller inspection found the planner and fit paths use the same preview, so the repair belongs at that shared producer. F2's separate exclusion-scope defect is still open and is not claimed fixed.

The planned `network-plan.test.ts` proof, including the original criterion-6 swap test written by A, passes on the repaired files. The reproduction was the only test B wrote in repair. Before the product fix the same full planned command produced 79 pass, 1 fail at the new F1 distinctness assertion. After the fix it produced 80 pass, 0 fail. All cited logs were read back with `akrogon log`:

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-repair-b-f1-red-1794218737982-4053174.log
check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-repair-b-f1-green-1794218801939-182090.log
check repair-b-preview: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-repair-b-preview-1794218796959-211334.log
check repair-b-pools: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-repair-b-pools-1794218792974-211333.log
check repair-b-anatomy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-repair-b-anatomy-1794218795505-211336.log
```

Commands and outcomes after the final code edit:

| Command | Result |
| --- | --- |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | 80 pass, 0 fail |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` | 14 pass, 0 fail, including the unchanged byte baseline |
| `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` | 39 pass, 0 fail |
| `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/` | 18 pass, 0 fail, including unchanged rerun identity |

The test file, product file and their inputs did not change between the final green runs and commit `014d685d6c9a83ecb2957fb0f27913a9b9483643`. The phase guard required a citation for the frozen product file too, so the product commit was amended to add its F1 `Test-Change` trailer, with no file changes. `git diff --check` passed and the tracked worktree is clean. `akrogon verify` and merge checks were not run because this pass hands work to `check.fix`, as required by check-issue.

### Handed to A

- **F2:** Correct the exclusion scope and its existing fixture expectations together, including the neighborhood/per-file namespace changes in `network-plan.test.ts` and `one-client-link-e2e-runner.ts`, and reconcile plan D1 with the binding brief/design. Exception: check-issue assigns "any correction of a test expectation" to A. The entire finding stays open so the product and fixture correction remain one repair.
- **F3:** Record criterion 1's required deliberate break that ignores the exclusion input, the red result, restoration, and current green result. Existing tool: `akrogon run-check` running the planned `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` command. Missing item: the discrimination recording, not machinery or a new test. Exception: a proof lacking only a case/capture/recording supported by the existing runner goes to A.

No operator action remains. A's N1 is not a Fix and was not expanded into repair work. A's N2 concerns the same wider exclusion rule challenged by F2, which remains unresolved rather than being treated as a harmless duplication.

Handed-off base: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0`.
Handed-off head: `014d685d6c9a83ecb2957fb0f27913a9b9483643`.

## 2026-11-09 check.review B after check.fix

Verdict: **ready**. No new Fixes or Nits.

Base remains `e99e54e3eccde5f9ffeb885af74c6461e689d2b0`. Prior reviewed head: `a072fd7b5e8ae38bc5803c28ed82fc6d4de23dce`. B repair handoff: `014d685d6c9a83ecb2957fb0f27913a9b9483643`. Current reviewed head: `60ad64a08ca79b38af4cb5504bc4320edf5c0602`.

Scope: confirmed B's F1 repair and reviewed A's four-file repair diff from `014d685d6c..60ad64a08c`. The branch was not refreshed during check.fix, so no range-diff is required. A's report names pre-amend commit `cef6e7a06bc9fe0183ebe5c95a6c1a06fe451749`; both that commit and HEAD have tree `7d1f5c982961eff3bcf9f81e0ab40aafa93fdde2`. `git diff --exit-code cef6e7a06b HEAD` confirms identical files. Only a frozen-file citation was added to the commit message. The report's proof remains current for the reviewed files.

### Earlier findings

- **F1 closed:** reservation of affected recorded sitemaps remains before the draw loop, using snapshot/artifact precedence. A's current 80-test network-plan run includes the fresh-before-recorded regression and the recorded-repeat/swap proof, both green.
- **F2 closed:** held slugs are separated by page kind, and `service_city` by recorded/current geography via the same `geoKey` used by the pool paths. Peer, affected-recorded and fresh-drawn contributions use these keys. The removed geography namespaces restore the original independent city-pool values. Excluding service_city from the Chicago-versus-Evanston assertion corrects an expectation the brief does not require. The remaining same-kind exclusions follow the brief's per-kind rule. A's ten-site helper retains the route in generated fixture slugs, without changing the distinctness assertion. Plan D1/D6 now reflect the binding scope.
- **F3 closed:** the saved intentional break ignores slug exclusion in generate-sitemap. The ten-site criterion-1 test fails on a duplicate `about/about-clone-8` held by sites 1 and 3, and the short-pool case also fails. Restoring the implementation produces 14 pass, 0 fail through the same planned command. This is the required discrimination proof.

### Evidence audit

All logs below were read back using `akrogon log`. The intentional red is the required discrimination experiment, not a failed production check or unrelated base failure.

```text
check fix-f3-break-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-fix-f3-break-red-1794219049250-766077.log
check fix-f3-restored-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-fix-f3-restored-green-1794219056525-773881.log
check fix-network-plan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-fix-network-plan-1794219086071-785519.log
check fix-appended-e2e: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-fix-appended-e2e-1794219091172-809267.log
check fix-one-client-link: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-fix-one-client-link-1794219109865-812136.log
check recheck-b-pools: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-recheck-b-pools-1794219232877-945585.log
check recheck-b-anatomy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-recheck-b-anatomy-1794219234317-945582.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-cheap-1794219134002-834164.log
check recheck-b-tree: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-slugs/network-distinct-slugs/implementation/check-recheck-b-tree-1794219246061-957542.log
```

Current planned criterion proofs: site-draws-preview 14 pass, network-plan 80 pass, build-pools 39 pass. Additional current proof: appended e2e 4 pass, one-client-link e2e 1 pass, anatomy 18 pass including rerun identity. B reran build-pools and anatomy because the shared draw producer changed; existing current green logs covered the other named outcomes without another rerun.

`akrogon verify` on current HEAD exited 0 and reused receipt `aa05e9c0-8e65-4ba4-b122-4ea8420eecf8` for the identical tree `7d1f5c982961eff3bcf9f81e0ab40aafa93fdde2`. No configured check is red, no known-red exception is used, and no merge suite was launched in review.

### Repair Test-Change trailers

B's F1 trailers and their sources are recorded in the repair entry above. A's `60ad64a08c` has these final-block trailers:

```text
Test-Change: .claude/skills/_shared/scripts/site-draws.ts F2: heldUrlSlugs keyed per kind plus service_city/<geoKey>; peers carry geo; self-exemption per kind
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts F2: criterion-6 sweep excludes service_city (cross-geo repeats are legal under per-geography scope); Fixture Borough names revert to un-namespaced
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts F2: neighborhood names revert to un-namespaced under per-geography scope; slug route namespacing stays (same-kind files share the kind's held set)
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts F2: padDrawnPools slug stem carries the route for same-kind file uniqueness
```

The three test/fixture paths match the installed test-file rule; the product-file trailer additionally satisfies the frozen-file guard. The test corrections cite F2 and the brief's kind/geography scope, preserve the existing title, baseline, swap and uniqueness guards, and do not skip or disable a planned test. No proof-command correction occurred.

Reopened the unchanged discovery Procedure describing independent geography files. No additional documented behavior changed and no AREA.md changed in repair. The clean worktree and unchanged head were confirmed before verdict. B holds no reusable Nit, so no lesson artifact is added. No operator actions, live/paid launches, grants or cleanup obligations apply to this pass. Review writes only this pass artifact and makes no commits.
