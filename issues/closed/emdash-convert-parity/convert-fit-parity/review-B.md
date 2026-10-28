# Review B: convert-fit-parity

Date: 2026-10-28. Phase: check.review. Verdict: **fix**.

Base: `5c4ada3af8f538dd839e7f4266c66f434b314539`.
Reviewed head: `2bd2905ffbaee9a7bb89435482c637e8a89bbbfc`.
Reviewed the complete initial diff blind. No code changed or committed during review.

## Findings

### B-F1: Route-map substitution changes real JSON-LD values

Location: `.claude/skills/dev-build-emdash/scripts/write-profile.ts:380`.

The replacement argument in `.replace('"[JSON_LD_BY_ROUTE]"', jsonLdByRoute)` is interpreted as replacement syntax. A captured `$$` becomes `$`, despite `jsStringLiteral` having correctly encoded the block. The layout then emits the changed string through `set:html`.

Realistic source: the existing built home page `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/index.html` contains a LocalBusiness graph with `priceRange: "$$"`. The review copied that actual script body, without rewriting it, into the conversion fixture's static home page and invoked the real write-profile CLI with the fixture inputs. write-profile succeeded but its generated `/` map entry contained `priceRange: "$"`. The check compared the generated block with the source block and failed. This is actual repository build output, rather than invented dollar-sequence input.

Consequence: converting a static business page changes its structured data, and the dedicated `json-ld` comparison rejects the conversion. This violates criterion 1 and plan D1's verbatim-block contract. The current criterion cases contain no replacement-sensitive values and miss this defect.

Evidence, read back with `akrogon log`:

`check review-b-real-jsonld-executed: 1 implementation/check-review-b-real-jsonld-executed-1793161021796-3452007.log`

```json
{"writeProfileExit":0,"staticPriceRange":"$$","capturedPriceRange":"$","verbatim":false}
```

Repair: use a replacement callback for the route-map insertion so captured text is literal. Add one write-profile boundary regression based on the cited source, show it red before the repair and green afterward, and rerun the affected planned proofs. The temporary review script and scratch fixture were removed on exit.

### B-F2: Required map-miss violation proof is not recorded

The locked design's Standing design section explicitly requires showing that a deliberate map-miss fallback to another route's graph makes the criterion-4 proof fail. Plan D7 and criterion 4 prescribe the temporary `?? []` to `?? JSON_LD_BY_ROUTE["/about"]` edit. The implementation report records only the old SITE_GRAPH red and the final green. Neither its proof table nor the kept check inventory records the deliberate fallback run.

The old red proves that the old global graph leaked. It does not record the required deliberate violation of the newly introduced lookup decision. This is a material gap in the design's specified condition proof, not a claim that the current map-miss behavior is wrong. The current green exercises a valid CMS `/map-miss` and positive captured routes correctly.

Evidence: `check review-b-evidence-inventory: 0 implementation/check-review-b-evidence-inventory-1793161128711-3458734.log`; the following old-red and final-green logs were also read back:

- `check crit4-map-miss: 1 implementation/check-crit4-map-miss-1793160068565-3192415.log`
- `check crit4-final: 0 implementation/check-crit4-final-1793160883958-3401343.log`

Required completion: with the existing `test/json-ld-route-map.test.ts`, capture a red run under the planned fallback edit, discard the edit, capture green on the final head, and record both checks. No new case or runner is needed. Under check.repair's missing-capture rule, this item is handed to A after B finishes the doable product repair.

## Verification and contracts

Read the brief, design, plan, implementation report, reference index and skills area, the convert subroutine, kit README/quickref/layout, schema-graph-rendering, version-migration and emdash-runtime-guide. No AREA.md is changed. The updated JSON-LD documentation matches the route map. The router advice points to the existing migration's router-removal step. The inline map remains in BaseLayout, which the existing export inventory carries. No lesson-list change is in the diff.

All recorded criterion greens were read with `akrogon log` and are after the last change to their tests and helpers:

| Criteria | Kept result | Assessment |
|---|---|---|
| 1, 3 | `check crit13-final: 0 implementation/check-crit13-final-1793160854086-3397657.log` | One served-route/crawl case, 19 assertions. B-F1 exposes an additional real-content failure. |
| 2, 3, 5, 8 | `check crit258-final: 0 implementation/check-crit258-final-1793160634913-3380566.log` | Three cases, 16 assertions. Common markup excludes JSON-LD and src-only blocks are not selected. |
| 4 | `check crit4-final: 0 implementation/check-crit4-final-1793160883958-3401343.log` | Live CMS map miss and positive captured routes, four assertions. Missing deliberate violation capture is B-F2. |
| 6, 7 | `check crit67-final: 0 implementation/check-crit67-final-1793160601019-3379341.log` | Both replaced-file cases, nine assertions. |

Read the intended-red logs for crit235-layout-map, crit13-served-routes, crit4-map-miss and crit67-replaced-file. They execute the named cases and fail on the old behavior. The report's corrected filters select those same cases. The `/404` expectation correction is supported by the captured real `/404` route, and limiting the common-markup assertion to ANALYTICS captures removes a comment-counting error while keeping the actual extraction assertion. Skipping JSON-LD in scriptSources preserves its dedicated content comparison and removes positional double counting.

Read `implementation/check-cheap-1793160903891-3403209.log`, the configured cheap check from the reported green `akrogon verify` on this head. It records this exact base/head and passing checks. No planned test or runner is disabled by the diff. Existing green proofs were reused. No full-suite rerun was needed for this unchanged review head. The review's new content proof is red because of B-F1, so no unrelated-red retry or known-red filing applies.

Review command corrections: `review-b-tests` and `review-b-contract-followup` included guessed documentation paths that do not exist; the actual runtime guide was located and read afterward. The first `review-b-real-jsonld` shell received no forwarded stdin and ran no proof, so its exit 0 is not evidence. Only the subsequent `review-b-real-jsonld-executed` run is cited as reproduction evidence.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches all six changed test/helper paths. Trailers in `5c4ada3af8f538dd839e7f4266c66f434b314539..HEAD`:

| Commit | Path and stated source/reason | Judgment |
|---|---|---|
| `fa6a45fdc` | `test/convert-fit.test.ts`: criteria 6–7, version-migration and JSON-only data exemption, per plan | Additive cases match the brief. |
| `fa6a45fdc` | `test/crawl-compare.test.ts`: criteria 1 and 3, served-route case and beforeConvert hook, per plan | Additive case observes the real conversion/crawl boundary. |
| `fa6a45fdc` | `test/helpers/content-fixture.ts`: preConvert hook to stamp dist for criterion 4 | Existing callers retain their behavior. |
| `fa6a45fdc` | `test/helpers/index.ts`: stampJsonLd for the criterion tests | Scratch-only stamping supports the planned inputs. |
| `fa6a45fdc` | `test/write-profile.test.ts`: criteria 2, 3, 5 and 8, per plan | Additive cases match the brief. |
| `fa6a45fdc` | `test/json-ld-route-map.test.ts`: criterion-4 served map miss, per plan | New file proves the required runtime outcome. |
| `a7822d8ba` | `test/write-profile.test.ts`: narrow count to ANALYTICS strings because real pattern comments add occurrences | Supported correction, no behavior assertion removed. |
| `2bd2905ff` | `test/crawl-compare.test.ts`: real `/404` output serves its own BreadcrumbList | Supported by the captured route and criterion-1 own-block contract. |

All paths in this table are under `.claude/skills/dev-build-emdash/`. The six initial citations are in the subsequent metadata-only `fa6a45fdc`, not the original test-adding `dcb286646`; they still identify the additive changes and their acceptance sources in the reviewed range. The later expectation changes carry their citations on the changing commits. No old regression case is deleted.

## Operator actions

None. No missing env names, outside calls, paid stages or grant-covered mutations were needed. No Nits held.

## 2026-10-28 check.repair

Starting head: `2bd2905ffbaee9a7bb89435482c637e8a89bbbfc`. Repaired head: `0716efdca0ddbc7e359095da07bc9f7621697c9a`.
Read both initial reviews: A has no Fixes, B has B-F1 and B-F2. No operator action is open.

### B-F1 repaired

- `3718e6970a2cb9283c77baf33a5f1d13b8e8454a`: one reproduction test reads the existing built satellite business page's actual JSON-LD, inserts it unchanged into a scratch static home page, runs write-profile, and compares the captured block with the original. Its Test-Change trailer cites B-F1 and that real source. No old expectation changes.
- `0716efdca0ddbc7e359095da07bc9f7621697c9a`: the route-map insertion uses a replacement callback. This removes replacement-token interpretation for every captured route and block, rather than escaping individual dollar sequences.

Same regression command, before and after the product repair:

`bun test --isolate ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "built business page"`

- `check repair-b-f1-direct-red: 1 implementation/check-repair-b-f1-direct-red-1793161350636-3474644.log`
- `check repair-b-f1-direct-green: 0 implementation/check-repair-b-f1-direct-green-1793161360108-3475900.log`

Both logs were read with `akrogon log`. The red reaches the real CLI successfully and fails on the altered captured block. The green has one pass and no failures. The source and expectation are identical in the two runs.

The first regression iteration used `stampJsonLd`, whose own string-replacement argument also collapsed `$$` before conversion, so the attempted `repair-b-f1-green` remained red. The final regression writes the static block directly with a callback and was shown red again on the original product before the final test-first commit sequence. The superseded iteration is not used as proof. The review's original reproduction was also confounded by that helper; the final direct-input red independently confirms B-F1. No shared helper was changed.

Searched write-profile's replacement sites: this route-map insertion is the only JSON-LD capture insertion. The pre-existing ANALYTICS replacements are separate markup paths; JSON-LD is excluded from those captures. No surrounding replacement cleanup was included.

### Current planned proofs

All commands ran with the configured locked dependency setup first. Logs below were read with `akrogon log`.

| Criteria | Command | Result |
|---|---|---|
| 2, 3, 5, 8 and B-F1 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "JSON-LD|route map"` | `check repair-b-crit258: 0 implementation/check-repair-b-crit258-1793161381469-3478490.log`, four passes, including all three pre-existing planned cases. |
| 1, 3 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts -t "each served route"` | `check repair-b-crit13-retry: 0 implementation/check-repair-b-crit13-retry-1793161425616-3481414.log`, one pass, 19 assertions. |
| 4 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts` | `check repair-b-crit4: 0 implementation/check-repair-b-crit4-1793161396126-3478492.log`, one pass, four assertions. This is the normal proof, not the missing deliberate violation capture. |
| 6, 7 | Reuse `crit67-final` from the initial implementation | convert-fit, its test, inputs and helpers were not changed by this repair. |

The first criterion-1/3 run failed inside fixture setup at `fill.exitCode`, before crawl comparison: `check repair-b-crit13: 1 implementation/check-repair-b-crit13-1793161378258-3478491.log`. The callback does not change the planned fixture's captured blocks, which contain no replacement tokens, and fill-local is untouched. The same command, arguments and scope passed on its one retry without any intervening change. Marked **inconsistent**, with cause unconfirmed. No known-red claim or base-red filing is made. The pre-existing planned tests passing on the repaired head provide acceptance independent of B's new regression.

### Handed to A

- **B-F2, criterion 4:** missing capture using the existing `test/json-ld-route-map.test.ts` runner and `setupContentFixture`: temporarily replace `?? []` with `?? JSON_LD_BY_ROUTE["/about"]` in the kit layout, record the failing map-miss assertion, discard the edit, and record green on the final head. Exception: check.repair assigns missing cases/captures/recordings supported by existing machinery to A. The plan already names this exact step, so no plan addition or design edit is needed.

`akrogon verify` completed with exit 0 after the planned proofs on the committed repaired head: `verify leaf 0716efdca0ddbc7e359095da07bc9f7621697c9a: green`. No merge_checks were run. Final diff whitespace checks pass and the worktree is clean.

No additional Nit adopted. Code changes are limited to B-F1's reproduction and one-line product repair.

## 2026-10-28 check.review re-check

Verdict: **ready**. Both B-F1 and B-F2 are resolved. No remaining Fix, Nit, handoff or operator action.

Original reviewed base: `5c4ada3af8f538dd839e7f4266c66f434b314539`. Original reviewed head: `2bd2905ffbaee9a7bb89435482c637e8a89bbbfc`. Repaired and re-reviewed head: `0716efdca0ddbc7e359095da07bc9f7621697c9a`.

Reviewed only the repair diff from `2bd2905ff` to `0716efdca`: B's reproduction test and literal-insertion callback. A's check.fix added the missing proof recording to implementation/report.md with no additional code commit. There was no branch refresh, so no range-diff is required. The worktree is clean and the temporary fallback is absent: the kit layout still uses `JSON_LD_BY_ROUTE[Astro.url.pathname] ?? []`.

- **B-F1 closed:** the direct-input regression and callback repair remain unchanged. The recorded red/green regression, planned proofs and green `akrogon verify` receipt on this exact head remain valid. The repair's only Test-Change trailer is in `3718e6970`, for `.claude/skills/dev-build-emdash/test/write-profile.test.ts`, citing the built satellite business page's real `priceRange: "$$"` source and verbatim-capture requirement. It adds one case without changing old assertions.
- **B-F2 closed:** read A's deliberate-violation and restored-green logs with `akrogon log`. `check fix-mapmiss-red: 1 implementation/check-fix-mapmiss-red-1793161649427-3599435.log` reaches a valid HTTP 200 `/map-miss`, then fails the no-JSON-LD assertion because the AboutPage block leaked through the deliberate fallback. `check fix-mapmiss-green: 0 implementation/check-fix-mapmiss-green-1793161683461-3649345.log` runs the same unchanged test after restoration, with one pass and four assertions, including the positive captured routes. This supplies the exact plan D7/design condition proof that was missing.

`check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1793161720571-3670915.log` was read back. The repair diff passes whitespace checks and contains no test filtering, runner change, AREA.md change or lesson removal. No documented behavior changed during repair. No further test run is needed: A changed only the proof record, the mutation was discarded, and the configured green verification receipt is for the unchanged current head. The earlier inconsistent fixture-setup run retains its recorded retry disposition.

No reusable Nit is held, so no lesson write is needed. No code or commit was changed during this re-check.
