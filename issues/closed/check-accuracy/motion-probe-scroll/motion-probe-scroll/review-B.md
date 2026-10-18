# Review B: motion-probe-scroll

Date: 2026-10-17
Phase: check.review
Base: 96edc7a12f6df5e56cc28ecaf29257bc13189f80
Reviewed head: 178428cc09ae5c27db4f7e957872b6619e9a1384
Verdict: fix

## F1: Starting-position outcome lacks valid proof

Location: `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts:221-255`.

The root FAQ test requests starting offsets 0 and 800, but `setScroll` assigns `document.documentElement.scrollTop` while the page has root `scroll-behavior: smooth`. That starts an animation rather than establishing the requested position. The test immediately samples and clicks, without waiting for or asserting that offset. The nested FAQ case only runs from its initial position.

Source and consequence: the committed acceptance test itself, using its actual synthetic page, setup, fixed button, and exported production expressions. Chromium repeated the requested 800px setup five times. All five measured `scrollY:0` before clicking and only 2 or 10 before the production snapshot. Thus its green result does not prove the claimed 800px scenario. Brief criterion 1 explicitly requires starting-position independence, and plan AC1 specifies offsets 0 and 800 for both root and nested cases. This blocks that named outcome, not an optional extra test case. No production failure is claimed.

Evidence: `check review-start-offset-bun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/motion-probe-scroll/motion-probe-scroll/implementation/check-review-start-offset-bun-1792269994995-23615.log`, read back with `akrogon log`. Representative output:

```json
{"attempt":0,"requestedStartY":800,"yBeforeClick":0,"yBeforeProbe":2,"visible":true}
{"attempt":1,"requestedStartY":800,"yBeforeClick":0,"yBeforeProbe":10,"visible":true}
```

Required correction: establish and assert the intended starting offsets before measuring the control, cover the nested case at the planned offsets too, and rerun the affected planned proofs on the final test revision. The existing Playwright runner and fixture support this. This is proof correction for A under the repair split, with no missing machinery or widened live action.

## Verification and scope

- Inspected the whole three-file diff, all three positioning call sites and their callers. Each uses `behavior: "instant"`. The bounded polls remain unchanged. Exports match the approved plan.
- Read the brief, design, plan and implementation report. No positions-B.md or rebuttal-B.md exists in this leaf. No peer review was read.
- Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the owning SKILL.md, quickref and `subroutines/phases/rendered-variant-review.md`, including the mapped control and `control_no_effect` contracts. No documented behavior changed. No AREA.md or lesson file is changed by this diff.
- Read back `check-motion-probe-smooth-1792269847206-4140622.log`: 7/7 green on the final spec revision. Read back `check-motion-probe-1792269893112-4141906.log`: 11/11 green, followed by real probe records matching observations on four unchanged non-smooth fixtures. These establish criteria 2–4 and the exercised parts of criterion 1, subject to F1.
- Read back `check-motion-probe-smooth-red-1792269747390-4088952.log`: root FAQ returns effect:false before the fix. The report identifies separate red logs for the cases skipped by that initial serial run. Existing behavioral assertions remain intact.
- Inspected the retained `check-cheap-1792269925508-4167706.log` from the reported final-head green `akrogon verify`. No runner/config skip, filter or disabling change was introduced. The targeted `--grep smooth` run supplements the unfiltered motion suite. No full checks rerun was needed for this read-only review.
- The offset diagnostic first used Node and failed before launching Chromium because the probe's TypeScript dependency did not expose its export through that invocation (`check-review-start-offset-1792269987625-18751.log`). Repeated with the repository's Bun runtime and completed successfully in the cited diagnostic. This was an invalid diagnostic invocation, not a failing product test or required checks command.
- Repository setup ran under the configured install flock before the browser diagnostic. Browser closed in finally. No fixture files were created and the worktree remains clean.

## Test-Change trailers

The installed `src/test-files.ts` rule matches both changed files under `test/`. All applicable commits carry trailers:

1. `eabfe088d4a57bed820bb5fcaa4274f9b7cffd2d`: `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts new smooth-scroll positioning block exercising the probe's own exported reach/click/sync expressions and effect judgment on the recorded variant and labelled-synthetic pages; check motion-probe-smooth-red shows the discriminating cases failing pre-fix`
2. Same commit: `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts trace set on for the spec per the leaf design`
3. `178428cc09ae5c27db4f7e957872b6619e9a1384`: `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts realpath the kit symlink so the recordings path reaches the repo inside run.js's copied fixture root; cited real output, check motion-probe ENOENT`

The first adds cases without weakening old expectations. The second implements the design's explicit trace requirement. The third repairs the actual copied-fixture ENOENT recorded in the report, and the final unfiltered green run exercises that path. Their sources justify the changes. F1 remains a separate proof defect.

## Nits and operator actions

None.

## 2026-10-17 check.repair

Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`. Head remains `178428cc09ae5c27db4f7e957872b6619e9a1384`, with a clean worktree. Read both initial reviews: A has no Fixes or operator actions. B's only Fix is F1. A's N2 describes the same setup mechanism but does not remove the missing planned criterion-1 outcome. N1 and N3 remain nonblocking and outside this repair's scope.

The existing Playwright spec, fixture server and runner are present. No missing machinery, new live action, production defect, or locked-decision change needs repair by B. No code changes or commits were made, so existing green evidence is retained pending A's corrected proof. No checks rerun or merge verification is claimed.

Evidence read back: `check repair-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/motion-probe-scroll/motion-probe-scroll/implementation/check-repair-scope-1792270073363-44549.log`. The reviewed head is unchanged, and the existing setup and nested case still have F1's gap. Also read back the original successful offset diagnostic cited in F1.

### Handed to A

- F1 — Brief criterion 1, plan AC1: the existing Chromium Playwright runner and helpers can exercise the missing established starting offsets. Correct setup to establish and assert root offsets 0 and 800 before the control measurement, exercise both root and nested FAQ verdicts at those offsets, and rerun the planned smooth proof and unfiltered motion suite after the final test revision. Exception: criterion proof lacks only cases the existing runner/helpers can run, which check.repair explicitly routes to A. Update implementation evidence and run `akrogon verify` on the committed repair head before handoff.

## 2026-10-17 check.review after check.fix

Verdict: ready.
Prior reviewed base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`.
Prior reviewed head: `178428cc09ae5c27db4f7e957872b6619e9a1384`.
Handed-off base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`.
Reviewed repair head: `80e6ca590b3c919e3bbb382a5927915d3a73c836`.

### Repair scope and F1 disposition

Computed `git range-diff 96edc7a12f6df5e56cc28ecaf29257bc13189f80..178428cc09ae5c27db4f7e957872b6619e9a1384 bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7..80e6ca590b3c919e3bbb382a5927915d3a73c836` myself. All three original commits are equivalent after rebase. Only `80e6ca590` is added, changing the spec's scroll setup and nested case. Main's changes were not reviewed as repair. Evidence, read back with `akrogon log`: `check recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/motion-probe-scroll/motion-probe-scroll/implementation/check-recheck-range-1792270360976-637828.log`.

F1 is resolved: `settleScroll` requests the page's smooth scroll, then polls and asserts the exact requested `scrollTop` before `probeClick` measures the control. The root case establishes 0 and 800px. The nested case now establishes both 0 and 800px container offsets before measuring its FAQ. Both retain the true-effect and visible-result assertions. This directly closes the starting-position proof gap without changing the production expressions, fixture bytes, verdict expectations or bounded settles. No repair-introduced blocking defect found.

### Current proof

Read back the following final-spec-revision logs with `akrogon log`:

- `implementation/check-motion-probe-smooth-1792270134037-166772.log`: 7 tests pass, including the updated root and nested offset cases, inert control, js-off sync path and recorded real case.
- `implementation/check-motion-probe-1792270197580-207153.log`: unfiltered 11 tests pass, then real blepsis probe records match Playwright observations on all four non-smooth fixtures.
- `implementation/check-cheap-1792270244910-385741.log`: retained configured checks output from A's reported `verify leaf 80e6ca590b3c919e3bbb382a5927915d3a73c836: green`. No repair changes the runner/configuration, skips a planned test, or follows these runs with another spec/helper change.

The original fail-before evidence still applies to the unchanged production fix. This repair corrects proof setup and adds an offset case, not a production bug repair. No redundant rerun was needed. Worktree is clean. No red merge ending is involved.

### Test-Change and documentation

Added trailer in `80e6ca590`:

`Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts brief criterion 1 starting-position outcome: scrollTo without behavior settles via the page's own smooth scrolling, polled to the requested offset before measuring; nested case now covers container offsets 0 and 800 too; review-B F1`

Accepted: it cites brief criterion 1 and the measured setup defect in F1, and strengthens proof without weakening existing assertions. The three original trailers remain present in the equivalent rebased commits and retain the initial review's accepted sources.

Revisited the owning rendered-variant-review document's motion-probe contract. No documented behavior changed. No AREA.md, index or lesson file is changed by the repair. No new Nits, reusable Nits held by B, or operator actions remain. Earlier F1 is closed.

## 2026-10-18 merge

Attempt: `0c73f366-123f-4065-94a5-4d656aeccd72`.
Built on: `b0e66cb65484284141f937d25f3049ae276601b4`.
Tested top: `630ddf37a77b3de68d0700be5221dc4e7d96f725`.
Recorded members: none. The command already applied the top. B fetched/rebased nothing and made no code changes or commits.

`akrogon verify --attempt 0c73f366-123f-4065-94a5-4d656aeccd72` exited 0: `verify merge 630ddf37a77b3de68d0700be5221dc4e7d96f725: green`. Configured merge verification covers cheap checks, so verify ran the full configured merge command, including the browser and motion suites. Evidence: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/motion-probe-scroll/motion-probe-scroll/implementation/check-verify-1792289125396-1074546.log`, read back with `akrogon log`. No advisory failures or new findings.

Read the completion owner's `ISSUE.md` and its sole leaf brief: instant positioning prevents smooth scrolling from skewing working-control verdicts, inert controls remain inert, the synchronous no-JavaScript path positions instantly, and non-smooth fixtures retain their verdicts. No live fixtures or credentials are required by this leaf. Worktree remains clean.
