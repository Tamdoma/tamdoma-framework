# Slot B review

Date: 2026-11-13
Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`
Reviewed head: `6bd5c9cb7785d1e5faeadf22235dc7d8f7c31ea2`
Verdict: **fix**

## Fixes

### F1 — Required deliberate-break evidence is missing

Source: the new assembly pass cases and optional-brief-schema assertion in `write-satellite-content/test/assemble-page.test.ts`, and the new first-write/repair route-list assertions in `prepare-briefs.test.ts` and `verify-network.test.ts`.

The design's Standing design interpretation requires criteria 2, 3 and 5 to show one deliberate break. The plan explicitly specifies T1 (refuse all schemeless targets), requiring `routes` in the brief schema, and dropping a route from `pageBrief` output. Neither the report nor the leaf's logs and `issues/timings.jsonl` contain those demonstrations.

The existing pre-implementation log `implementation/check-criterion-1-2-3-1794523764493-2489330.log` shows the exact-route, query/fragment/scheme and trailing-slash-own-route pass tests already green. Its routes-less-brief test fails later on the missing link finding, after its schema assertion passes. That failure does not demonstrate sensitivity to breaking old-brief compatibility. The criterion-5 prep baseline run demonstrates the absent field, but does not supply the deliberate wrong-list demonstration required by the plan/design. Current green runs establish the outcomes, not these missing required proofs.

Consequence today: the report claims every planned proof is complete while the specified checks against over-refusal, making the guidance field mandatory, and emitting an incomplete guidance list have no recorded deliberate-break result. This is a verification gap under the binding design and check.review's new-behavior proof rule, not a claimed product bug.

Required repair: use the existing planned runner/tests to capture the planned deliberate-break failures, discard each temporary edit, and record the commands, failures, restored head and current green results. No new test machinery or wider suite is needed. This belongs with A under check.repair's missing-case/capture exception. Preserve the existing green product evidence.

## Verification reviewed

Read the brief, design, plan, implementation report, installed standing design, lifecycle rules and ponytail guidance. Reviewed the whole base-to-head diff. No code or tests changed during this review, and no covered operation launched.

Read kept evidence through `akrogon log`:

- `implementation/check-criterion-1-2-3-1794524429019-2866632.log`: 130 pass, 0 fail, including the assembly refusal/pass matrix and old-brief assertion.
- `implementation/check-criterion-4-5-repair-1794524436244-2869458.log`: verify/repair proofs pass, including the slash-link finding and routes in the repair brief.
- `implementation/check-criterion-5-prep-1794524437728-2871940.log`: 60 pass, 0 fail, including route projection, baseline bytes and corrected forecast expectations.
- `implementation/check-criterion-6-1794524429159-2867623.log`: 7 pass, 0 fail. Its baseline counterpart `check-criterion-6-1794523761292-2488847.log` fails the slash and index.html cases before implementation.
- `implementation/check-criterion-7-context-1794524429314-2867720.log`: 16 pass, 0 fail. Independently read all 17 changed instruction lines. Each says: “Internal body links copy a `url_path` from the brief's `routes` list exactly — no added trailing slash, no different spelling.” This satisfies criterion 7 in substance.
- `implementation/check-suite-satellite-content-1794524557926-2930927.log`: `bun run test:satellite-content`, 914 pass, 0 fail.
- `implementation/check-suite-audit-network-1794524637369-2962783.log`: `bun run test:audit-satellite-network`, fixture script followed by 128 passing tests, 0 failures.
- `implementation/check-cheap-1794524665203-3005096.log`: configured cheap check completes green, including `test:satellite-fixture-network`.
- Pre-implementation criterion-1/2/3, criterion-4/5-repair and criterion-5-prep logs show the expected missing-behavior failures. They do not fill F1.

The planned commands retain the same test files/cases and runner semantics. No proof-command substitution, filtering, disabling, package-runner or check-configuration change appears in the diff. Final proofs follow the latest test/helper/fixture edits. The report's proof head `4c887160aff32ebcddb4e041362d6d2ec78ca3d3` and reviewed head have identical trees (`357fe18fbb0b2798322e246be6d3cb398d1079f9`), so the later trailer-only commit does not stale those results. No suite rerun was warranted for unchanged code; F1 needs the missing demonstrations.

## Behavior and documentation

The one membership function is called before assembly's anchor-judgment barrier and beside verify's hub-child check, outside the stale-generation gate. Both use sitemap routes directly. Optional brief routes remain guidance. The audit retains dist-file projection and compares required routes against raw reached pathnames. These changes follow the plan. No additional product defect established.

Opened the content and audit `SKILL.md` pages and the audit's `validation/check-reachability` page through the reference index. The changed writer and repair instructions describe the new rule. Existing audit documentation still accurately describes the rendered reachability gate. No `AREA.md`, index pointer, lesson retirement, renderer, deployment or website-lane change appears in the diff.

## Grants and accounting

`readiness.yaml` has no grants or retained resources. The two historical grounding observations are not implementation launches. The leaf's check-log inventory and timing entries show local test/setup/check runs, with no paid or live stage requiring a launch count or cleanup here. This review made no launch against a grant. No operator action is open.

## Test-Change judgment

Used the live rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Every changed existing test/fixture path is covered by the final trailer set. Additions cite leaf criteria. The run-fixtures correction removes the very slash-fold expectation criterion 6 rejects. Removing article batch from the untouched-context byte comparison is justified because its page-kind instructions change under criterion 7. The forecast changes follow criterion 5: a title changes the route guidance in every site brief. Snapshot re-records add the required routes and their resulting request fingerprint/outcomes. No unrelated regression assertion is deleted. Directory-only citations in `3a7053e540` are supplemented with exact paths in `6bd5c9cb77`.

The following are all `Test-Change:` trailer lines in the reviewed range, listed with their commits. Their cited sources are accepted for the reasons above. F1 remains independent of trailer coverage.

### d44efa9ed3dd

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts replaces a planted /contact/ link with /contact — the old spelling asserted the fold this leaf removes. .claude/skills/write-satellite-content/test/writer-contract-context.test.ts drops the article batch from the base-context byte-compare because page-kind-article.md gains the route rule by design.
```

### ea130341d993

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts plan.synthesis criterion-6 checks — added evaluateSiteReachability route-membership describe
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts plan.synthesis criterion-6 — planted /contact/ link asserted the removed fold; changed to /contact
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts plan.synthesis criteria 1-3 checks — sitemap fixture plus internal-link membership matrix
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts plan.synthesis criterion-5 first-write check — brief routes deep-equal the sitemap
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts plan.synthesis criteria 4-5-repair checks — verify emits link_target_not_route and the repair brief lists routes
Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts plan.synthesis criterion-7 — subroutine rule assertions; article batch left the base-context byte-compare by design
```

### f1b7808858f3

```text
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts A's expectation correction — emit/emitted expectations widened to all site-1 units, citing the leaf's own routes-carries-title output (check-u1-prep-1794524178153-2643892.log)
```

### 3a7053e54048

```text
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/ re-recorded — every brief carries routes {slug,title,url_path} per leaf criterion 5
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/ re-recorded — brief bytes carry routes plus the request fingerprint and outcome files they feed
```

### 6bd5c9cb7785

```text
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/request.json re-recorded — fingerprint covers brief bytes that now carry routes
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-1/04-content/briefs/home.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-1/04-content/briefs/page-01.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-1/04-content/briefs/page-02.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-1/04-content/briefs/page-03.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-2/04-content/briefs/home.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-2/04-content/briefs/page-01.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-2/04-content/briefs/page-02.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/site-2/04-content/briefs/page-03.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/unit-outcomes.json re-recorded — outcome files derive from brief bytes carrying routes
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-1/about.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-1/contact.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-1/guide-01.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-1/home.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-1/topic-child.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-1/topics.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-2/dilutor-choice-cycle-1-idea-d1.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-2/fresh-topic.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-3/about.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-3/contact.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-3/home.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-3/prov-review.json re-recorded — carries routes (criterion 5)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-3/top-a.json re-recorded — carries routes (criterion 5)
```

## Nits and operator actions

None recorded.

## check.repair — 2026-11-13

Head: `6bd5c9cb7785d1e5faeadf22235dc7d8f7c31ea2`, unchanged from initial review. Read both initial reviews and the implementation report. A records no Fixes. B's F1 remains the only Fix. A's N1/N2 are non-blocking and need no repair.

No product, test, fixture, command or input changed in this pass. No commits or proof reruns were needed. No operator actions are open. Existing green evidence remains valid.

### Handed to A

- **F1, criteria 2, 3 and 5:** missing deliberate-break captures using existing `bun test --isolate` commands and fixture helpers. The check.repair missing-case/capture exception assigns this to A. Capture T1 (refuse all schemeless targets) with `assemble-page.test.ts`, schema `required: routes` with that same test file, and incomplete `pageBrief.routes` with `prepare-briefs.test.ts` plus the repair projection in `verify-network.test.ts`. Run through `akrogon run-check`, discard temporary mutations, and record the failures and restored green proofs in `implementation/report.md`. No new machinery, widened live action, test-expectation correction or product fix is required.

Disposition: request `check.fix` for F1. No configured check runs on this handoff, per check.repair.

## check.review recheck — 2026-11-13

Prior and handed-off base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`.
Prior and reviewed head: `6bd5c9cb7785d1e5faeadf22235dc7d8f7c31ea2`.
Verdict: **ready**. F1 is resolved. No new Fixes or Nits.

The repair adds proof captures and the report's check.fix entry, with no committed code/test change. B independently computed the required range-diff for the prior and handed-off ranges: all nine commits are unchanged. Evidence: `check recheck-range-diff: 0`, `implementation/check-recheck-range-diff-1794525015661-3351857.log`, read back with `akrogon log`. No repair commits or new Test-Change trailers exist. No documented behavior changed in repair.

Read all four new kept logs through `akrogon log` and matched them to completed check.fix timing records:

- `check break-T1-refuse-all: 1`, `implementation/check-break-T1-refuse-all-1794524943283-3259884.log`: the exact-route and query/fragment/own-route pass tests fail on over-refusal, including the trailing-slash own-route fragment case. The intended criterion-2 failure is observed.
- `check break-schema-required: 1`, `implementation/check-break-schema-required-1794524952822-3269406.log`: criterion 3 fails at its schema assertion, naming missing required property `routes`. Other fixture failures are expected collateral from that temporary schema mutation.
- `check break-routes-incomplete-prep: 1`, `implementation/check-break-routes-incomplete-prep-1794524965364-3287479.log`: criterion 5's first-write equality fails on the dropped route, along with affected byte baselines.
- `check break-routes-incomplete-verify: 1`, `implementation/check-break-routes-incomplete-verify-1794524974506-3291423.log`: criterion 5's repair-brief equality fails on the dropped route.

These are completed deliberate-break demonstrations of F1's named outcomes, not unexplained red checks. The report records the mutations and restoration. HEAD and tracked tree remain unchanged, and the working tree is clean.

B additionally verified restoration through the existing three test files, after the configured locked dependency setup:

`bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

`check recheck-restored: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-final-links/satellite-body-routes/implementation/check-recheck-restored-1794525081411-3385829.log`

Read back through `akrogon log`: **375 pass, 0 fail**, including every F1 assertion. The local test terminal was removed after completion. No live/paid operation or temporary product edit was launched by B. No operator action or retained resource remains.

The unchanged tree keeps the previously reviewed full content/audit suite results and configured cheap receipt `1b35a834-8555-4d2c-99ad-4ddba3b98492` valid. No proof-command correction, test change, or fresh full-suite run is needed. The only initial blocking finding is closed. Request merge with verdict ready.

## Merge red handoff — 2026-11-13

Attempt: `dba0fc48-cc3c-460c-a628-91f2a46747a9`.
Rebase target: `917c8811715f82720cc2b0ad3b2aedec8f878d4e`.
Prior reviewed base/head: `b0af6392815c5a48566cdb238d8aacf0ceddc851` / `6bd5c9cb7785d1e5faeadf22235dc7d8f7c31ea2`.
Rejected tested head / applied top: `7e68e446517476f527bc143af24d481a597d52d1`.
Rejected tree: `cbc84a5008a6dea69c8e10762322ec3c5f5f32ba`.
Verify run: `8197db96-d84f-4bd0-8e55-5abe3b2265d6`.

The command already applied the rebase. B did not fetch, rebase, edit code, commit or push. Working tree is clean at the supplied top.

### F2 — Recorded satellite brief equality rejects the required routes field

Failing configured command exactly as invoked: `bun run framework:verify`, launched by `akrogon verify --attempt dba0fc48-cc3c-460c-a628-91f2a46747a9`.

Receipt output: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-final-links/satellite-body-routes/implementation/check-verify-1794531728512-2796317.log`. Read the kept command log through `akrogon log` and inspected the failure context and runner summary. Setup passed. The verify command finished with its own verdict, exit 1.

Failing nested suite: `hooks:selftest`. Its package command is:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

Failing test: `stage 4: write > satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed) > (a) real prepare-briefs on the seed reproduces the recorded briefs`, `.claude/hooks/tests/client-voice-spine.test.ts:1547`.

Short failing-output excerpt:

```text
error: about.json
+   "routes": [
+     { "slug": "home", "title": "Summit Movement Notes", "url_path": "/" },
... Expected - 0; Received + 22
(fail) ... (a) real prepare-briefs on the seed reproduces the recorded briefs
```

The real fixture prep calls the changed `pageBrief` constructor and emits the new four-route guidance list. The test compares that current brief to a historical model-input recording after removing only the retired `contact_form_fact` field. The recording predates `routes`. Criterion 5 requires current prep/repair briefs to gain this field, so the old whole-object expectation contradicts the leaf's required output. The hooks suite summary is 5108 pass, 2 skip, 1 fail. The two skipped tests are reported as skipped, not passing.

This has a direct cause in the leaf's `page-brief.ts` diff. It is not a base-red or inconsistent result, so no unrelated-failure retry or known-red cover applies. The failure is an existing test-expectation correction, which merge-issue explicitly assigns to A. B leaves the historical model recording and test unchanged.

### Handed to A

- **F2:** correct the recorded-brief comparison for criterion 5's required field, preserving the historical recording's provenance and meaningful existing assertions. Reproduce red first on rejected head `7e68e446517476f527bc143af24d481a597d52d1` using the narrow existing test boundary through `akrogon run-check`, for example `bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`. Record the original full-verify failure above, the exact narrow command/arguments, its red result, repair evidence and green rerun with base/head in `implementation/report.md`. Do not rerun the whole merge suite as the reproducer. Any changed existing test file needs a `Test-Change:` trailer citing criterion 5 and this real full-verify failure.

F1 remains resolved. No operator action is needed. Disposition: request `check.fix` under the held merge attempt for F2.

## check.review recheck of F2 — 2026-11-13

Rejected merge base/head: `917c8811715f82720cc2b0ad3b2aedec8f878d4e` / `7e68e446517476f527bc143af24d481a597d52d1`.
Handed-off base/head: `917c8811715f82720cc2b0ad3b2aedec8f878d4e` / `39f5c799a4e792e8bf196dea69ffb9af713b1a7b`.
Verdict: **ready**. F2 is resolved. F1 remains resolved. No new Fixes or Nits.

B independently ran the required range-diff from the original reviewed range `b0af6392815c5a48566cdb238d8aacf0ceddc851..6bd5c9cb7785d1e5faeadf22235dc7d8f7c31ea2` to the handed-off range. All nine original commits compare unchanged after rebase. The only addition is `39f5c799a4`, reviewed in full against the rejected merge head. Evidence: `check f2-recheck-range-diff: 0`, `implementation/check-f2-recheck-range-diff-1794532605732-3542260.log`, read through `akrogon log`. Main's intervening commits were not reviewed as repair.

The repair changes only `.claude/hooks/tests/client-voice-spine.test.ts`. It removes `routes` from the parsed produced brief before comparing historical fields. It leaves the saved model-input recording, key-set assertion, retired-field check and all remaining field comparisons intact. This is justified by criterion 5's required new route guidance and the real merge failure. The leaf's own first-write and repair tests still independently assert the complete route list. No production logic, recording, runner, test selection or documented behavior changes in this repair.

Read both narrow proof logs through `akrogon log`: `check f2-reproduce: 1`, `implementation/check-f2-reproduce-1794532500067-3415278.log`, shows the same recorded-brief comparison failing on the rejected head, with 185 pass and 1 fail. `check f2-repaired: 0`, `implementation/check-f2-repaired-1794532530297-3451966.log`, shows that comparison passing after the repair, with 186 pass and 0 fail. Both use `bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`. The evidence follows the changed test, and no subsequent test/helper/fixture edit appears in the repair.

The implementation report now records the original `bun run framework:verify` failure, rejected base/head/tree and output log, the exact narrow reproducer, its red result, the repair, green rerun, unchanged refreshed base and handed-off head. These satisfy the red-merge handoff evidence requirements. This is a test-expectation correction, not a proof-command substitution.

Read `implementation/check-cheap-1794532571821-3472788.log` through `akrogon log` and matched its completed timing entry: configured cheap check is green on the repair, including `test:satellite-fixture-network`. Full merge verification remains for the next merge turn. No additional rerun was needed for this review.

### Repair Test-Change trailer

```text
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts A's expectation correction — delete produced.routes before the recorded-brief equality, citing leaf criterion 5 (routes required on every brief) and the real framework:verify failure at merge attempt dba0fc48 (check-verify-1794531728512-2796317.log)
```

Accepted: the exact changed existing test path is covered, and its cited criterion and real failing integration explain the old expectation's correction. No other test/fixture changes or trailers were introduced.

Working tree is clean at the reviewed head. No covered operation, code edit or commit by B. No operator action, reusable Nit or cleanup remains. Request merge with verdict ready.
