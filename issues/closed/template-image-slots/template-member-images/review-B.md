# Review B: template-member-images

Date: 2026-10-28. Phase: check.review. Verdict: **ready**.

Base: `7b6f49589c14d0bd3b08a30274b0be27cfe1fddc`.
Reviewed head: `4cf837d6503301554896da84f9c04922f53297dd`.

## Findings

No Fixes, Nits, or operator actions. Reviewed all nine changed files against the brief's eight criteria, binding design, plan, implementation report, and current consumers. No code was changed or committed during review. Initial review was blind.

## Verification

Existing proof was read back with `akrogon log`; no rerun was needed because the reviewed head and proof inputs are unchanged.

| Evidence | Criteria | Result |
|---|---|---|
| E1 | 1–5 | Assignment suite: 27 pass, 0 fail. Checks real-byte hashes, reviewed assignments, missing member without pool fallback, named missing-file CLI failure, reviewed reuse in composition and wired data, pool duplicates in both domains, and custom reuse without a manifest. |
| E2 | 6 | Extraction suite: 2 pass, 0 fail. Real CLI writes each member's exact image and alt, strips `by_page`, and overrides the shared alt. Existing recorded golden and coverage check also pass. |
| E3 | 8 | Spine case: 1 pass, 0 fail. Real assign, extraction, and check run over two members reusing one image with different alt text. Wiring is explicitly simulated, which is outside this criterion's required real stages. |
| E4 | 7 | Read contract images field/rules 4 and 9, validator Gates 3/4, audit findings, and composer Step 3. They accept template `by_page`, scan each member path, and identify non-member keys as shape findings. This is the planned document review, not an automated prose test. |
| E5 | Required checks | Completed `akrogon verify` receipt `0b041a6d-5b30-42e3-bf2e-781380df6be0` names the reviewed head, successful setup, and `cheap` exit 0. Its kept log was read back. |

Kept command evidence (paths relative to this leaf):

```text
check isa-u1-verify: 0 implementation/check-isa-u1-verify-1793156347414-2326652.log
check extract-u2-verify: 0 implementation/check-extract-u2-verify-1793156349639-2327482.log
check spine-bypage-verify: 0 implementation/check-spine-bypage-verify-1793156356199-2327805.log
check cheap: 0 implementation/check-cheap-1793156379637-2328387.log
check review-b-contract-details: 0 implementation/check-review-b-contract-details-1793156479392-2403608.log
check review-b-receipt: 0 implementation/check-review-b-receipt-1793156489574-2417667.log
```

Read back the three baseline red logs and both deliberate-break logs from the plan. The baseline failures exercise ignored `by_page`, unwanted pool fallback, ignored missing bytes, reviewed wired reuse, shared-alt leakage, and the real spine assignment. V1 makes the pool duplicate checks red; V2 makes pool uniqueness/exhaustion red. These are completed behavioral failures, not runner failures.

All test changes are additions in `eb2ffcda62d5b69a0604d4ff8bcdc1827415f923`, before the green proof runs. No existing expectation, fixture, runner configuration, or planned test was deleted, disabled, or filtered by this diff. The focused spine command is the reported T8 proof; it does not replace the required `cheap` receipt. No proof-command correction was needed.

## Test-Change trailers

The only trailers in base..HEAD are in `eb2ffcda62d5b69a0604d4ff8bcdc1827415f923`:

```text
Test-Change: .claude/hooks/tests/image-slot-assignment.test.ts brief done-criteria 1-5 for template-member-images plan
Test-Change: .claude/hooks/tests/extract-template-family-spine.test.ts brief done-criterion 6 for template-member-images plan
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts brief done-criterion 8 for template-member-images plan
```

All three files match `src/test-files.ts`. Each cited source supports the added behavior, and no old assertion was changed.

## Documentation and scope

Opened the changed behavior's contract and the unchanged content-extraction instructions. Manifest binding still supplies template member paths, and shared scalar paths remain inert. No `AREA.md` is changed or deleted.

The reported absence of automatic repair for an omitted member does not violate criterion 2, which requires a missing gap and forbids a pool substitution. A live composer authoring `by_page` remains unproven as the locked design explicitly records. The deterministic consumers and required spine stages are proven. Neither limitation creates an additional requirement for this review.
