# Review B — check.review — 2026-10-14

Base: `1394befa26da21553cddc7afcb442d2e1e407324`.
Reviewed head: `89c9409374e86d2cd46a2b477e418c6cc7ebae36`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/browser-lane-pool`.

Initial blind review of the complete leaf diff: one commit, one test runner, 10 additions / 3 deletions. Read brief, design, plan, implementation report and relevant docs/contracts. `debate: no`; no B position/rebuttal artifacts or earlier B review. No peer review read. No code edits, commits or push.

## Findings and criteria

No implementation defect or Nit found. Final verdict awaits the required configured verification below.

- **C1 — Site-nav fixed browser count and passing lane.** The existing capture stage runs all ten sites through one `launchIsolatedBrowser`, with per-site capture contexts and actual successful-launch stats. Stage 7 runs all sites through one caller-owned Playwright browser, retaining fresh contexts and per-site servers. The change moves the assertion after the entire stage and instruments the real `chromium.launch` boundary supplied to `launchTestBrowser`. The owner helper delegates to that method while preserving browser-owner environment tags. The wrapper forwards options, return value and failures. It does not mock the launch. Normal path remains one browser per stage, two successful browser launches total. No pool value is raised and no new concurrency input is introduced.
- **C2 — Other fixed lane values and proofs.** `review-variants.mjs` retains `SELF_TEST_CONCURRENCY = 4`, one shared in-process browser, the separate spawned CLI integration case and the serial missing-browser proof. `variant-review-shared-browser.test.ts` distinguishes launch attempts: two in-process attempts include the intentional missing-browser failure, plus one spawned launch. EmDash's Playwright config retains `workers: 1`. None of these surfaces changes in the diff. Current-head green verify output includes variant-review's 22 cases, both shared-browser tests, all 15 EmDash E2E tests and the full site-nav case.
- **C3 — Required configured check.** The current repository configuration requires full `verify`, replacing the plan's historical `test_changed` / `cheap` check names. The implementation's final green suite retry log begins directly with verify output, omitting the configured setup prefix. It proves its individual outcomes but is not used as the sole proof of the printed configured command. B launched that exact command from the leaf worktree to close the evidence gap.

The deliberate-break evidence exercises the real boundary: `check-site-nav-break-base-1791978912106-3112527.log` is 1 pass despite the added second browser; `check-site-nav-break-d3-1791979019657-3565405.log:15` fails specifically with `ASSERT browser.pw_launches: launches=2`. The outer test's missing-result error follows that intended child assertion and is not the cause claimed for the red. The break was removed and `check-site-nav-green-1791979117882-3817950.log` is 1 pass / 157 assertions in 91.90 s. All existing consumer assertions and negative scenarios remain. The old proof code and its helpers are unchanged between the original base and current base, verified by a path-scoped git diff. The current-head full run additionally passes site-nav in 101.13 s.

The choice of one browser requires no measurement justifying a value above one. The report records 91.90 s for the chosen value and cites the prerequisite leaf's 109 s versus 156 s comparison. These observations support retaining the smaller fixed value, not a controlled performance claim from this instrumentation-only diff.

## Implementation evidence inspected

Logs are under `implementation/`.

- `check-variant-review-1791982785422-454055.log`: 22 cases pass.
- `check-variant-review-shared-1791982831905-593836.log`: 2 pass / 0 fail.
- `check-emdash-kit-e2e-1791982895180-716906.log`: 15 pass.
- `check-verify-1791989156232-2055503.log`: earlier fresh-copy full run exited 1 on an EmDash unnamed hook timeout, outside this single-file diff.
- `check-verify-1791989748944-3820672.log`: fresh-copy suite retry exited 0; independently confirmed admitted run `c2242464-04ac-4089-8834-c5dbadf1b88d` in `issues/timings.jsonl`, duration 554984 ms. Its scope/command-prefix limitation is addressed by B's required run rather than a base-defect claim.

B's required command, run `9e27a825-2213-4bb9-833d-054c12e770ec`:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Terminal result and verdict will be appended after completion. No merge_checks invocation.

## Test-Change trailer

Commit `89c9409374e86d2cd46a2b477e418c6cc7ebae36`:

```text
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts browser-lane-pool D3: the launch count proved call sites, not launches (deliberate second launch stayed green on 287d22b1d); no existing expectation changed, value stays 1
```

Accepted against plan D3 and the deliberate-break outputs. The file matches akrogon's test-path rule through its `test/` directory. No test case, expectation, timeout, isolation proof, screenshot assertion or diagnostic condition is weakened.

## Documentation and scope

Opened reference index, skills area, `.claude/guides/testing.md`, the rendering skill's input contract, browser-owner's launch contract and the site-nav consumer test. No documented behavior changed. No AREA.md or lesson removal occurs. Worktree clean and `git diff --check` passes. No reusable Nit to record.

## Final verification and verdict

Verdict: **ready**. No Fixes, Nits or operator actions.

The exact configured command above completed in the leaf worktree with exit 0. Run `9e27a825-2213-4bb9-833d-054c12e770ec`, terminal time `2026-10-14T15:09:28.161Z`, duration 712191 ms, retained log `implementation/check-verify-1791990568159-434222.log`. The saved log begins with the configured Bun install, and schema-version proof records the expected base `1394befa2` and reviewed head `89c940937`. Cheap passed, selftest passed 3763 tests, variant-review passed 22 cases, both shared-browser tests passed, EmDash E2E passed 15 tests, and the unchanged site-nav consumer passed in 103.36 s. Final core lane completed in 510.37 s. No failing unit appears in this current configured run. Earlier implementation-run failures are superseded by complete current-head required-check proof, with no base-defect claim or old comparison record used.

Requested destination: merge with B’s ready verdict. Actual phase result follows.

Phase result: `akrogon phase browser-lane-pool merge --slot B --verdict ready` exited 0 and printed `moved merge`. No push attempted.

## Merge pass, 2026-10-14

Attempt: 95b183de-e28f-4b6e-8a12-83e51bb9c37f. Applied top: 71c55531f83ff5499e2e499534466569f0e8c032. Batch base / refreshed AKROGON_BASE: cd7d4116e0314417935b576edfc484401bacc616. No carried members. HEAD matches the supplied top, worktree clean. No fetch, rebase, code edit or commit. Read current config, leaf plan/report/reviews/brief, reference index, skills area and testing guide. The stack diff retains only the reviewed launch-count instrumentation.

Filtered checks: skip checks.verify because merge_covers names verify, run merge_checks.verify once using the exact configured command above. Merge run: 0769f1e8-05d3-4915-b72a-dbf75b9e294c. Terminal result follows. No advisory checks configured.

Completion context gathered: all nine leaf briefs under test-cost, browser-cost/ISSUE.md, always-floor/ISSUE.md and test-cost/EPIC.md. All other leaves are merged.

Merge verification completed: exact configured verify command exited 0, duration 641261 ms, run 0769f1e8-05d3-4915-b72a-dbf75b9e294c, terminal 2026-10-14T15:22:28.295Z. Saved log: implementation/check-verify-1791991348295-2818280.log. Fast and core stages exited 0. Site-nav passed. Variant parity's printed opacity failures are deliberate fail-end-state fixtures, explicitly accepted as expected failures by its self-test. No actual red check, comparison waiver or advisory failure. HEAD remains the supplied top and worktree is clean.

Phase results: merged --check under the supplied attempt exited 0, printed ok. Final merged call exited 0, printed moved merged, epic complete test-cost, and deployed cd7d4116e031..71c55531f83f. HEAD and origin/main both equal 71c55531f83ff5499e2e499534466569f0e8c032. Worktree remains clean. The completion owner folder moved to issues/closed/test-cost. No rebase, restack, repair or rerun was needed.
