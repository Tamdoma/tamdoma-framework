# Review B: part-label-headings

Date: 2026-10-29. Phase: check.review. Verdict: **ready**.

Base: `fb8c73e5381aafa14300934cff2084d754c8732b`.
Reviewed head: `05f8a91bbf89581e0921f22348b4a156083a83d3`.
Reviewed tree: `676426cf45c1b4dbdacde8bde0a0aaa2dba67e61`.

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole initial diff independently against the brief, binding design, plan, implementation report, standing design, and live consumers. No peer review was read and no code was changed.

- F1: The shared normalization drops one leading article and one terminal `s` per word on both sides. Its only consumers are the label set and heading comparison in the part-label loop. Findings retain heading text and body line. Reader headings containing a label remain distinct.
- F2: `assertMethodologyNote` now reads non-heading inline content from the parsed body. The token walk excludes ATX and setext headings. Exact case-sensitive label matching, the refusal name, provider-review exemption, and verify's review routing remain intact. The planned boundary tests exercise the actual `runReviewPageChecks` implementation.
- F3: Ranked-list detection remains unchanged. Renamed fixture headings still end in “ranked list” and reach the real assembly/audit path. Existing assertions remain unchanged. `PART_LABELS` and all kind files are unchanged, as required.

Documentation checked: the write-satellite-content skill and quickref, topn_list/comparison/question_detail kind instructions, and repair-review/repair-paragraphs instructions. Their reader-heading and label-in-prose requirements agree with the change. No documented behavior changed. No `AREA.md`, index, or lesson file is changed by this diff.

Inspection evidence, read back with `akrogon log`:

```text
check review-b-context: 0 implementation/check-review-b-context-1793274123141-68777.log
check review-b-diff: 0 implementation/check-review-b-diff-1793274131174-73887.log
check review-b-final-inspection: 0 implementation/check-review-b-final-inspection-1793274188976-91747.log
check review-b-receipt: 0 implementation/check-review-b-receipt-1793274194961-96422.log
```

All relative log paths here resolve under this leaf folder.

## Verification

Read the kept logs with `akrogon log`, including the base failures and deliberate-break failures. No planned test or runner configuration was skipped, disabled, or changed. The direct `bun test --isolate` invocations use the configured runner semantics. The full content-suite invocation is exactly the command behind `test:satellite-content`; the focused invocations select the planned cases. No proof-command correction was needed.

| Criterion | Evidence | Judgment |
| --- | --- | --- |
| C1: article-less/singular headings refuse and name each heading | `check c1-question-detail-label-headings: 1 implementation/check-c1-question-detail-label-headings-1793273683416-3933051.log`; `check c1-final: 0 implementation/check-c1-final-1793274000470-4180838.log` | Base assembled the three prohibited headings. Final run passes all four selected cases, including The Verdict and reader-heading acceptance. |
| C2: reader headings assemble and ranked-list detection works | Same final assembly run; `check c2-final: 0 implementation/check-c2-final-1793273907169-4079558.log`; `check c2-reader-headings-violation: 1 implementation/check-c2-reader-headings-violation-1793273703044-3954850.log` | Actual assembly accepts the two requested headings. Ten detector tests pass. The deliberate overmatching break refuses Phoenix clinics ranked list and turns its assembly test red. |
| C3: prose label suffices without methodology, heading-only/absent label refuses | `check c3-label-in-prose-no-methodology: 1 implementation/check-c3-label-in-prose-no-methodology-1793273708575-3963564.log`; `check c3-heading-only-violation: 1 implementation/check-c3-heading-only-violation-1793273727346-3987438.log`; `check c3-final: 0 implementation/check-c3-final-1793274000819-4181090.log` | Base rejects both prose-only cases. Final ten cases pass, including both kinds, ATX/setext exclusion, absent expected label, and case sensitivity. Removing heading exclusion makes the negative tests fail. |
| C4: kind instructions and PART_LABELS agree | `check c4-final: 0 implementation/check-c4-final-1793273906991-4079480.log` | Twenty instruction tests pass, including the existing agreement check that reads the actual sources. |

Supporting evidence:

```text
check suite-satellite-content-3: 0 implementation/check-suite-satellite-content-3-1793273990415-4147742.log
check consequence-e2e-runner: 0 implementation/check-consequence-e2e-runner-1793274037815-9625.log
check consequence-voice-spine: 0 implementation/check-consequence-voice-spine-1793274015848-4185262.log
check cheap: 0 implementation/check-cheap-1793274070744-32982.log
```

The complete content suite passes 476 tests, the real one-client-link pipeline passes its test, and the recorded voice spine passes 186 tests. Earlier content-suite reds are caused by the newly prohibited fixture headings and are resolved by the cited fixture changes. Their logs were read to validate those changes.

Proof freshness: the full content-suite green and focused C1/C3 greens follow the last assembly-test fixture correction. C2's detector and C4's agreement inputs have not changed since their green runs. The later `05f8a91bbf` commit only adds commit-message citations and has no tree diff against `9a669ee549`; the report's earlier head therefore has identical product, tests, helpers, and fixtures.

`akrogon verify` during this review exited 0 and printed:

```text
reuse receipt 52f4f349-8178-4eed-b6c6-628cbc5e4dab tree=676426cf45c1b4dbdacde8bde0a0aaa2dba67e61
```

The saved receipt records setup exit 0 and configured cheap check exit 0. The command accepted it for the reviewed tree. No unnecessary suite rerun or merge-check run was performed. No live, paid, credential, or fixture-cleanup operation was required.

## Test-Change trailers

Listed from `fb8c73e5381aafa14300934cff2084d754c8732b..HEAD`; path classification was checked against installed `src/test-files.ts`.

| Commit | Trailer path and cited source/reason | Judgment |
| --- | --- | --- |
| `f6005e69d7` | `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts` adds article-less/singular refusal and reader-heading assembly, no existing expectation change. | C1/C2 justify the additions. |
| `f6005e69d7` | `Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` adds prose-label and heading-only cases. | C3 justifies the additions. |
| `f6005e69d7` | `Test-Change: .claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` adds the Phoenix-clinics and How-we-ranked pins. | C2 justifies the additions. |
| `8fd0602620` | `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-generic.md, body-home-client.md, body-review.md, body-topn.md, body-topn-client.md` renames label-equal headings because the real runner assembles them. | Plan D5 and the runner's real assembly use justify this batch. No expectation changes. The later metadata commit supplies each full path. |
| `a181bdbc65` | `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts` changes rankedBody's default to Our ranked list, citing the first content-suite red. | Accepted. The saved log shows five ranked-list cases stopped early by part_label_heading. The new heading preserves their existing detection assertions. |
| `9a669ee549` | `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts` changes two remaining inline Ranked list headings, citing the second content-suite red. | Accepted. That log shows those exact cases stopped by part_label_heading. The expected ranked-list failures stay unchanged and pass in the subsequent complete suite. |
| `05f8a91bbf` | `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-generic.md` renames next steps under the C1 fold. | Accepted, same real assembly consequence. |
| `05f8a91bbf` | `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-home-client.md` cites the same heading rename and reason. | Accepted, same real assembly consequence. |
| `05f8a91bbf` | `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-review.md` cites the same heading rename and reason. | Accepted, same real assembly consequence. |
| `05f8a91bbf` | `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md` renames ranked-list and next steps, preserving detector acceptance. | Accepted, same real assembly consequence and unchanged ranked-list consumer. |
| `05f8a91bbf` | `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md` cites the same two renames and reason. | Accepted, same real assembly consequence and unchanged ranked-list consumer. |

The first and second suite-red logs supporting the fixture corrections are `implementation/check-suite-satellite-content-1793273923752-4079733.log` and `implementation/check-suite-satellite-content-2-1793273958461-4098941.log`, both read with `akrogon log`. No existing assertion or regression case was removed.

## Verdict

Ready. All four criteria have current, relevant evidence. No reusable Nit remains to record as a lesson.
