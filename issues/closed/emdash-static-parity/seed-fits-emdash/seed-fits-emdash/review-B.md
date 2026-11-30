# seed-fits-emdash review B

Phase `check.review`, 2026-11-28. Base `b7b3010176bd41f20016f0a6b0ce903de40842c4`. Reviewed head `b3ad4d5ca7b70a31caec33f7562eb78a6f5237c6`. Verdict **fix**.

## Fixes

- **F1. Single-parent buckets skip slug validation.** `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts:816` returns the family slug before validating a nonempty parent when the family has one bucket. The real convert-fit collector read the root-routes fixture's service-location membership with all of its bound members under `seasonal.guard`. It returned no finding and assigned `service_location`. Criterion 1 requires the invalid parent to stop at convert-fit with `COLLECTION_SLUG_INVALID`, with no family-name substitution. The same early return also admitted a 73-character family slug as the only bucket, so a final slug over EmDash's bound can still pass fit and fail on application. The parser accepts that template type as a string and the page-map reader passes the literal parent through. Evidence is `implementation/check-review-b-single-bucket-fit-1795896421408-2204108.log`. Cover the named refusal at the fit boundary and preserve the existing family slug for a valid single-parent bucket that fits.
- **F2. Criterion 2 and 4 proof corrections skip planned cases.** The plan names full seed and catalog suites. The implementation's `-t "label"` and `-t "English fixture"` each skip 18 seed tests. The corrected proof shows the new label and English-kind cases passing, and the Croatian seed inspection shows the required strings. The commands still fail the proof-command equivalence guard, which requires the same cases to run and a deliberate break to turn the proof red. The unfiltered head and retry each ran 29 cases and showed the new assertions passing plus five base failures. Preserve that unfiltered evidence, identify the same failures on the base, and record a valid correction and red evidence. D10 supplies expected failure mechanisms in prose. The report cites no kept test-only or deliberate-break runs for the new criterion checks. In particular, the base content-update log uses the old patched test and passes, so it cannot establish that the unpatched test fails with SEO-only supports.
- **F3. The changed English acceptance assertion has no passing execution.** At `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts:70`, the real English fixture produces `Content` where the preceding assertion expects `Body`. The test stops before the changed kind assertion at line 71 on the current head and retry. The same first failure occurs on base. The separate English build-seed case proves the seed behavior, but does not run the changed acceptance assertion. Obtain a current passing execution that reaches the changed assertion without discarding the existing field-label coverage. Existing base report [#942](https://github.com/Tamdoma/tamdoma-framework/issues/942) covers this exact mismatch.
- **F4. The content-update rewrite drops the discard response assertion.** The existing test asserted HTTP 200 from the real EmDash `POST /discard-draft` before asserting that compare was false. The rewrite discards the response at `.claude/skills/dev-build-emdash/test/content-update.test.ts:256`, so it can only assert the state returned by a separate request. Criterion 5 removes the seed patch. It does not contradict the old HTTP expectation, and the trailer cites no other source for deleting it. Keep the response assertion while using the emitted seed.

## Verification

- `akrogon verify --known-red` reused the green configured receipt `0fc20058-2d13-466d-9580-50c31a74f2d1` for the head tree. Setup and cheap both have exit 0 in the implementation report. Ad hoc runs below have their own evidence.
- **Criterion 1.** The exact planned `bun test --isolate ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` ran all 17 tests and passed. `implementation/check-review-b-crit1-1795896295295-2171524.log`. The separate single-parent probe exposes the missing scenario in F1.
- **Criteria 2 and 4.** Ran `bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts`. Head and retry completed 24 pass / 5 fail. Base completed 22 pass / 5 fail, with the same five failing titles and same causes. The three gallery failures are covered by [#944](https://github.com/Tamdoma/tamdoma-framework/issues/944). Filed the Markdown and metadata refusal failures as [#946](https://github.com/Tamdoma/tamdoma-framework/issues/946). Logs under `implementation/` are `check-review-b-crit2-4-planned-1795896441762-2204109.log`, `check-review-b-crit2-4-planned-retry-1795896499568-2215560.log` and `check-review-b-crit2-4-planned-base-1795896500520-2215563.log`. The Croatian kind and default both passed their assertions before the later gallery failure. The direct artifact read agrees in `check-crit4-hr-seed-inspect2-1795894869066-1513495.log`.
- **Criterion 3.** The live local fill case read the two distinct SEO descriptions for the same slug. The only runner failure was the old gallery assertion, also red on base. `implementation/check-crit3-fill-local-1795894956056-1516598.log` and `implementation/check-base-fill-local-1795895789042-1640933.log`.
- **Criterion 5.** Client acceptance was green on the emitted seed. Content-update's unpatched pending-draft case and both offer supports cases passed. The content-update head/base pair each had one matching media failure, and the add-offer plus publish head/base pair each had the same 10 failing titles. Evidence is the implementation logs `check-crit5-client-acceptance-1795895763841-1640935.log`, `check-crit5-content-update-1795894915607-1516599.log`, `check-base-content-update-1795895785200-1640931.log`, `check-crit5-add-offer-1795895211799-1516600.log` and `check-base-add-offer-1795896065303-1640932.log`.
- **Changed English acceptance case.** `bun test --isolate ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts -t 'english fixture-simple-banner derives English labels and real collections and options'` failed at line 70 on head, retry and base. Logs under `implementation/` are `check-review-b-english-labels-1795896319210-2176056.log`, `check-review-b-english-labels-retry-1795896333518-2178170.log` and `check-review-b-english-labels-base-1795896457542-2211928.log`. The completed head/base logs agree for all the named failures above. No covered operation or paid launch ran in this review.

## Test-Change trailers

Checked all 11 path citations against the changed test paths under the installed `src/test-files.ts` rule. Paths below are relative to `.claude/skills/dev-build-emdash/test/` unless prefixed with the skill name.

| Commit | Cited path | Judgment |
| --- | --- | --- |
| `b7181d6351` | `route-buckets.test.ts` | Criterion 1 supports the added long-join seed case. |
| `b7181d6351` | `convert-fit.test.ts` | Criterion 1 supports the three refusal cases. The invalid case only covers a multi-parent family. See F1. |
| `b7181d6351` | `build-seed.test.ts` | Criteria 2 and 4 support the added label and English-kind assertions. See F2 for the run evidence. |
| `b7181d6351` | `fill-local.test.ts` | Criterion 3 supports the added stored SEO assertions. |
| `b7181d6351` | `content-update.test.ts` | Criterion 5 supports removing the seed patch and keeping the pending-draft assertions. The discard response assertion was also removed. See F4. |
| `b7181d6351` | `client-acceptance.test.ts` | Criterion 5 supports removing the patch and checking the emitted supports directly. |
| `b7181d6351` | `add-offer.test.ts` | Criterion 5 supports both the planned and stored supports assertions. |
| `b7181d6351` | `dev-build-astro/test/emdash-kit/block-map.test.ts` | Criterion 4 and D9 support checking the two new catalog keys. |
| `b7181d6351` | `helpers/index.ts` | The new fixture helper supplies the route and composition membership used by criterion 1. |
| `338191c42d` | `unit/block-mapping.test.ts` | Criterion 5 and D6 directly contradict the old SEO-only expectation. The corrected case passed in the implementation's lane run with one unrelated base failure. |
| `b3ad4d5ca7` | `acceptance-labels.test.ts` | Criterion 4 contradicts Croatian kind words on this English fixture. The changed assertion is unreached. See F3. |

## Docs and scope

Opened the EmDash skill, conversion subroutine, kit quick reference and the repository reference index. The documented grouping and stop-before-write behavior still matches the code. The conversion table omits the two new codes, while the diagnostic itself supplies the code and action. No changed AREA file or broken index path. The storage-key call sites, seed catalog selection, routed supports and existing exclusions match the leaf contract apart from the findings above.

## 2026-11-28 check.repair

Slot B started at `b3ad4d5ca7b70a31caec33f7562eb78a6f5237c6` and repaired F2–F4 at `eb7775b20a5deef3cbd88ba9d4a6975570035380`. Slot A's initial review has no additional Fixes. All logs named below are under `implementation/`.

### F2. Restore the unfiltered proof and record the failing controls

Use the original isolated Bun suites for criteria 2 and 4. This supersedes the `-t "label"` and `-t "English fixture"` substitutions in the implementation notes. The full build-seed plus block-map command runs the whole build-seed suite named by criterion 2 as well as the catalog suite named by criterion 4.

```sh
bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts
```

The original unfiltered head and retry ran 29 cases, with the five base failures and both new seed cases passing. These suite inputs are unchanged in the B commits. Use the paired logs in the initial review above. With the same cases and a temporary restoration of the pre-leaf seed builder, entry builder and catalogs, all 29 cases still ran. The three additional failures were bucket label, English kind and the required catalog keys. This is the red control for the same runner and cases. The existing Croatian artifact inspection and the happy-path assertions reached before the gallery failure still show the Croatian words. Control log `check-repair-b-crit2-4-break-1795896966992-2330946.log`.

The remaining deliberate controls used the same committed tests in disposable worktrees. The reported baseline cases stay the same where the control does not touch them.

| Criterion | Temporary product break | Observed red | Kept log |
| --- | --- | --- | --- |
| 1 | Restored the old route scanner and slug helper. | The fallback seed case and all three slug refusal cases failed. The original proof ran 17 cases and passed, and the control ran 17 cases with 4 failures. F1 remains open. | `check-repair-b-crit1-break-1795896949378-2330944.log` |
| 3 | Restored the pre-leaf page and entry builders, which key SEO by family. | The fixture read back a null description where it expected the bed-bug description. Both runs covered 4 cases and shared the base gallery failure. | `check-repair-b-crit3-break-1795897562725-2420407.log` |
| 5 | Restored SEO-only collection supports while keeping the emitted seed unpatched. | All 14 content-update cases ran. The pending-draft case failed at the compare assertion with false instead of true, in addition to the base media failure. It passed on the repaired head. | `check-repair-b-crit5-break-1795897598329-2428931.log` |

These proof corrections change no branch source. The controls took 5.35 s, 23.00 s, 76.07 s and 33.80 s for criteria 1, 2/4, 3 and 5 respectively, before separate setup or runner overhead.

### F3. Reach the English kind assertion

Commit `a8d0f06e75` updates the expected field label from `Body` to `Content` based on the real English fixture output on both base and head ([#942](https://github.com/Tamdoma/tamdoma-framework/issues/942)). The complete acceptance-labels suite ran 4 cases in each invocation. The original English case failed at the field label. After the correction it passed, including the English kind options, on head and retry. The existing Croatian field-label failure reproduced on the compared base and is covered by #942 and #945.

Changing only the English catalog's content label to `Body` broke the corrected field assertion. Independently changing only the English standard kind to `standardna` broke the now-reachable kind assertion. Logs are `check-repair-b-labels-before-1795896888208-2319251.log`, `check-repair-b-labels-after-1795896928313-2327870.log`, `check-repair-b-labels-after-retry-1795897380247-2392466.log`, `check-repair-b-field-label-break-1795897381708-2392467.log`, and `check-repair-b-labels-break-1795896945655-2330945.log`. The base English and Croatian logs are recorded in the initial review and implementation report.

### F4. Restore the discard HTTP response assertion

Commit `eb7775b20a` restores the original HTTP 200 assertion before the compare check. Criterion 5 changes the seed setup, so the existing response check still applies. On a disposable checkout, the fixture's installed EmDash route cleared the draft and deliberately returned HTTP 201 on success. The old test passed the pending-draft case under the broken response. The corrected test failed there with expected 200, received 201. Both runs executed all 14 cases, each with the same additional media failure as the unmodified suite. The paired control took 35.62 s and 34.30 s. `check-repair-b-discard-break-retry-1795897477826-2398404.log`. The first control setup attempt lacked a file writer in its temporary patch and supplied no test evidence.

The final full criterion 5 command ran all four planned suites on the committed head.

```sh
bun test --isolate ./.claude/skills/dev-build-emdash/test/client-acceptance.test.ts ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts
```

Head and retry each completed all 69 cases with 58 pass and 11 fail. Client acceptance, the restored pending-draft case, and the planned and stored offer-support cases passed. All 11 failing titles matched the completed base content-update and offer-suite logs recorded above. The failure causes are the same gallery and media drift, including the downstream offer checks, already covered by #944. The run took 422.60 s and the retry took 434.17 s. Kept logs `check-repair-b-crit5-1795897349564-2327869.log` and `check-repair-b-crit5-retry-1795898032670-2434506.log`.

### Handed to A

- **F1** requires changing the single-parent condition in the route scanner and adding a red-first fit regression case. The existing invalid-parent test has several parents and passes on the broken head. The existing over-length test exercises the shortening path and cannot accept a repair to the early return. The code and its accepting proof go together to A. Keep the valid single-parent family slug and reject a schema-invalid parent or an over-limit final collection slug before seeding.

## 2026-11-28 check.review after check.fix

Verdict **ready**. Handed-off base `948f053cd1d5580d36e50d396a1cc3d2785810df`, reviewed head `26ba0e32c29a844bced160e4be26f6ecc5007d78`.

- **Rebase.** `git range-diff b7b3010176..b3ad4d5ca7 948f053cd1..26ba0e32c2` matched all six original commits and showed four added commits. Comparing from the last B repair head `eb7775b20a` also matched both B test corrections to `28a0a570b4` and `bea44d3974`. The only new patches this round are `27eb1687bd` and `26ba0e32c2`.
- **F1 closed.** The two new refusal cases failed before the code change, and the valid-name control already passed. After the repair all 14 convert-fit cases passed, and the final combined route-buckets and convert-fit run passed all 20. The single-parent branch validates the joined form for syntax and the final family slug for length. An independent `write-profile` invocation refused both scratch fixtures with `CONVERT_UNFIT` and the expected slug codes. It left the package and profile-write record untouched. Logs under `implementation/` are `check-f1-repro-red-1795898529856-2995795.log`, `check-f1-fix-green-1795898582957-3006553.log`, `check-cf-crit1-rerun-1795898658485-3017359.log` and `check-review-b-f1-cli-1795899402206-3132064.log`.
- **F2–F4 remain closed.** The repaired head ran the full seed and catalog suites, fill-local, and the four supports suites. Compared the completed logs with the earlier base logs. The same 5 seed/catalog, 1 fill-local and 11 supports failures reproduced. The criterion cases passed, including both stored SEO descriptions and the draft-discard response assertion. A fresh acceptance-labels run and retry each passed the English kind case and reproduced the known Croatian field-label failure from #942. Logs `check-cf-crit24-rerun-1795898677325-3017362.log`, `check-cf-crit3-rerun-1795898738221-3017364.log`, `check-cf-crit5-rerun-1795899072418-3017365.log`, `check-review-b-f1-labels-1795899411648-3133736.log` and `check-review-b-f1-labels-retry-1795899426304-3136026.log`.
- **Configured check and test paths.** Green receipt `cf124c39-3f68-4dd8-876d-fef7946e6259` matches the reviewed tree. Both `Test-Change:` paths in `27eb1687bd` match the installed path rule. Criterion 1 supports the new fit cases, and the fixture helpers drive those cases through the real collector. The rebased trailers retain their earlier sources. The documented conversion stop before writes still matches the live CLI. No AREA.md changed. No covered operation or paid launch ran.
