# Review B: block-changes

Phase: check.review. Date: 2026-11-14.
Base: `c511720e62c873c68df02e115b58bdf96640d002`.
Reviewed head: `10d79e7a7524eb6fbaf7c683a5469a09fb1cd271`.
Verdict: **nits**. No Fixes or operator actions.

## Scope and contract review

Reviewed the complete base-to-head diff against brief criteria 1–5, design corrections LR2-1/2/3, the plan and implementation report. Read the reference index and area entry points, the unchanged arch-create-ia URL Rule, page-assembly binding producers, finalize collection/hook contract and offer-reservation procedure. No AREA.md changed. No lesson removal or runner/configuration change is present.

The URL Depth wording implements criterion 1 without adding shape or prefix checks. Both resolver and reservation import the shared trailing-slash helper. The writer carries the same rule inline, checks every existing binding in a route group, and distinguishes batch/finalize bindings from two non-null family-member owners. Its refusal identifies routes, sources and data files before writing the map. Updated reservation and finalize instructions describe the implemented behavior. The last-static-build limitation for reservation is preserved as designed.

## Verification evidence

Read these kept logs with `akrogon log`; paths below are relative to this leaf's `implementation/` directory:

| Criteria | Planned command | Current result and log |
|---|---|---|
| 1 | `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts` | 4 pass, 0 fail; `check-proof-c1-c2-1794647998359-1835729.log` |
| 2 | `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` | 17 pass, 0 fail; same log |
| 3 | `bun run test:sb-offer-reservation` | All 6 fixtures pass; `check-proof-c3-1794648000123-1836218.log` |
| 4–5 | `bun test --isolate ./.claude/hooks/tests/page-map-bindings.test.ts` | 5 pass, 0 fail, including the real Astro build refusal; `check-proof-c4-c5-1794648000784-1836287.log` |

The timings ledger records these launches completing successfully after the latest product commit. Tests and their fixture/helper inputs have no later changes. Commands match the plan, and no proof-command correction, skipped case or disabled runner is present.

Read the natural-red evidence in `check-c2-family-resolver-2-1794647718664-1816089.log`, `check-c3-offer-reservation-1794647690716-1812357.log` and `check-c4-c5-page-map-bindings-1794647686680-1812079.log`. The latter shows Astro's original route-conflict warning and successful build, followed by the test failing on exit 0. Read the deliberate-break logs for C2 folding, C3 absent map, C4 same-owner allowance, C5 parity and C1 severity; each reports the intended failing case. The current green runs cover those same cases.

Required check: `check cheap: 0 implementation/check-cheap-1794648023810-1836597.log`, read with `akrogon log`. The verify record `1035f8a6-c9f7-4460-b5f5-aa82f32f6552` names the reviewed head, configured cheap command, base and completed status 0. No required check is red or blocked. No rerun was needed on this unchanged diff.

No grants or covered paid/live launches exist on this leaf. The report's zero covered launches agrees with the local proof/check logs and timings entries. This review launched none.

## Test-Change trailers

In `c511720e62c873c68df02e115b58bdf96640d002..HEAD`, commit `9e90e6e09ed9bac8926d0abb4a986304f39827ba` contains:

> Test-Change: .claude/hooks/tests/family-resolver.test.ts adds the duplicate-route-trailing NEGATIVES entry, the names-both-raw-routes detail assertion and the route-forms-distinct positive case for criterion 2

Accepted: this cites brief criterion 2 and only adds cases/assertions. No prior expectation, regression test or fixture is weakened or removed. Under `src/test-files.ts`, this is the only changed pre-existing test path; the remaining test paths are additions.

## Nits

N1. `.claude/hooks/tests/architecture-url-depth.test.ts:36–43` requires prose phrases such as `non-empty path segments`, `at most 2` and `exempt`. An equivalent rule using “Count nonempty segments, maximum 2; ignore retained live URLs” would fail despite preserving the instruction. This couples the test to editorial choices instead of judging the rule's meaning. Deferred because the current rule is correct and all four tests pass, with no current blocked edit or incorrect audit demonstrated. Evidence that a current approved equivalent rewrite is rejected would promote this to a Fix. The design already permits criterion 1 to be proved by reviewing the rule text.

Recorded N1 as another case in the existing judgment lesson `learnings/history/2026-10-01-discovery-prose-assertions.md` under the registered checkout. Its active LESSONS.md pointer already exists, so no duplicate line or issue was added. Left uncommitted for the operator.
