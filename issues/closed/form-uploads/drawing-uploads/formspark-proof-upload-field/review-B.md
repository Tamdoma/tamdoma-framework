# Review B

Date: 2026-10-15
Phase: check.review
Base: 28d1f011c533ef9cd30bf86c6ecb561652dc11db
Reviewed head: efb654cb7efd57fe2f6f46929003f6652df19ec3
Verdict: ready

## Findings

No Fixes, Nits, or operator actions.

The complete diff matches plan D1–D4 and brief criteria 1–3. The optional expectation gates strict equality against the matching form row. Missing and different values fail with the key, expected name and written value. Expectations without the new member retain their existing behavior. CASES, seeding, pooling, dispatch and existing tests are unchanged.

## Evidence

- Read brief.md, design.md, plan.md, implementation/report.md, ponytail.md and the lesson rule. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. Reviewed independently without reading review-A.md.
- Traced CaseSpec.expect_forms through readFormKeys to verifyFormKeys and verdictCase. The new expectation uses the existing proof path without another dispatch or seed mechanism.
- Inspected implementation/check-formspark-proof-upload-field-criteria-1792097300703-1944317.log: the missing-field assertion failed before the implementation (expected false, received true).
- Inspected implementation/check-formspark-proof-upload-field-criteria-1792097364665-2086417.log: the planned command, `akrogon run-check --name formspark-proof-upload-field-criteria -- bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`, passed all 24 tests and 63 assertions on the reviewed implementation. This covers a matching field, an absent field and a different field. There are 22 unchanged tests plus two additions, rather than the report's incidental count of 23 pre-existing tests.
- Reviewed the recorded `akrogon verify` green result on the exact head and its implementation/check-cheap-1792097399117-2100687.log. No planned test or runner configuration is skipped, filtered, disabled or changed. The criterion run follows the final test and implementation changes. No missing evidence or specific concern requires a rerun.
- `git diff --check 28d1f011c533ef9cd30bf86c6ecb561652dc11db...HEAD` passed. Worktree is clean.
- Opened docs/reference-index.md, .claude/workflow/AREA.md, the runner header and .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md, including its form-keys publication contract. No documented behavior changed. No AREA.md or index changes occur in the diff.

## Test-Change trailers

`a4937af2e3809cdc1d28a5ccfa3dc1d8b6f3f859`:

> Test-Change: .claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts brief done-criteria 1-2: prove the new attachment-field check on a passing row and on absent/different rows before the helper learns it

Accepted. The path matches src/test-files.ts's `.test.` basename rule, the cited criteria require these outcomes, and the commit adds two cases without changing existing expectations or fixtures. The recorded deliberate break and passing run prove the new check's behavior.

## Merge attempt ad5f1814-49d0-412f-a470-7bfc122c73a5

Built on: 28d1f011c533ef9cd30bf86c6ecb561652dc11db
Tested head: efb654cb7efd57fe2f6f46929003f6652df19ec3
Members: none. No rebase or code changes by the merge seat.

First `akrogon verify --attempt ad5f1814-49d0-412f-a470-7bfc122c73a5` exited 1. Run ed32963c-4d16-4e1d-8fe6-c24fe7f2d1da; failing verify check run 93e74fcf-cdcf-4cc9-83d4-8a1cd5989926. Log: implementation/check-verify-1792097642080-2666349.log.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failure: hooks:selftest's `recorded skill source replays in a fresh shallow checkout without the source commit` timed out after 30000ms (30660.12ms elapsed). The `git clone --no-local --no-tags --depth 1` assertion at .claude/hooks/tests/check-shape-inline-trace.test.ts:238 received null instead of exit 0. Summary: 3702 pass, 1 fail. framework:verify:fast and framework:verify exited 1.

Cause judgment: no plausible cause in this leaf's two-file diff. The timed-out shallow-clone test and its checker, receipts and helpers are unchanged; the added optional Formspark expectation is not used by it. Retrying the identical full verification once on the unchanged head as required. Retry output: implementation/merge-verify-retry.log.

Completion context gathered: form-uploads/EPIC.md, drawing-uploads/ISSUE.md and every current leaf brief under that epic. Other drawing-upload leaves remain open, so this leaf alone does not complete the issue or epic.

Retry result: green, exit 0 on unchanged head efb654cb7efd57fe2f6f46929003f6652df19ec3. Verify check run c279d305-2bef-4bed-a6e5-7b9d11961263. Logs: implementation/merge-verify-retry.log and implementation/check-verify-1792098069299-3607990.log. The original timeout is classified inconsistent, retaining both runs' evidence. All configured merge verification passed on the retry.

`akrogon phase formspark-proof-upload-field merged --slot B --check --attempt ad5f1814-49d0-412f-a470-7bfc122c73a5` returned `ok` for the tested head. No code or test changes were made at merge.
