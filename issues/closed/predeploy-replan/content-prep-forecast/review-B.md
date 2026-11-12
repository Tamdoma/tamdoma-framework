# Review B: content-prep-forecast

Date: 2026-11-11. Phase: check.review. Verdict: **fix**.

Base: `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`. Reviewed head: `2655f06abf8a0b41e2db01affde8bcc9308ad555`. Initial independent review. Worktree clean before and after checks. No code changes or commits by B.

## Fixes

### F1: The required added-page deliberate-break proof is missing

The design's Standing design section requires criterion 2's new behavior to be shown red by making the read-only answer skip the added page. The existing `forecast answers the real run per site (title, add, drop, sibling)` case already supplies that scenario and asserts `site-1/page-new` in arm 2.

The recorded proof `implementation/check-forecast-stub-red-answers-1794410166918-3097062.log`, read with `akrogon log`, instead stops in arm 1 at `expect(forecast.request_id).toMatch(...)`: it receives `sha256:wrong`. It never reaches either emit comparison or the added-page arm. The missing-module red also stops before either behavior is exercised. No other recorded red demonstrates the added-page omission. The plan's D4 row describes this log as a projected-input/request-id violation proof, which the kept output does not establish.

Source and consequence: criterion 2's explicitly required add/drop/retitle scenario, and its locked design proof, lack the required evidence that the answer check rejects an omitted new page. This is a verification gap, not a demonstrated product defect. Green end-to-end answers alone do not supply the deliberate-break result required by the design and review skill.

Required correction: using the existing test and runner, temporarily omit only `site-1/page-new` from forecast emit output while preserving a valid request ID. Keep a red run of `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'forecast answers'` that reaches the arm-2 emit assertion, discard the temporary product edit, then keep the green run and correct the proof account in `implementation/report.md` and the plan's evidence reference. No new test or runner is needed. Repair routing: this needs only a missing proof capture with existing machinery, so B's repair pass hands it to A under the skill's proof-case/capture exception.

## Verification and scope

- Reviewed the whole diff against all five brief outcomes, design scope and plan D1–D12. The shared `planRun` computes briefs, request identity and keep sets; prep applies that plan. Both paths use `unfinishedUnits`, and deletion enumeration is shared through `pruneTargets`.
- Reviewed the real loaders, `requestIdFor`, projected input hashing, disk-only artifact hashing, request liveness, existing resume path and other outcome consumers. Ordinary callers omit the new option and retain the old path. External plan reads cover sitemap, link plan, dilutors, persona, editorial direction, citations and topic facts. Outcomes, providers, ledger, bodies and evidence remain rooted in the real network.
- Opened `docs/reference-index.md`, `.claude/skills/AREA.md` and `.claude/skills/write-satellite-content/SKILL.md`, including Startup, Contracts and Outputs. No documented behavior changed. No AREA.md is changed or deleted in this diff. No lesson line is removed. The cited outcome-store history agrees that artifact/input drift invalidates completion; this implementation preserves artifact revision checks.
- `check rebase-suite: 0 .../implementation/check-rebase-suite-1794411931849-1412679.log` proves 59 tests on the earlier implementation. It predates the last fixture-writer edit, so it alone does not prove the final test files. B reran the current file instead of accepting that stale proof.
- `check review-b-current-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/content-prep-forecast/implementation/check-review-b-current-suite-1794412155177-1664238.log`: configured setup under the install lock, then the complete prepare-briefs file on the reviewed head. **59 pass, 0 fail**. The baseline arm runs before the forecast scenario arms. C1–C5 positive results pass, including unchanged bytes, title-only surgical emit, network-wide re-emit on inventory change, deletion, external plan roots and no writes.
- `check review-b-satellite-content: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/content-prep-forecast/implementation/check-review-b-satellite-content-1794412242263-1732032.log`: the plan's `bun run test:satellite-content`, **855 pass, 0 fail**, on the reviewed head, using the configured pinned runner. This covers the broader content/outcome consumers and reruns the new cases after the final fixture changes.
- `check review-b-audit-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/content-prep-forecast/implementation/check-review-b-audit-fixtures-1794412319973-1758201.log`: the plan's `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` passes all 248 fixture cases, including real rendered-review prep/resume and outcome invalidation. Log read back with `akrogon log`.
- Configured `checks` receipt `013224df-3f08-49d2-b99f-1e93a7e67326` records setup 0 and cheap 0 at `2588a9caafe7c9d77356dda229783a704119a632`, log `implementation/check-cheap-1794412045193-1528567.log`. That commit and the reviewed head have the same tree, `21c73065628e8b0a79f322c3d097c48fde3cf1ab`; the final commit adds trailers only. No required check is skipped, filtered or disabled by this diff. No full check rerun was needed.
- No proof-command correction is recorded. Running the entire test file and the configured content suite includes every planned selector and case. F1 concerns the missing negative demonstration, not command equivalence.
- `grants: []`, `produces: []`, `env_names: []`. Checks and timing entries are local fixture/test runs, with no model or live stage and no paid/live count owed. No covered operation was launched in review.

## Test-Change audit

Path classification was checked against installed akrogon's `src/test-files.ts`: both `test/prepare-briefs.test.ts` and every file under `test/fixtures/` match. The following are all trailers in the reviewed range.

### 07d1847d5c

- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts new describe content-forecast — settled-run baseline (criterion 1), emit/delete equality against the real run per site (criteria 2+3+5), whole-tree no-write proof (criterion 4), open-cycle covered flag`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/ new — 50-file snapshot recorded at base 5450d748cf under a frozen clock and fixed repo path`

### 16015480b4

- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts content run baseline — repo moved to fixed /var/tmp path under flock (request.json fingerprint hashes absolute brief absPath), produced bytes normalized to <REPO>; fixture re-recorded at base 5450d748cf`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/ re-recorded at base 5450d748cf on the fixed path; .spec/ subtree force-added past .gitignore`

### ad0280b56d

- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts forecast answers arm 2 — adds the missing writeEvidence seed so the asserted five-path delete list is honest; the forecast's four-file answer was correct and no expectation changed`

### 2588a9caaf

- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts fixture SKILL.md writers — add context: fork so contracts:verify accepts the effort pin batch-lane requires; no expectation changed`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.claude/skills/write-satellite-batch/SKILL.md same frontmatter fix in the recorded input`

### 2655f06abf

- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/seo/satellite-network/prep-test-2026-01/unit-outcomes.json recorded at base 5450d748cf on the fixed repo path (normalization + fixed absPath for the fingerprint)`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/request.json same re-recording`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/round-1/content-prep-test-2026-01-r1-b1.json same re-recording`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/round-1/content-prep-test-2026-01-r1-b2.json same re-recording`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/round-1/objective.md same re-recording`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/ledger.json same re-recording`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/satellite-network-config.json same re-recording`
- `Test-Change: .claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/seeded-handoff.json same re-recording`

Judgments:

- `07d1847d5c`: accepted. Adds criterion tests and a new baseline, sourced to C1–C5. No previous assertion is removed.
- `16015480b4`: accepted. The real fingerprint includes absolute brief `absPath`, and persisted handoff/outcome paths also bind the recording root. Fixed path plus normalization addresses that fixture mismatch while preserving a base-code recording and C1's file comparison. The `.spec/` files restore previously ignored snapshot coverage.
- `ad0280b56d`: accepted. C2 requires evidence-file deletion; the scenario expected five files but had seeded only four. Adding `writeEvidence` makes its setup match the unchanged expectation.
- `2588a9caaf`: accepted. The fixture's effort pin requires `context: fork` under the live skill contract. Both fixture writers and the recorded input are updated consistently, with no assertion weakened.
- `2655f06abf`: accepted as citation metadata for the preceding baseline re-recording. It has no tree diff and adds the individual fixture-path citations.

## Nits

None retained.

## Operator actions

None.


## 2026-11-11 check.repair

Head: `2655f06abf8a0b41e2db01affde8bcc9308ad555`, unchanged from both initial reviews. Re-read the brief, design, plan, report and both review files. A has no Fixes. B's F1 is the only Fix, and it requires a missing negative proof capture with an existing case and runner. No product defect needs repair, no operator action is open, and no proof machinery is missing.

No code, tests, plan or design changed, and no commits were made. Keep the existing green criterion, content-suite and audit-fixture evidence recorded above. No rerun is needed for this handoff, and no covered operation was launched. The two concerns in A's review remain deferred Nits; B retains no reusable Nit from its own review.

### Handed to A

- **F1, criterion 2:** missing deliberate-break recording using the existing `forecast answers the real run per site (title, add, drop, sibling)` case and `akrogon run-check --name <label> -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'forecast answers'`. Temporarily omit `site-1/page-new` only from forecast emit output, keep the failure at the arm-2 emit assertion, restore the product code, keep the green result, and correct the proof account. Exception: the criterion lacks only a capture that the existing runner and helpers can produce. No new case or runner is required.


## 2026-11-11 check.review after check.fix

Verdict: **ready**. F1 is resolved. No remaining Fixes, operator actions or retained B Nits.

Prior reviewed base: `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`. Prior reviewed head and handed-off head: `2655f06abf8a0b41e2db01affde8bcc9308ad555`. Repair diff is empty, the worktree is clean, and tree `21c73065628e8b0a79f322c3d097c48fde3cf1ab` remains unchanged. No branch refresh changed either endpoint, so no range-diff is needed. No repair commits or additional Test-Change trailers exist.

Read the updated plan and implementation report, and read both kept logs with `akrogon log`:

- `check fix-omit-added-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/content-prep-forecast/implementation/check-fix-omit-added-red-1794412440099-1960719.log`: reaches the arm-2 emit assertion at test line 3206. Its only missing expected unit is `site-1/page-new`. The earlier request-ID and arm-1 comparisons pass, so this demonstrates the required added-page omission failure.
- `check fix-omit-added-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/content-prep-forecast/implementation/check-fix-omit-added-green-1794412443322-1964160.log`: restored implementation passes the same test, 1 pass and 23 assertions. The report records the temporary emit-filter edit and restoration; the live filter and unchanged git tree confirm restoration. Matching check_end entries in issues/timings.jsonl record exit 1 and exit 0.

The corrected D4 evidence row distinguishes the earlier malformed-request-ID red from this added-page red. The existing planned command and test are unchanged, so no proof-command equivalence correction is involved. No test expectations, helpers or fixtures changed after the green run. This is the missing recording requested by F1, not a new product repair.

Keep the previously reviewed green C1–C5, 855-test content suite, 248-case audit fixture run and configured cheap receipt `013224df-3f08-49d2-b99f-1e93a7e67326` on this same tree. There is no changed input, missing evidence or specific concern requiring another run. No documented behavior changed. No covered launch occurred, and no paid/live count is owed. Request merge.


## 2026-11-11 merge: red verification, repair required

Attempt: `b408459a-666a-4b29-920a-44438be21f96`. Wake: `red`. Rejected run: `0e1951f2-5326-439a-9c82-c217391e23e7`. Rebase target/built_on: `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`. Tested top and current head: `2655f06abf8a0b41e2db01affde8bcc9308ad555`. Worktree clean; the command-applied top is unchanged. No fetch, rebase, repair commit or push by B.

The automatic `akrogon verify --attempt b408459a-666a-4b29-920a-44438be21f96` receipt records setup 0 and merge command **`bun run framework:verify`**, exit 1. Kept output: `implementation/check-verify-1794412858976-2046873.log`, inspected with `akrogon log`. Two failing units:

### F2: Baseline recording branch violates checkout-write isolation

Exact failing configured unit: `hooks:selftest` = `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`.

Its real failing test is `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`. Kept output at lines 9341–9347 reports:

```text
Expected: ""
Received: "checkout-write .claude/skills/write-satellite-content/test/prepare-briefs.test.ts:3141 | fs.rmSync(FORECAST_BASELINE, { recursive: true, force: true });"
```

The suite ends 5021 pass, 1 fail, exit 1. Source: the new `CONTENT_FORECAST_RECORD` branch in the leaf's baseline test removes and rewrites `FORECAST_BASELINE`, which is rooted in the committed checkout. The mandatory static inventory rejects that reachable branch even when recording is not enabled. The baseline is already recorded, and its own test comment says the leaf must not re-record it. This is inside the leaf's diff, so no unrelated-red retry or known-red cover applies. Preserve the baseline comparison and fixture bytes while eliminating the retained checkout-writing recording mode. A must reproduce the rejected-head failure using the existing narrow test runner, for example `bun test --timeout=30000 --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts`, then record green after repair and rerun the affected baseline proof.

### F3: Generated context-loading coverage is stale

Exact failing configured unit: `hooks:verify-libraries` = `bun .claude/hooks/tests/scan-context-loading.ts --check`. The kept output at lines 3136–3138 is:

```text
FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md -> regenerate with bun .claude/hooks/tests/scan-context-loading.ts
Found 1 context-loading failures
```

Source: the leaf adds a nested `test/fixtures/content-run-baseline/.claude/skills/write-satellite-batch/SKILL.md`. `walkSkillFiles` in the existing scanner recursively includes SKILL.md files under `.claude/skills`, so this new fixture changes its generated inventory. The committed coverage no longer matches the scanner's real input. This is a mechanical generator consequence inside the leaf, not a base red. A should reproduce with the exact narrow command, regenerate using the command printed by the scanner, inspect the scoped diff and keep the corresponding green result. Any changed existing test-path artifact needs its source-cited Test-Change trailer.

Both failures are caused by the reviewed diff. No unchanged-head full-suite retry is warranted, and no known-red filing is appropriate. The leaf's previous C1–C5 proofs and F1 resolution remain valid but cannot replace the failed mandatory merge check. No additional failing test or unit is shown in this run. No operator action or paid/live operation is involved.

Disposition: return to check.fix with the rejected run, failing commands, output, base and head recorded above. A reproduces the two units through run-check, repairs them, retains the required proof evidence and reruns verification under the skill's red-merge rules. No merge was attempted.


## 2026-11-11 check.review after red-merge repairs

Verdict: **ready**. F2 and F3 resolved; F1 remains resolved. No remaining Fix, operator action or retained B Nit.

Prior reviewed/rejected head: `2655f06abf8a0b41e2db01affde8bcc9308ad555`. Rejected base and handed-off base: `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`. Reviewed repair head: `a791482f0230999cb8e8fc7bb5c58f66a4a96173`. Worktree clean. B computed `git range-diff 1a3c6108f2fce656983bcc85e29f1a0dca5fc876..2655f06abf8a0b41e2db01affde8bcc9308ad555 1a3c6108f2fce656983bcc85e29f1a0dca5fc876..a791482f0230999cb8e8fc7bb5c58f66a4a96173` through run-check. `check review-b-red-merge-range: 0 .../implementation/check-review-b-red-merge-range-1794413094523-2919705.log`, read back with akrogon log, shows all eight previously reviewed commits unchanged and only the two repair commits added. No main commit or conflict resolution is included as repair.

### Repair judgment

- **F2, b7fe7c34bdf9ba0533f1452a9be5d94423f08c85:** deletes the five-line CONTENT_FORECAST_RECORD branch that could delete/rewrite the committed baseline and return without comparing. The baseline comparison and every fixture byte remain unchanged. No scanner exemption or test weakening is introduced. The existing isolation guard now catches future checkout-write regressions and the baseline always compares.
- **F3, a791482f0230999cb8e8fc7bb5c58f66a4a96173:** adds only the generated second write-satellite-batch row. The scanner recursively discovers the fixture SKILL.md and renders one row for each discovered file, so this generated result matches the real input without changing scanner behavior.

All following logs were read with akrogon log:

- `check fix2-scratch-red: 1 .../implementation/check-fix2-scratch-red-1794412988875-2780315.log`: on the rejected head, the same named scratch-root inventory test reports the same FORECAST_BASELINE checkout-write, 6 pass and 1 fail.
- `check fix2-scratch-green: 0 .../implementation/check-fix2-scratch-green-1794413008677-2804874.log`: the unchanged scratch-root test file passes all 7 tests after repair.
- `check fix2-baseline-suite: 0 .../implementation/check-fix2-baseline-suite-1794413018141-2819506.log`: the planned baseline selector passes, 55 assertions, after both repair commits. This is current proof that removal of recording mode preserves C1's byte comparison.
- `check fix3-coverage-red: 1 .../implementation/check-fix3-coverage-red-1794412989202-2785890.log`: the exact coverage-drift failure on the rejected head.
- `check fix3-coverage-green: 0 .../implementation/check-fix3-coverage-green-1794413008995-2809544.log`: scanner check passes, 100 skills classified, after regeneration.

The implementation report's red-merge section records rejected run 0e1951f2, base 1a3c6108f2, head 2655f06ab, configured `bun run framework:verify` failure and both failing units, then the matching narrow red/green runs, unchanged refresh target and repaired head a791482f0. Together with the exact commands recorded in the preceding merge entry, its references identify the rejected commands and corresponding reruns. No proof-command correction, new test expectation or post-proof test edit is involved. Timing entries confirm the recorded red/green exits.

Current configured-check receipt `9ad319bc-3656-4c32-84ce-a5f16299b7a7` records setup 0 and cheap 0 on exact head a791482f0230999cb8e8fc7bb5c58f66a4a96173, tree 6bebe55ed3508c8c09ddcab1880ba232da4d7d37, kept log `implementation/check-cheap-1794413039450-2822159.log`. This is the leaf check receipt. The failed full merge receipt is not reported as passing; the next merge turn reruns its full suite. The remaining C2–C5 test bodies, product code, helpers, fixtures and inputs are unchanged from their previous green proofs. No further proof rerun is needed for this re-check.

### New Test-Change trailers

- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts content run baseline — removes the CONTENT_FORECAST_RECORD recording branch (merge F2: scratch-root inventory checkout-write); the comparison against the committed fixture is unchanged` — accepted. Cites the real mandatory guard failure, removes the unsafe recording branch, preserves assertions and recorded expectations.
- `Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated — merge F3 coverage-drift; adds the fixture write-satellite-batch row the scanner now finds` — accepted. Cites the real generator drift and exactly the generated row. Both paths match src/test-files.ts. Earlier trailers remain as reviewed.

No AREA.md change, lesson retirement or documented product behavior change occurs in this repair. No covered operation was launched, and no paid/live count is owed. Request merge.


## 2026-11-11 merge retry, attempt cadfd79c

Attempt `cadfd79c-4b37-4b77-b72a-bb1081cc74ea`, automatic rejected run `9ce9d751-54bc-483e-b5bd-9cdc0001e23b`. Base/built_on `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`; tested and current head `a791482f0230999cb8e8fc7bb5c58f66a4a96173`, clean worktree. Exact merge command: `bun run framework:verify`, exit 1, `implementation/check-verify-1794413515403-2981649.log`, inspected with akrogon log.

F2/F3 do not recur. This run instead reports:

- `test:satellite-network`, font gate at the browser boundary > a loaded fallback font with no visible text use refuses: expected Andada Pro refusal, received `send: Target page, context or browser has been closed`.
- `test:satellite-network`, site-design chain stages > a broken fixture package halts the chain at chain-per-site-design-check: timed out after 5000ms.
- `test:remote-image`: the real offline build's `no network attempts during build` failed with `GET /; GET /`. Its earlier `CONNECT cdn.shopify.com:443` refusal belongs to the deliberate proxy-control check and is expected, not a separate regression.

The failing font/design tests, their font/browser/design-chain paths, remote-image runners and package configuration are unchanged in the leaf. The font gate and broken design-package scenario exercise browser/render checks, not content prep or projected unit completion. The remote-image runner exercises Astro image build/proxy behavior and does not import changed content code. No plausible leaf cause is shown. The content suite still passed 855/0 in this run. Apply the lifecycle rule's one retry on unchanged head with `akrogon verify --attempt cadfd79c-4b37-4b77-b72a-bb1081cc74ea`; judge its result before further action. No code changes, fetch or rebase.


### Merge retry result

**Inconsistent:** unchanged-head retry `akrogon verify --attempt cadfd79c-4b37-4b77-b72a-bb1081cc74ea` passed. Receipt `167590b3-7185-4eb2-9931-985078a226a5` records setup 0 and configured `bun run framework:verify` exit 0 on exact head `a791482f0230999cb8e8fc7bb5c58f66a4a96173`, tree `6bebe55ed3508c8c09ddcab1880ba232da4d7d37`. Kept result: `verify verify: 0 .../implementation/check-verify-1794413908730-3703909.log`, read with akrogon log.

The browser fallback-font case, broken design-package case and actual offline remote-image assertions all passed in the retry. Pair this green log with the first red log `implementation/check-verify-1794413515403-2981649.log`. No code, configuration or integration changed between runs. No known-red/base run or base-red issue filing applies to a green retry. Proceed to merged --check under the same attempt.

Completion context gathered: predeploy-replan/ISSUE.md and all three leaf briefs (content-prep-forecast, predeploy-replan-route, replan-walk). This leaf delivers the read-only content emit/delete forecast; the remaining leaves own the preview route and later-step walk. No paid/live proof or resource cleanup obligation was introduced in this pass.

`akrogon phase content-prep-forecast merged --slot B --check --attempt cadfd79c-4b37-4b77-b72a-bb1081cc74ea` returned `ok` for the tested head. All merge gates, including Test-Change citations, accepted. Invoke the command-owned push and move.
