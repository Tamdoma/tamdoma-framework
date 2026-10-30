# Review B: copy-repair-directions

Date: 2026-10-30. Phase: check.review. Verdict: **ready**.

Base: `37a3263d573c5cbb693b703eefd9892b7b9eb0c7`.
Reviewed head: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`.

Reviewed the whole four-file diff against brief criteria C1–C3, design exclusions and plan D1–D6. Initial review was independent of slot A. No Fixes, Nits, unresolved questions or operator actions.

## Criteria and live contracts

- C1: `isCopyVerdictPage` permits an omitted direction but rejects a present non-string. `routeCopyVerdict` derives affected members using the existing evidence/site routing, then rejects missing or whitespace-only directions with the page id. Read-only peers need none. The tests invoke the real verifier main, not a mock, and cover rejection, acceptance and the peer exemption.
- C2: each routed member's raw direction is appended to that member's existing passage detail. The findings-to-envelope mapper preserves the item string. Existing page buckets retain one repair per page. Tests check both pages' own directions, exclusion of the other direction, colliding passages and inner quotation marks.
- C3: read the full verify procedure, shared copy rule and paragraphs repair instructions. The Verdict step requires distinct structures and avoided shapes against current passages. The writer follows its page direction in the site's own voice. The rerun instruction describes invalid-direction rejection. No additional copy-rule definition was introduced by this diff.

Routing throws before the later brief-writing loop, whose existing `verdict !== 'halt'` condition prevents writes. The emitter's halt path produces no envelope. This also holds when an earlier finding populated buckets before a later finding rejects. Cycle/recheck scope, repair bounds and operator decisions remain the sibling leaf's excluded work. No AREA.md or index changed.

## Verification evidence

Read the kept logs with `akrogon log`. Paths below are relative to this leaf.

- `check direction-criterion-tests-red: 1 implementation/check-direction-criterion-tests-red-1793322660384-3544180.log`: both new tests fail before product code, on accepted missing direction and absent item direction.
- `check v1-direction-on-peers: 1 implementation/check-v1-direction-on-peers-1793322676738-3544552.log`: the deliberate overbroad requirement rejects `peer-9/q1`.
- `check v2-empty-only-direction: 1 implementation/check-v2-empty-only-direction-1793322686161-3544754.log`: whitespace is wrongly accepted by the deliberate break.
- `check v3-wrong-member-direction: 1 implementation/check-v3-wrong-member-direction-1793322694252-3544909.log`: the combined wrong-member/JSON-quoting break fails the verbatim assertion. The first assertion stops this run before the second page assertion, so the log alone does not isolate the wrong-member break. The final test explicitly checks each page's own direction and excludes the other's.
- `check v4-reject-without-page: 1 implementation/check-v4-reject-without-page-1793322701367-3545126.log`: removing the page id fails its assertion.
- `check satellite-content-suite-rerun: 0 implementation/check-satellite-content-suite-rerun-1793322811714-3548666.log`: planned `bun run test:satellite-content`, 512 pass / 0 fail, including both direction cases and the corrected existing routing fixture. This run follows the latest test change, commit `ce988010e`. No subsequent code, helper, fixture, runner or test changes are present.
- `check doc-direction-contract-v2: 0 implementation/check-doc-direction-contract-v2-1793322841487-3550549.log`: corrected observation finds the JSON example and writer instruction. Accepted the report's proof-command correction: the old pattern expected an unquoted JSON key, while the replacement observes the same two files without dropping a test or case. Inspected base versions, which lack the new direction patterns. Prose meaning was judged directly above, not inferred from grep.
- `akrogon verify` receipt `570eaf39-e327-465e-a70b-bb519cd491b2`: completed leaf run on the reviewed head, setup 0 and cheap exit 0. Read `implementation/check-cheap-1793322861369-3550684.log`. No planned test or runner was skipped, filtered or disabled by this diff.
- `check review-b-receipt: 0 implementation/check-review-b-receipt-1793322989688-3605402.log`: retained receipt lookup, live envelope mapping and fixture call path, clean worktree and clean `git diff --check`.

Reused completed final-head proofs. No test rerun was needed because no product change, missing criterion evidence or unresolved concern remained.

## Test-Change trailers

The only changed test path matches `src/test-files.ts` through its `test` segment and `.test.ts` basename. Listed all trailers in base..HEAD:

1. `e782e17bf`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts copy-repair-directions plan.synthesis — new criterion tests for the verdict direction contract (acceptance, verbatim item copy, rejections); committed red before product code`
   Accepted: adds criterion tests before implementation. It changes no existing assertion or expected output.
2. `ce988010e`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts implement correction — routed members of the routing test's verdict now carry direction per brief criterion 1; peer members unchanged, no expectation changed`
   Accepted against brief C1: the old routed-member input becomes invalid under the requested contract. Only those input members gain directions. Existing assertions remain, and the peer still has no direction.

No trailer is required for `22cc522ca`, which changes product and instructions only.

## Limits and disposition

Real judge direction quality and writer compliance remain unproven, as the locked design permits and the implementation report states. No live or paid action was needed. No reusable Nit or lesson was identified.

Ready for merge, subject to the command's aggregate initial-review result.
