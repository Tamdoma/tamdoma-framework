# Review B: accent-safe-slugs

Date: 2026-10-26. Initial blind `check.review`, slot B.

Base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Reviewed head: `1ff11a923653a16fb03d223ec0118800ba01c1f1`.
Verdict: **ready**. No Fixes, Nits, unresolved questions or operator actions.

## Scope and criteria

Reviewed all four changed files against the brief, binding design, plan and implementation report. The worktree was clean at the reviewed head. No runner configuration, existing test case or assertion was removed or disabled.

1. **C1:** The shared function applies NFKD and strips all Unicode marks before the unchanged ASCII chain. The acceptance assertions exercise `Arōe Health`, accented service cities, topics and geo scopes through `generateSitemap`.
2. **C2:** `geoKey` calls the exported function for its city. The generator deletes its local implementation and imports the same function for every prior call site, including provider collision detection, QA group matching and the generated site ID. The São Paulo literal checks the geo key.
3. **C3:** The ASCII chain, dash trimming and 50-character limit are unchanged. ASCII literals, the unchanged independent old-rule oracle and the generated site-ID assertion cover unchanged outputs.
4. **C4:** Literal expectations retain separators for ø, ß and ł. `Łódź` correctly becomes `odz`: ł remains a separator while ó and ź decompose.

Traced the shared preview through `site-draws.ts`, identity binding through `schema-mapper.ts` and its audit consumer, and existing provider/URL collision refusals. The design explicitly accepts changed fit and identity bindings for existing accented names and excludes migration and consumer changes. No finding reopens that decision.

Opened `docs/reference-index.md`, the anatomy skill's `SKILL.md` and `kit/quickref.md`. No documented behavior changed. No AREA.md or lesson file is changed in the reviewed diff.

## Test-Change trailers

The only trailers in base..HEAD are in `e07e71789488cb4c8da5ad8d53c7153bede09774`:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/pool-paths.test.ts adds slugify/geoKey literals for accent folding, ASCII invariance and non-decomposing separators (criteria 1-4)
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts adds validateAccentFoldSlugs for the four named surfaces plus the one-exported-function source guard, and moves the accented provider slug expectation to the new-rule literal aroe-health-wellness-co
```

Both paths match `src/test-files.ts`. The unit file is new. The one changed existing expectation is justified by brief criterion 1 and plan D5: its existing `Arōe Health & Wellness Co.` fixture must now produce `aroe-health-wellness-co`. Provider display-title assertions and the old-rule oracle for ASCII inputs remain intact.

## Verification evidence

Read the following retained logs with `akrogon log`:

- Before implementation: `check slug-unit: 1 implementation/check-slug-unit-1793044532783-3532349.log`, missing exported `slugify`.
- Before implementation: `check accent-acceptance: 1 implementation/check-accent-acceptance-1793044533044-3532435.log`, `provider_review slug ar-e-health-wellness-co is not aroe-health-wellness-co`.
- After implementation: `check slug-unit: 0 implementation/check-slug-unit-1793044590801-3548267.log`, five tests pass, nine expectations, zero failures.
- After implementation: `check accent-acceptance: 0 implementation/check-accent-acceptance-1793044593121-3548622.log`, the module completes all top-level acceptance assertions and prints its success line. Bun reports zero registered tests because this suite uses top-level assertion functions; the recorded red run confirms assertion failures propagate.
- Required configured check: `verify cheap: 0`, retained `implementation/check-cheap-1793044620338-3549724.log`. Read the configured command output, including completed typechecks, contract checks and zero-failure test summaries.

The implementation ran the exact two proof commands named by the plan. No proof-command correction was made. The final diff contains no later test, fixture or helper edit invalidating their green evidence. `cheap` does not include the satellite suites itself; the separate planned proof commands above establish these criteria. No check rerun was needed for a code change, missing evidence or specific concern.

No reusable Nit remains to record as a lesson.

## Merge attempt 2026-10-26: red, handed to A

Attempt: `96c78b37-143c-4772-9af9-2e89523dacbb`.
Rebase target: `8b583fd3968caec37945e3bcc94358cf6dd328ef`.
Prior reviewed head: `1ff11a923653a16fb03d223ec0118800ba01c1f1`.
Applied and tested top: `35747c74501df5fb2ce52b9ee9edc2b6ded53ad3`.
Rejected merge run: `eaa05f60-37a2-40e1-aac8-7606fa6143ab`.

The command already applied the rebase. HEAD matches the handed-off top and the worktree is clean. The range-diff from the prior base/head to the target/top shows both leaf commits unchanged (`=`); no conflict resolution or product repair was needed. Evidence, read back with `akrogon log`: `check merge-b-receipt-source: 0 implementation/check-merge-b-receipt-source-1793049109753-1719649.log`.

### F1: planner test still expects the pre-fold accented slug

The required merge command was invoked exactly as `bun run framework:verify`, through `akrogon verify --attempt 96c78b37-143c-4772-9af9-2e89523dacbb`. Its receipt records exit 1 on the tested top above. Read its retained output with `akrogon log`: `implementation/check-verify-1793049056027-1459426.log`.

The nested `test:satellite-network-plan` command is `bun test ./.claude/skills/arch-plan-satellite-network/test/`. It ran 201 tests across 11 files: 200 passed and one failed, `fresh plan titles provider_review, service_city and geo_cluster pages from their source fields`. At `network-plan.test.ts:1246`, the provider slug is compared with the test-local old ASCII rule:

```text
error: provider_review slug is unchanged slugify(provider_name)
Expected: true
Received: false
```

This test creates the existing provider fixture `Arōe Health & Wellness Co.` and runs the real planner. The shared generator now correctly produces `aroe-health-wellness-co`, while the local `slugFor` still expects `ar-e-health-wellness-co`. Brief criterion 1 requires the new folded result. The consequence today is a red required merge check, despite correct product behavior. The expectation needs the same narrow correction as plan D5 made in the anatomy acceptance test, preserving the ASCII oracle and sourced-title assertions.

This failure has a direct cause in the leaf's changed slug rule. The unrelated-red retry and known-red procedure therefore do not apply. No full-suite rerun or product edit was made. Correcting an existing test expectation belongs to A under the merge-issue repair exception.

### Handed to A

F1: Correct the accented-provider expectation in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, citing brief criterion 1 in its `Test-Change` trailer. Reproduce the rejected head with the narrow command below, then show it green after the correction and record both heads, commands and retained logs in `implementation/report.md`. Complete the skill-required verification after repair.

```sh
akrogon run-check --name accent-planner-expectation -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'fresh plan titles provider_review, service_city and geo_cluster pages from their source fields'
```

### Merge cost and flips

Read the completed merge log's timing summaries under the repository testing guide. Cheap took 14.8 seconds and core took 256.7 seconds. The slowest reported groups were rest-d (248.59 seconds), rest-b (224.11 seconds) and rest-a (202.03 seconds); the slowest individual script was render-satellite (167.41 seconds), followed by cf-workers-deploy (166.93 seconds). These are observations of this run, not evidence of a new cost caused by this leaf.

`check merge-b-flaky: 0 implementation/check-merge-b-flaky-1793049143394-1721922.log`, read back with `akrogon log`, showed no flip entry dated within this attempt. The latest entry predates the run. No inconsistent result is claimed.

No operator action is required. No push or merge gate was attempted while verification was red.

## Re-check after check.fix, 2026-10-26

Base: `8b583fd3968caec37945e3bcc94358cf6dd328ef`.
Prior rebased/rejected head: `35747c74501df5fb2ce52b9ee9edc2b6ded53ad3`.
Reviewed repair head: `2049542fc396a65d29510bd42b76df1b3f50dc35`.
Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Reviewed only the repair from the rebased head recorded at merge. It is one commit, changing only the provider slug assertion in `network-plan.test.ts`. No further branch refresh is reported or present. The accented fixture now expects the criterion-1 literal `aroe-health-wellness-co`; all other providers retain the independent old ASCII oracle. The sourced-title, URL, service-city and geo-scope assertions remain intact. No test or runner is skipped or disabled by the repair.

The new trailer in the target..HEAD range is:

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts asserts aroe-health-wellness-co for the accented provider per brief criterion 1 (review-B F1); ASCII providers keep the pre-change slugFor oracle, no other expectation changed
```

The path matches `src/test-files.ts`, and brief criterion 1 directly supports the changed expectation. The two initial test trailers listed above remain unchanged. Opened the planner's `SKILL.md` and the reference index. No documented behavior changed. No AREA.md or lesson file is changed by this repair.

The implementation report records the rejected merge command and failure, rejected base/head, the exact narrow rerun command with its test-name argument, repaired head and green result. Its rerun uses the same base as the rejected head. This is a test-expectation repair, with no product or proof-command change.

Read the retained logs with `akrogon log`:

- `check accent-planner-expectation: 1 implementation/check-accent-planner-expectation-1793049211788-1735072.log`: the named test fails on rejected head `35747c745` at the old provider slug assertion.
- `check accent-planner-expectation: 0 implementation/check-accent-planner-expectation-1793049219801-1740632.log`: the identical narrow command passes after the repair, with 52 expectations and zero failures.
- `check slug-unit: 0 implementation/check-slug-unit-1793049232474-1753012.log`: five tests, nine expectations, zero failures.
- `check accent-acceptance: 0 implementation/check-accent-acceptance-1793049233168-1753716.log`: the full top-level acceptance assertions complete successfully.
- `verify cheap: 0 implementation/check-cheap-1793049257336-1755801.log`: receipt `af2dff76-88fa-4854-82fb-f2b9024de4b2` records the required configured leaf check green on full head `2049542fc396a65d29510bd42b76df1b3f50dc35`.

The planned proof commands ran unchanged. Their green evidence follows the final test edit, and the repair contains no subsequent helper, fixture or configuration change. The worktree is clean. No further rerun is needed during review; the full merge suite remains the merge phase's check. No reusable Nit remains to record as a lesson.
