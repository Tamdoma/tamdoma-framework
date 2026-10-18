# Slot B review

Date: 2026-10-18
Base: `975f25d9c747f3dc9dacfeaf6d582ffc51879960`
Reviewed head: `ae5e227d0d481b42bb5bdd4108458a03e6f90437`
Verdict: **fix**

## Findings

### F1 — C3 has no proof that repaired update bodies pass

`test/verify-network.test.ts:831-915` exercises added children for both hub kinds, but ends after inspecting the repair briefs. It never repairs either body or reruns verification. The separate C2 test proves a clean topic_hub outside an update, not a repaired topic_cluster during an update. Brief done-criterion 3 explicitly requires the repaired body to pass for both kinds. Consequently an update repair that remains flagged has no acceptance check. Extend the existing update case through repaired bodies, current evidence/manifest hashes and a verify rerun, asserting the parent findings clear for both kinds. Existing fixture helpers and `runVerify` suffice. This is a missing case for A, not missing proof machinery.

Evidence: `check hub-verify: 0 implementation/check-hub-verify-1792336701275-149708.log` (43 pass). The passing test stops at the child-list assertions, as shown in `check review-b-lines: 0 implementation/check-review-b-lines-1792336764395-250732.log`.

### F2 — The output-root regression test passes while verification rejects its input

`.claude/hooks/tests/deliverable-verification.test.ts:208-224` declares `site-1/home` in log facts but supplies no dispatched `work.items` in the handoff. The live evaluator reports `units must list exactly the dispatched unit ids; extra unit ids: site-1/home`. This goes into `unknown`, while the test checks only `result.failed`, which is empty. Thus the new test passes without checking the relative-output obligation at all.

The realistic source is the replay worker's output-dir-relative unit log described in the implementation report for `78be8662a`. The test intended to guard that live fix currently accepts a rejected log, leaving that actual regression unguarded. Supply matching dispatched units, assert successful verification including no unknowns and the resolved obligation, and show fail-before/pass-after for the production fix. This meets the review rule that a realistic bug fix needs a test that catches it.

Evidence: `check review-b-hook-tests-isolated: 0 implementation/check-review-b-hook-tests-isolated-1792336737318-193264.log` prints the verification failure immediately before marking this test passed. Source trace: `check review-b-test-details: 0 implementation/check-review-b-test-details-1792336739373-208821.log`; `collectObligations` errors populate `unknown`, not `failed`.

### F3 — The parent-subroutine regression test does not declare a batch parent

`.claude/hooks/tests/validate-log-route.test.ts:102-107` writes top-level `parent: dev-parent-skill`, whereas the changed validator calls `batchParentFromContent`, which reads `batch.parent`. Its new case at lines 339-344 only asserts absence of one error string, without asserting the Write is allowed. It also reuses facts naming `dev-test-skill` for the `dev-batch-skill` dispatch. The fixture therefore never exercises the parent lookup the fix adds, and a refusal at an earlier validation gate still passes the assertion.

The realistic source is `write-satellite-batch` planning its injected parent's subroutines during the recorded replay, the reported reason for `65e582b0e`. That production fix has no functioning regression test for its parent allowance. Use a valid batch declaration and matching log facts, assert an allowed Write, and show this case red without the parent allowance and green with it. This is the realistic-fix test gap rule, not an extra edge case.

Evidence: `check review-b-lines: 0 implementation/check-review-b-lines-1792336764395-250732.log`; `check review-b-contracts: 2 implementation/check-review-b-contracts-1792336712127-169020.log` captured the parser implementation. That inspection command's exit 2 came from searching a nonexistent documentation filename, not from a product check.

## Verification and scope

- `check hub-briefs: 0 implementation/check-hub-briefs-1792336699838-148435.log`: 30 pass, current head, setup under the install lock.
- `check hub-verify: 0 implementation/check-hub-verify-1792336701275-149708.log`: 43 pass, current head.
- `check review-b-hook-tests-isolated: 0 implementation/check-review-b-hook-tests-isolated-1792336737318-193264.log`: 50 pass with the documented hook runner's `--isolate` mode. Green execution does not resolve F2/F3.
- Initial combined hook execution omitted the documented `--isolate` and produced two registry-contamination failures. Exact retry reproduced them: `check review-b-hook-tests: 1 implementation/check-review-b-hook-tests-1792336715018-166976.log` and `check review-b-hook-tests-retry: 1 implementation/check-review-b-hook-tests-retry-1792336736172-190803.log`. Both whole-skill cases pass with isolation. This is an invalid ad-hoc runner invocation, not a leaf defect. `akrogon verify --known-red` returned exit 0 by reusing receipt `ef100235-2aaa-4642-804a-cf9d00b91bb1`, tree `4018fba23bc31e1b0bdbfe423d4e8794e04da76f`. It did not run a base comparison for these ad-hoc failures, and I do not claim known-red clearance for them.
- Read the required cheap log through `akrogon log`: `check cheap: 0 implementation/check-cheap-1792329813344-919700.log`. The configured cheap command does not run the hub test files, contrary to the report's statement that it reran C1-C3. The current targeted runs above supply that missing run evidence.
- C4 remains incomplete as a full replay. The implementation report records operator acceptance of the incomplete evidence on 2026-10-18. I retain that recorded exception and do not request another replay. Read back `implementation/check-live-replay-12-1792332139427-943759.log`: content-finalize rejects missing `generation` fields. No successful full replay is claimed here.
- Reviewed the full source diff, additional replay/checker changes, renderer source/version/frozen artifact changes, schema, writer templates and repair-doc mirrors. Shared sitemap derivation is used by prep and repair. The hub check runs independently of stale hashes. No AREA.md changed. No lesson removal is present. No debate artifacts exist or are required (`debate: no`). No peer review read.
- Opened unchanged `write-satellite-content/SKILL.md`, `subroutines/phases/verify.md`, area/index entry points, handoff schema and skill-shape contract. The template and repair behavior changes are documented in the affected subroutines. No additional documentation defect found.
- Worktree clean and reviewed head unchanged at the end. No code edited or committed.

## Test-Change trailers in target..HEAD

Target is `origin/main`, merge-base equal to the base above. Path rule read from installed akrogon's `src/test-files.ts`.

- `061514c55`: `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts check-hub-briefs-1792310598459-1557733.log: hub brief children field absent (expected undefined)` and `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts check-hub-verify-1792310600691-1561760.log: no hub_child_link_missing repair entry emitted`. New cases and fixture support implement C1-C3. No old assertion removed. F1 limits C3 coverage.
- `78be8662a`: `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts new case proves output_dir-relative unit log outputs resolve; no existing expectation changed`. Addition only, but its proof claim is false for F2.
- `65e582b0e`: `Test-Change: .claude/hooks/tests/validate-log-route.test.ts new case proves a batch skill's local_plans accepts batch.parent subroutine ids; no existing expectation changed`. Addition only, but its proof claim is false for F3.
- `ff9edd063`: `Test-Change: .claude/hooks/tests/satellite-live-replay-batch-phase.test.ts in-flight expectation updated to serial slot launches ([1,1,1,1,1,1]) after dispatch binding required the session lease held through PostToolUse`. The report and live-replay-7 dispatch failure identify the real launch/binding source. The changed expectations match the serial launch implementation and current isolated tests pass.
- `ae5e227d0`: `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json new frozen expectation set recorded by freeze-renderer.ts for renderer 1.7.1 after the narrow-width header wrap fix`. A new versioned expectation file accompanies the new frozen renderer and CSS fix. No earlier version's expectation was changed.

## Operator actions

None.
