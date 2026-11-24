# Slot B review

Base `154753429cf354fa53942aaa148d3b4a61d27287`  
Reviewed head `917d2fc02da5551be8092cff2fca53064a0e9682`  
Verdict `fix`

## Fixes

- **F1. Exercise the exact entity string in brief criterion 1.** The shipped `pass-inline-html` fixture replaces `Tom &amp; Jerry` with `Tom &amp; Jerry show` in its data and HTML. The extra word takes the case above the prose floor and removes coverage for the required short value. A scratch copy used the exact value in a typed field and the exact rendered text. The existing fixture runner passed with the reviewed code and reported three missing paragraphs with the base extractors. Keep the exact value in the committed fixture and record its fail-before/pass-after. Evidence in `implementation/check-review-b-current-fixture-reds-1795346369691-2162907.log`.
- **F2. Make the proof detect loss of the literal less-than sign.** Brief criterion 2 and the design require that `Arrives in < 5 minutes` survive conversion and match its rendered text. In a scratch copy I stripped only `<` from the typed extraction result at `data-extractor.ts:352`; the committed fixture still passed. `coverage-core.ts:58` retries on a word stream that discards the operator. The head's shared extractor preserves the exact text on both sides, so the gap is in the proof. Add an assertion for the extracted literal at the existing boundary and show it fails when the operator is lost. Evidence in `implementation/check-review-b-literal-data-mutation-1795346321655-2160592.log` and `implementation/check-review-b-literal-roundtrip-1795346392323-2163991.log`.

## Verification

- The render suite recorded 29 passes and the mockup suite recorded 44 in `implementation/check-render-fixtures-c3-1795346137386-2123521.log` and `implementation/check-mockup-fixtures-c3-1795346139425-2123929.log`. The planned commands ran with the final fixture contents. Neither suite nor its configuration was filtered or changed. The scoped run for the shipped fixture passed in `implementation/check-pass-inline-html-c1-c2-v2-1795346111612-2115733.log` and the shipped fixture reported three misses with old code in `implementation/check-pass-inline-html-red-on-oldcode-1795346126636-2122608.log`.
- Criterion 3 holds. Both paths call the shared export, and data conversion follows splitting. Moving conversion before splitting in a scratch copy caused the current fixture to fail with one missing paragraph in `implementation/check-review-b-current-fixture-reds-1795346369691-2162907.log`.
- The configured `cheap` check passed in `implementation/check-cheap-1795346163995-2124188.log`. The `akrogon verify` receipt for `d3b4345108` and reviewed head share tree `568a74dfa6abe9bb94305f6fe53ace0f1f71814d`. The final commit adds a trailer and changes no files.
- The render coverage index describes the shared conversion and its order. The linked test-verify route subroutine's command and reporting contract still fit the implementation. No `AREA.md` changed.
- No grants or paid or live launches. Kept check logs matched timing completion records at audit.

## Test-Change trailers

Both trailer paths match the `src/test-files.ts` fixture path rule. The files were introduced by this leaf and their two edits in `617159585f` are cited.

- `617159585f` cites brief criterion 1 for `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-inline-html/project/src/data/pages/home.json`. The initial post-change run recorded one skipped paragraph, supporting the reason to move the case above the floor or use a typed value. The lengthened case loses the exact brief input as recorded in F1.
- `917d2fc02d` cites brief criterion 1 and `617159585f` for `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-inline-html/project/dist/index.html`. The HTML change mirrors the corresponding data string so the fixture still represents its build. F1 applies to both files.

## 2026-11-22 check.repair

Both initial reviews cover `917d2fc02da5551be8092cff2fca53064a0e9682`. Slot A recorded no fixes. Both slot B findings concern test evidence and can be resolved with the existing runner or product helpers.

### Handed to A

- **F1 (brief criterion 1, fixture correction).** Use the exact `Tom &amp; Jerry` as typed copy and render that same text in `pass-inline-html`. The existing `verify-fixtures.ts` runner passed the scratch variant on head and reported three misses on the base extractors in `implementation/check-review-b-current-fixture-reds-1795346369691-2162907.log`. Record fail-before/pass-after for the committed case.
- **F2 (brief criterion 2, missing proof assertion).** Use the existing `runCoverage` result and the `pass-inline-html` fixture to check the report contains a `MATCHED` paragraph with text `Arrives in < 5 minutes`. Show the check fails when the data-side extraction drops only `<`, the mutation that still passed the route-level checks in `implementation/check-review-b-literal-data-mutation-1795346321655-2160592.log`.

## 2026-11-22 re-check after check.fix

Base `154753429cf354fa53942aaa148d3b4a61d27287`  
Repair diff `917d2fc02da5551be8092cff2fca53064a0e9682..9c9a9f63d7109ee40fedd2ba5fa72f1d278fcd01`  
Verdict `ready`

- **F1 closed.** `065ad20a99` puts the exact `Tom &amp; Jerry` in typed copy and renders the same text. I ran the final committed fixture and runner with the repaired extractors and then with both base extractors in a scratch copy. It passed on the repair and reported three missing paragraphs on base. Evidence in `implementation/check-review-b-final-fixture-negative-controls-1795346647307-2212511.log`.
- **F2 closed.** `9c9a9f63d7` adds an opt-in assertion on the existing coverage report at the planned CLI boundary. It requires a `MATCHED` paragraph with the exact `Arrives in < 5 minutes` text. Dropping only `<` from data extraction fails that assertion in `implementation/check-f2-break-drops-lt-1795346537728-2189481.log`; the committed fixture passes in `implementation/check-c1-c2-rerun-1795346548612-2190246.log`. The fixture runner retains its setup, discovery and other assertions.
- The final fixture still fails if conversion moves before splitting, with one missing paragraph in the scratch run above. The planned suites passed with 29 render fixtures and 44 mockup tests, in `implementation/check-render-fixtures-c3-rerun-1795346549108-2190323.log` and `implementation/check-review-b-mockup-fixtures-1795346647231-2212510.log`. The commands and runner selection are the ones in the plan.
- The `akrogon verify` receipt `e2d88879-9492-4e68-826b-a44fbb98f41f` records green on the reviewed head, tree `b586e9764248f44a737dbea2b273b738b9d2adfc`. Configured check evidence is in `implementation/check-cheap-1795346573322-2190637.log`. All 29 kept check logs matched timing completion records at audit. No paid or live launches.
- The repair affects fixture verification only. The render coverage index and test-verify contract still describe the shipped behavior. No new findings.

### Repair Test-Change trailers

- `065ad20a99` cites F1 and criterion 1 for `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-inline-html/project/src/data/pages/home.json` and `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-inline-html/project/dist/index.html`. Both fixture paths match the test-file rule. The data and rendered values now meet the exact short-input criterion, as verified on head and base.
- `9c9a9f63d7` cites F2 and criterion 2 for `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-inline-html/expected.json`. That path matches the test-file rule and the targeted failure supports the new assertion. `scripts/verify-fixtures.ts` is outside the path rule.
