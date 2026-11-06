# Review B — check.review — 2026-11-04

Base: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`
Reviewed head: `1af01afbd65fe4ceb22a516173fb67f5efe4f2c1`
Verdict: **fix**

## Fixes

### F1 — Criterion 2's two-thirds cap and participant denominator have no effective test

Location: `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts:437` and `:454`.

Both negative spread cases give all three `blog_post` participants the same arrangement. The diversity refusal therefore satisfies both tests even when the independent cap is absent. No negative case has two distinct values with one exceeding two thirds. The helper has three subset participants, despite the plan and report describing a 3-of-4 case.

Consequence today: the claimed criterion-2 proof cannot establish refusal of an imbalanced kind that already has two values, or establish that the cap uses participating sites. This blocks the brief's explicit outcome “one value covers more than two thirds of the sites using a kind,” under the review rule for a done-criterion without a test that catches its failure. This is a verification defect, not a claim that the current cap implementation is wrong.

Evidence: `check review-b-cap-sensitivity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-review-b-cap-sensitivity-1793803753588-4082733.log` (read back with `akrogon log`). In a temporary copy of the unchanged 23-test CLI suite, each run was 23 pass / 0 fail:
- Unchanged validator.
- Only the arrangement `if (count > cap)` replaced by `if (false)`, with diversity retained.
- Only the arrangement cap denominator replaced by `configSites.length`.

The tracked worktree was not edited. Temporary copies were removed by the proof's temporary-directory scope. This is a targeted test of the named outcome, not a mutation score.

Required correction: add the planned CLI case with at least two values, for example four `blog_post` participants among six config sites, with a 3/1 arrangement split and valid other axes. It must refuse naming the kind and participants, fail when the arrangement cap is disabled, and fail when the cap uses six config sites. Keep a valid boundary case. Rerun the plan's exact homepage-directions command after the final test change and correct the plan/report's nonexistent 3-of-4 proof claim. The existing CLI runner and fixture builder can run this missing case. Under check.repair's missing-case rule this belongs in its Handed to A list.

## Whole-diff assessment

The sibling arrangements map, exact sitemap-kind membership, allowed values, per-kind participant loop, spec emission and SITE_KEYS entry match the locked design. Existing idea validation and lockup/pinning behavior are unchanged. Network-plan publishes the exported rule verbatim and scopes arrangements-only repairs to preserving direction/idea text. Site-design and its repair read the declared container arrangement without introducing a layout token. Fixture directions and derived seed specs carry the field.

Opened the changed behavior's instruction pages, the skill entry point, reference index and skills AREA entry. The instructions describe the implemented contract. No AREA.md changes, deleted area files, dead pointers, runner configuration changes, disabled planned tests, or lesson removals occur in this diff. No package arrangement check is required by the locked design.

No paid or live operations were launched. The plan requires fixture replay only, and the implementation logs/timing entries inspected show local tests and recorded/fixture stages. No grant count or operator action is needed.

## Verification evidence

Read the plan, brief, design and implementation report before reviewing the diff. Existing proof logs were read back using `akrogon log`:
- `check homepage-directions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-homepage-directions-1793803395261-3820217.log` — 23 pass, subject to F1.
- `check design-prep: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-design-prep-1793803481872-3847728.log` — 35 pass, including corrected count assertions.
- `check design-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-design-instructions-1793803527747-3856039.log` — 17 pass.
- `check chain-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-chain-spine-1793803530173-3857239.log` — 9 pass.
- `check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-fixture-network-1793803584141-3871861.log` — contract, boundary, negative, pools, rendered-pairs and chain-negative PASS. Recorded and fixture model legs are labelled as such.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-cheap-1793803620539-3881383.log` — configured verify output, including typechecks and scans, with the reviewed head printed in its baseline.
- `check review-b-test-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-review-b-test-trace-1793803718285-4049231.log` — inspected complete spread cases and clean diff check.

The recorded commands correspond to the plan's test files and replay command. The final design-prep green run follows its expectation corrections. No proof-command correction, changed runner scope, or skipped planned case is recorded. F1 is the material mismatch between the planned outcome and the case actually executed. Existing green evidence was reused, with only the specific F1 concern rerun. No full check suite or covered live proof was launched during review.

## Test-Change trailer audit

Path matching was checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`: test/tests directory segments match every changed test and fixture path in these commits.

`dd24abc265c1f2b33b7182b7441c64abdb580102`: all 14 trailers below cover the changed existing test/fixture paths. New cases need no source citation. Fixture-map additions follow brief criteria 1 and 5 and design 3a's named fixture migration. Existing assertions were retained.

`1af01afbd65fe4ceb22a516173fb67f5efe4f2c1`: its trailer covers the only changed existing test file. Adding the missing arrangement fixture and raising the two count pins to three follow criterion 1: the deliberately missing about kind now produces both missing-idea and missing-arrangement refusals. The original direction/idea failure checks remain. The report explains these corrections, and the later 35-test run proves them.

Exact trailers in base..HEAD:

### dd24abc265c1f2b33b7182b7441c64abdb580102

- Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts added arrangements cases; existing helpers gain the map, no existing expectation changed
- Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts spec-emission assertion and arrangement violations; fixture writer gains arrangements, no existing expectation changed
- Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts verbatim rule, repair clause, spec key and container-binding cases; no existing expectation changed
- Test-Change: .claude/skills/design-satellite-homepage/test/repair-regressions.test.ts directions fixture gains arrangements; no existing expectation changed
- Test-Change: .claude/skills/_shared/scripts/check-site-design-network.test.ts directions fixture gains arrangements; no existing expectation changed
- Test-Change: .claude/hooks/tests/unit-path-authority.test.ts directions fixture gains arrangements; no existing expectation changed
- Test-Change: .claude/hooks/tests/record-design-step-timing.test.ts directions fixture gains arrangements; no existing expectation changed
- Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts directions fixture gains arrangements; no existing expectation changed
- Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts directions fixture gains arrangements; no existing expectation changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts arrangements assertions on the directions fixture and seed specs; no existing expectation changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/homepage-directions.json fixture gains the arrangements map
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/HAND-WRITTEN.md fixture label notes arrangements
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/homepage-design-specs/site-1.yaml seed spec gains arrangements
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/homepage-design-specs/site-2.yaml seed spec gains arrangements

### 1af01afbd65fe4ceb22a516173fb67f5efe4f2c1

- Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts real validator output corrected three planned expectations: the non-string-direction fixture gained arrangements to keep its two-violation pin, and both violation-count pins rose to three because a missing kind now yields an idea plus an arrangement refusal

## Nits and operator actions

None.

## check.repair — 2026-11-04

Reviewed both initial reviews. A reports ready with no Fixes. B's F1 is the only open Fix. Head remains `1af01afbd65fe4ceb22a516173fb67f5efe4f2c1`, with no worktree changes since review.

Evidence: `check repair-b-reviews: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-repair-b-reviews-1793803873982-4146800.log`, read back with `akrogon log`. Re-read F1's kept sensitivity log, which still shows 23 passing tests with either the arrangement cap disabled or the wrong denominator.

No product defect needs repair by B. No code, test, fixture, plan or design changes and no commits were made. Existing green proofs are retained because their inputs are unchanged. No tests, verify suite or covered live operations were rerun. No operator actions are open.

### Handed to A

- F1 — Criterion 2 lacks only a case that the existing `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` CLI runner and `setup`/`kindSpreadSetup` helpers can run: a kind with at least two arrangement values, one above two thirds of its participating sites, with enough nonparticipating config sites to expose the wrong denominator. Add the case, prove it catches a disabled cap and a config-site denominator, rerun the planned command after the final test edit, and correct the plan/report's claimed 3-of-4 evidence. This meets check.repair's explicit missing-case exception, so it routes to A in check.fix.

Disposition: request `check.fix` for F1.

## check.review re-check — 2026-11-04

Prior base/head: `fe9b363b3709a61f738a3fd6aa77186c11edd4a8` / `1af01afbd65fe4ceb22a516173fb67f5efe4f2c1`.
Handed-off base/reviewed head: `ae04800dd6036f050282feeea358a8a9619c4013` / `4acdb679b7d40620e86002096bd3416f21c9f219`.
Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Computed `git range-diff fe9b363b3709a61f738a3fd6aa77186c11edd4a8..1af01afbd65fe4ceb22a516173fb67f5efe4f2c1 ae04800dd6036f050282feeea358a8a9619c4013..4acdb679b7d40620e86002096bd3416f21c9f219` myself. Both original commits compare equal after rebase (`dd24abc` → `f44a30b`, `1af01af` → `d8b000ab`). The only added commit is `4acdb679b7`, adding 51 lines to the existing directions CLI test. No conflict-resolution changes or main commits needed review as repair.

### F1 resolution

The new case uses six config sites with four blog_post participants, three at grid and one at split. Two values already exist, so only the cap can refuse it. A disabled cap or a denominator of six permits it incorrectly. The refusal asserts the kind and all four participating site IDs. The companion 2/2 case passes at the integer cap `floor(8/3) = 2`. Existing tests and expectations remain unchanged. The plan's criterion-2 mapping and report now describe the actual cases.

Read back each kept proof with `akrogon log`:

- `check cap-break-disabled: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-cap-break-disabled-1793803997971-42822.log` — 24 pass, only the new cap refusal fails (expected exit 1, received 0).
- `check cap-break-denominator: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-cap-break-denominator-1793804005546-56141.log` — same specific failure under the wrong denominator.
- `check homepage-directions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-homepage-directions-1793804009292-61099.log` — the planned full-file command passes all 25 cases after restoration and the final test/helper additions. No later repair test changes appear.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-cheap-1793804068012-90625.log` — configured verification is green on `4acdb679b7`; the log's baseline names the handed-off base and reviewed head. Deliberate-break reds are expected proof results, not unresolved configured-check failures.
- `check recheck-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-recheck-b-range-diff-1793804108499-157924.log` — range comparison, full added diff and trailers.
- `check recheck-b-proof-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-recheck-b-proof-audit-1793804125185-166034.log` — committed/worktree test hashes match, diff check is clean, timing entries confirm the two deliberate reds followed by the complete green run and configured verification.

### Trailer and scope audit

New trailer, accepted against criterion 2 and F1:

`Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts added two cap cases on the existing CLI runner and setup helper per review-B F1 (criterion 2 missing a case catching a disabled cap or wrong denominator); no existing expectation changed`

The path matches the installed test-files rule. Rebased commits retain the trailers already listed and judged in the initial review, as confirmed by range-diff. No planned command was weakened, filtered or disabled. Reopened network-plan's arrangement rule. No documented behavior changed in this repair, no AREA.md changed, and no lesson claims were added or removed. No grants or paid/live operations were used. Current proof evidence is sufficient, so no duplicate test run was needed during re-check. No reusable Nit is held.

Disposition: request `merge` with verdict `ready`.

## merge — 2026-11-04 — attempt ce5b9b09-a70d-4719-8f4b-3301b198d4fd

Wake: red run `8acb8fb5-3129-4d09-a9f7-44a0573b3a36`. Rebase target/base: `ae04800dd6036f050282feeea358a8a9619c4013`. Applied top and tested head: `4acdb679b7d40620e86002096bd3416f21c9f219`. The worktree is clean and remains at the command's applied top. No fetch, rebase or code repair was performed.

Rejected command: `akrogon verify --attempt ce5b9b09-a70d-4719-8f4b-3301b198d4fd`, whose merge receipt ran `bun run framework:verify`. Its failing child is `bun run test:remote-image`, defined as `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`.

Read the kept failure with `akrogon log`: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-verify-1793805626109-835522.log`. Actual failure: `[FAIL] no network attempts during build: GET /; GET /`. Reading `proxy-control.js` confirms its separate `CONNECT cdn.shopify.com:443` rejection is deliberate and expected. The cheap stage passed, and homepage-design reported 166 pass / 0 fail. Other FAIL lines in variant-parity and offer-tracking are expected negative-fixture results, not failed suites.

Judgment: no plausible cause in this leaf's diff. The remote-image fixture, real image template, fixture installer, package/lockfile and verify runner are unchanged by the leaf. The fixture captures build traffic in a local recording proxy and asserts none occurred. This is separate from the directions/spec changes. The merge skill's unrelated-red rule therefore permits one unchanged-head rerun, launched as `akrogon verify --attempt ce5b9b09-a70d-4719-8f4b-3301b198d4fd` (run `5fae3a70-be61-4d5e-9dd2-b7d72d04be76`), with no repair or expectation changes.

### Retry and base comparison

The unchanged-head retry also exited 1, with a different failing child: `bun run test:sb-hero-first-paint`, defined as `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`. Its actual failure is:

`[FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 1440x900 reveal :: FIRST_PAINT_HIDDEN:/hidden-scroll-io:412x823:BODY > P.reveal:opacity:0 rule on BODY > P.reveal`

Read back `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-verify-1793805991054-1096055.log`. The retry's remote-image suite passes, including its deliberate proxy control, so the original remote-image failure is inconsistent. Homepage-design again reports 166 pass / 0 fail. The hero fixture's runner and hidden-scroll-io page are unchanged by this leaf. Their test requires hidden findings for both viewports; the observed output has only the mobile finding. No product cause or correction to that expectation is established here.

Ran `akrogon verify --attempt ce5b9b09-a70d-4719-8f4b-3301b198d4fd --known-red` on the same head: exit 1, `verify known-red 4acdb679b7d40620e86002096bd3416f21c9f219: fail`. The configured command remains red on the head. The command reused the completed whole-green merge-base receipt and launched no new base run. Base SHA: `ae04800dd6036f050282feeea358a8a9619c4013`, run `f91ba08b-72f8-440f-8e36-77516c5d01be`, exact command `bun run framework:verify`, exit 0. Read its log with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/writer-move-duties/implementation/check-verify-1793803900031-3876866.log`: remote-image passes and `[PASS] gate case hidden-scroll-io` is present. Both stages complete green. The known-red fail judgment is correct: a green base does not cover a red head. No supported base-red finding exists, so no seed-issue filing was made.

Receipt evidence: `check merge-b-base-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-merge-b-base-proof-1793806046625-1346837.log`, read back with `akrogon log`, records both completed red head runs and the completed green base run.

### Repair handoff

The merge check remains blocking. A should reproduce the observed failures through `akrogon run-check` using the narrow commands `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` and, for the inconsistent original failure, `node .claude/skills/dev-build-astro/test/remote-image/run.js`, keeping the rejected head/base above and the exact invocation and output in the implementation report. Do not rerun the entire merge suite on run-check. Establish the cause before changing an expectation or proof command. There are no operator-only blockers, code changes, commits, paid launches or live mutations from this merge pass. No push or merged call was made.

Disposition: request `check.fix` under attempt `ce5b9b09-a70d-4719-8f4b-3301b198d4fd` because merge verification remains red after the allowed retry and known-red comparison.

## check.review re-check after red merge — 2026-11-04

Rejected base: `ae04800dd6036f050282feeea358a8a9619c4013`. Rejected head and current reviewed head: `4acdb679b7d40620e86002096bd3416f21c9f219`.
Verdict: **ready**. The narrow reproductions are green on the unchanged rejected head. No new Fixes, Nits or operator actions.

Read the brief, design, current plan, implementation report and prior merge handoff. `git diff --exit-code 4acdb679b7d40620e86002096bd3416f21c9f219 --` is clean, and the commit range from that head is empty. There is no repair diff, rebase, new Test-Change trailer, changed expectation or weakened runner to review. F1 remains resolved as previously reviewed. No documented behavior changed.

### Merge-red evidence audit

The implementation report records the rejected verification and both failing outputs, the rejected base/head, and the exact narrow rerun commands and green results. Its statement that the reruns are on the same head identifies the unchanged base/head above. The second suite's package alias is `test:sb-hero-first-paint`, as recorded in the merge entry, although the report abbreviates it as `test:hero-first-paint`; the actual rerun uses the correct script path. This label discrepancy does not affect reproduction.

Read back both rerun logs with `akrogon log`:

- `check repro-hero-first-paint: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-repro-hero-first-paint-1793806203669-1374144.log` — command `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`, all cases pass including `hidden-scroll-io`.
- `check repro-remote-image: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-repro-remote-image-1793806216008-1486158.log` — command `node .claude/skills/dev-build-astro/test/remote-image/run.js`, no network attempts during build and all assertions pass.

Each command runs the failing fixture's real build and assertions. These are the narrow commands requested by the rejected merge's handoff, not replacements for leaf criteria. Mark both observed fixture failures **inconsistent**, retaining their original red evidence: `check-verify-1793805626109-835522.log` and `check-verify-1793805991054-1096055.log` in this leaf's implementation folder. A's specific timing explanations are hypotheses; the supported result is red/green inconsistency without a code change. No product repair was made, so a new fail-before/pass-after product-fix proof is inapplicable. Full merge verification must still obtain its own receipt at merge.

The configured leaf check retains its valid green receipt on exactly this tree: `0fa4a2dc-47ec-4db0-9465-d9f6343b1dc3`, tree `da15c2d4fd04f3e4ca1dd459c5b83938fe88fe51`, command `bun run framework:verify:cheap`, exit 0. Verified through `check recheck2-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-recheck2-b-receipt-1793806280075-1543516.log`, read back with `akrogon log`. The prior full merge reds are not represented as a green merge receipt.

Diff/source evidence: `check recheck2-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/home-about-formula/kind-arrangement-spread/implementation/check-recheck2-b-diff-1793806270131-1539490.log`, read back with `akrogon log`. The existing scripts still execute their original assertions. No new proof command, test, helper, fixture, config or lockfile change requires another run during this review. No covered live operation was launched. No reusable Nit with an established mechanism is held.

Disposition: request `merge` with verdict `ready`.
