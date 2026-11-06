# Review B: price-cell-evidence

Date: 2026-11-05. Phase: check.review. Verdict: **ready**.

Base: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`.
Reviewed head: `ea5adfcdcabf3480f3698980b3811dafeeb104a3`.

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed independently without reading the peer review. No code edits or commits.

## Contract and scope

- C1. `PRICE_CELL` requires adjacent digits and a supported symbol or standalone currency code. `deriveRelations` searches only `cells.slice(1)`. Numeric dimensions, steel grades and model codes no longer generate parts or `price-of` relations. The added spec-table case checks both absence of those constructs and zero binding findings.
- C2. Code-priced and symbol-priced rows still generate the service/price pair and same-row relation. The new crossed-code-price case rejects both crossed parts. Existing symbol-price crossing tests remain unchanged.
- C3. The negative table includes numeric/model labels, a single-cell model row and `$50` in the first cell with an unpriced second cell. The zero-parts assertion catches a label self-pair and an accidental search of the first cell.
- C4. Explicit refs to absent price parts fail `unresolved-ref`, or `n1-unresolved` on a shared source. The shared case also asserts that the unpriced row stays unbound, distinguishing a dangling ref from the unrelated shared-source slice check.

Traced the live consumers: Gate 12/13's `check-candidate-bindings.js` builds the shared inventory before `checkBinding`; `check-extracted-entries.js` imports the same builder. Its `synthesize` derives `rowsWithParts` and price partners exclusively from inventory parts. With no parts or price relations, extraction cannot recreate the false price findings. No resolver, anchor or action behavior changed.

The product diff changes only `PRICE_CELL` and the table-row price-cell search, within this leaf's owned region. Tests are additions only. No runner, filtering configuration, fixture or existing assertion was changed. Bare-number prices with currency only in the header remain the design's accepted limitation.

Opened the Gate 12/13 instructions in `composition-validator.md`, Candidate Binding in `kit/contracts.md`, the extraction header and the affected area/index entry points. No documented behavior changed. No `AREA.md` occurs in the diff, so no changed-area path listing is required. No lesson removal or lesson claim occurs in the diff.

## Verification evidence

All paths below are under this leaf's `implementation/`. Cited implementation logs were read back with `akrogon log`.

- `check price-cell-cases: 1 .../check-price-cell-cases-1793873298447-2987661.log`: natural base red for the unpriced inventory and dangling refs. This early fixture still contained `| Head | $50 |`; the plan explicitly records its correction to `| $50 | Repair |`. Current assertions and base code independently show the digits-only and first-cell mechanisms.
- `check price-cell-deliberate-break: 1 .../check-price-cell-deliberate-break-1793873304283-2987931.log`: removing the code branch makes both code-price tests red.
- `check price-cell-cases-final: 0 .../check-price-cell-cases-final-1793873380465-2997014.log`: the planned filtered command ran all five current cases, 5 pass and 0 fail.
- `check composition-spine-final: 0 .../check-composition-spine-final-1793873383091-2998888.log`: the planned full-file regression ran 104 tests, 104 pass and 0 fail. Includes the extraction replay and existing crossed-price cases.
- `check cheap: 0 .../check-cheap-1793873407274-3002861.log`: required check passed through `akrogon verify`. Receipt `ac13983e-f9af-4548-a2b2-5f85bb959a31` in the registered checkout's `issues/verify-runs.jsonl` records this exact head, setup exit 0 and cheap exit 0, completed 2026-11-05T10:10:07.313Z. No blocked command or known-red disposition.

The final proof runs occurred after the latest test commit `6fcae04c512dbfb938fdd025718364db03853879` and the product commit. The final commit is empty apart from its message. Planned runner commands and scope match the report, and no proof-command correction is claimed. Existing current evidence suffices, so no test rerun or covered operation was launched. No grants or live/paid activity are present.

Review inspection logs:

- `check review-b-state: 0 .../check-review-b-state-1793873453170-3095986.log`.
- `check review-b-diff: 0 .../check-review-b-diff-1793873459171-3102309.log`.
- `check review-b-contracts: 0 .../check-review-b-contracts-1793873468662-3111950.log`.
- `check review-b-receipt-locate: 0 .../check-review-b-receipt-locate-1793873483673-3130306.log`.
- `check review-b-receipts: 0 .../check-review-b-receipts-1793873498680-3150278.log`.
- `check review-b-evidence: 0 .../check-review-b-evidence-1793873504946-3153475.log`.

## Test-Change trailers

The installed `src/test-files.ts` rule matches `.claude/hooks/tests/composition-spine.test.ts`. Listed trailers in `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071..HEAD`:

1. `6fcae04c512dbfb938fdd025718364db03853879`: `Test-Change: .claude/hooks/tests/composition-spine.test.ts added five price-evidence cases (unpriced spec table, code/symbol-adjacent parts, crossed code-priced bindings, unpriced .price ref unshared and shared); no existing expectation changed`. Its subsequent standalone paragraph prevents this from being a final-block trailer.
2. `ea5adfcdcabf3480f3698980b3811dafeeb104a3`: the identical `Test-Change:` line, correctly in the final trailer block of the empty citation commit.

Both descriptions match the diff and the brief's four outcomes. The additions retain every old regression assertion. No changed or deleted old expectation needs a source justification.

## Merge attempt 15a513c6-015a-4730-b948-ddc5af1dd29e

2026-11-05. Command-applied rebase target: `e429308afb88cc067e2d299964a9519a8dd02725`. Reviewed prior head: `ea5adfcdcabf3480f3698980b3811dafeeb104a3`. Tested rebased top: `cd875f166cbd274fc185dee3eff7d22172767fbf`. Worktree clean. `git range-diff 78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071..ea5adfcdcabf3480f3698980b3811dafeeb104a3 e429308afb88cc067e2d299964a9519a8dd02725..cd875f166cbd274fc185dee3eff7d22172767fbf` marks all three commits equal. No conflict resolution or product repair.

Initial merge receipt `10e7d341-8e03-4bf5-aa43-2eae53c5be74`: `bun run framework:verify`, exit 1. Read back `implementation/check-verify-1793874377882-3467424.log` using `akrogon log`. The failing unit is `test:remote-image` (`node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`): the normal build reports `[FAIL] no network attempts during build: GET /; GET /`. The earlier `CONNECT cdn.shopify.com:443` failure belongs to the deliberate proxy control, which confirms `remote-image proxy control: attempted fetch rejected`. No other unit exits nonzero. The fixture build and HTML assertions finish, so this is a completed assertion failure, not missing runner output.

The remote-image fixture installer, build, template, proxy assertion and package command have no cause in the leaf's two-file diff. Its changes are confined to inventory currency detection and composition tests. Following the unrelated-red rule, launched one unchanged-head retry: `akrogon verify --attempt 15a513c6-015a-4730-b948-ddc5af1dd29e`, run `0ee2b1de-0a46-423d-b572-0ac4b92730e3`.

Inspection evidence: `check merge-b-context: 0 .../check-merge-b-context-1793874409819-3701998.log`; `check merge-b-red-inspect: 0 .../check-merge-b-red-inspect-1793874417165-3703407.log`; `check merge-b-failure: 0 .../check-merge-b-failure-1793874422178-3704159.log`; `check merge-b-red-cause: 0 .../check-merge-b-red-cause-1793874428700-3704766.log`; `check merge-b-network-contract: 0 .../check-merge-b-network-contract-1793874443678-3714010.log`; `check merge-b-owner-briefs: 0 .../check-merge-b-owner-briefs-1793874451307-3716734.log`. These logs are under `implementation/`. Read the completion owner's `ISSUE.md` and all three leaf briefs. No credentials, covered operations or paid proofs needed.

### Retry and known-red result

The unchanged-head retry completed red: receipt `0ee2b1de-0a46-423d-b572-0ac4b92730e3`, exact configured command `bun run framework:verify`, exit 1, log `implementation/check-verify-1793874724915-3705727.log` read back with `akrogon log`. Rebase target remains `e429308afb88cc067e2d299964a9519a8dd02725`, tested head remains `cd875f166cbd274fc185dee3eff7d22172767fbf`.

The image unit passed on retry (`remote-image: all assertions passed`, `Done in 22.89s`). The new failure is `test:cf-workers-deploy`, test `capture enforces its settle bound while a load handler blocks page tasks`, at `deploy-core.test.ts:10275`. Output: `Expected: < 1800`, `Received: 2124`; 574 pass, 1 fail across 11 files, completed in 149.60 seconds. Its invoked test command is:

```sh
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts
```

Ran `akrogon verify --attempt 15a513c6-015a-4730-b948-ddc5af1dd29e --known-red` on the same head: exit 1, `verify known-red cd875f166cbd274fc185dee3eff7d22172767fbf: fail`. The command reused completed green base receipt `bf439328-f5dc-462a-adbc-3ce7a4491cd6` for merge-base `e429308afb88cc067e2d299964a9519a8dd02725`, so no additional base pass ran. Read its log with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/inline-claim-credit/implementation/check-verify-1793874089340-3228094.log`: the same deployment test passes in 548.16 ms, all 575 deployment tests pass, and the normal image unit passes. Runner completeness is established on both sides. The base does not reproduce either failure, so the failing known-red judgment is correct. No base-red filing is justified. The deployment test and its capture implementation have no cause in the leaf diff, but the required merge receipt remains red.

Handoff to A: reproduce and resolve the rejected run's deployment timing failure through the narrow command below on run-check. Do not rerun the whole merge suite on run-check or relax an expectation without its required real source. Record rejected base/head, red reproduction, repair or proof correction, and the subsequent green evidence in `implementation/report.md`.

```sh
bun test --isolate --timeout=30000 -t 'capture enforces its settle bound while a load handler blocks page tasks' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

Additional evidence: `check merge-b-retry-failure: 0 .../check-merge-b-retry-failure-1793874731955-3937109.log`; `check merge-b-known-red: 0 .../check-merge-b-known-red-1793874744410-3937994.log`; `check merge-b-base-evidence: 0 .../check-merge-b-base-evidence-1793874751531-3938488.log`; `check merge-b-handoff-command: 0 .../check-merge-b-handoff-command-1793874759328-3938847.log`.

Merge disposition: handing back through `check.fix`. No product changes, commits, push or merge performed by B.

## Re-check after check.fix, 2026-11-05

Verdict: **ready**. No new Fixes, Nits or operator actions.

Base: `e429308afb88cc067e2d299964a9519a8dd02725`. Prior reviewed merge head and handed-off head: `cd875f166cbd274fc185dee3eff7d22172767fbf`. Current reviewed head: `cd875f166cbd274fc185dee3eff7d22172767fbf`. `git diff cd875f166cbd274fc185dee3eff7d22172767fbf..HEAD` is empty and the worktree is clean. A records no refresh, repair, test edit, expectation correction or proof-command correction. No new range-diff is needed because the base and head did not change. The initial review's four criterion conclusions remain valid, with its existing proofs unchanged.

Confirmed the report records the rejected command `bun run framework:verify`, receipt `0ee2b1de-0a46-423d-b572-0ac4b92730e3`, its base/head and the actual timing failure (`Expected: < 1800`, `Received: 2124`). Read that failing output back with `akrogon log`.

Read back `check merge-red-repro: 0 implementation/check-merge-red-repro-1793874831021-3981148.log`. The exact narrow command from the merge handoff ran on the unchanged rejected head:

```sh
bun test --isolate --timeout=30000 -t 'capture enforces its settle bound while a load handler blocks page tasks' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

It completed with 1 pass, 0 fail, 6 assertions and 416 filtered tests, with the selected test passing in 637.63 ms. This establishes an **inconsistent** result against the kept merge failure, not a product repair. The report's host-load explanation is an inference, not a proven root cause. No new behavior or test was introduced, so a repair red/green pair or proof-command correction is not required.

Current required leaf-check receipt `082a4a75-eb8c-4a08-87dc-86c77beeee37` records this exact head/tree, setup exit 0 and `bun run framework:verify:cheap` exit 0, completed 2026-11-05T10:34:22.075Z. Read its log back: `check cheap: 0 implementation/check-cheap-1793874862059-3988064.log`. No blocked check or known-red acceptance is claimed. The earlier full merge receipts remain red and require fresh merge verification. The narrow green run does not replace a merge receipt.

Trailers in `e429308afb88cc067e2d299964a9519a8dd02725..HEAD` remain:

- `da3784655ff8e91e32c12d9ff0a09e36eadfa8e8`: `Test-Change: .claude/hooks/tests/composition-spine.test.ts added five price-evidence cases (unpriced spec table, code/symbol-adjacent parts, crossed code-priced bindings, unpriced .price ref unshared and shared); no existing expectation changed`. The subsequent standalone paragraph keeps this outside the final trailer block.
- `cd875f166cbd274fc185dee3eff7d22172767fbf`: the identical line in the final trailer block of the citation commit. Its description still matches the added cases and unchanged old assertions under `src/test-files.ts`.

No documented behavior changed. Reopened Gate 12's documented contract. No `AREA.md`, lesson removal, grants or live/paid activity in this empty repair diff. No reusable Nit is held. No further test rerun is warranted by the unchanged code and current evidence.

Inspection evidence, all under `implementation/`: `check recheck-b-context: 0 .../check-recheck-b-context-1793874887020-4059564.log`; `check recheck-b-diff-receipt: 0 .../check-recheck-b-diff-receipt-1793874896515-4069533.log`; `check recheck-b-green-evidence: 0 .../check-recheck-b-green-evidence-1793874905971-4083927.log`.

## Merge attempt 1b3ed40d-73cf-4826-a39a-0be4c0feaac7

2026-11-05. Command-applied rebase target `3ff14bdc6ab975539adebda4fbbb05b5120561ba`, prior base/head `e429308afb88cc067e2d299964a9519a8dd02725` / `cd875f166cbd274fc185dee3eff7d22172767fbf`, applied top `65117f2bb923d6a0de412dabea48ec48a15e843a`. Computed range-diff: all three leaf commits equal. Product diff still changes only currency detection and the non-label cell search, alongside the five added tests. No conflict resolution or product repair.

Land run completed full `bun run framework:verify` green, merge receipt `0393b029-3d0f-4410-a085-5c54748de1f5`, setup exit 0, verify exit 0, finished 2026-11-05T10:57:36.862Z. Read its log with `akrogon log`: `implementation/check-verify-1793876256074-510114.log`.

The wake=gate refusal required a final-block `Test-Change:` citation for `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`. Added empty commit `e6b9a72ed706f5713c0e9a585a2a1ca27321d6c5` carrying that exact path, citing Tamdoma/tamdoma-framework#557 and brief AC1-AC4, and explaining the price fix and preservation of upstream heading-only resolution. No files or test expectations changed. Both old and new heads have tree `4fd2befdd20a92896f9c1d8d395fbd63c6a67619`.

Ran `akrogon verify --attempt 1b3ed40d-73cf-4826-a39a-0be4c0feaac7`: `reuse receipt 0393b029-3d0f-4410-a085-5c54748de1f5 tree=4fd2befdd20a92896f9c1d8d395fbd63c6a67619`. Ran `akrogon phase price-cell-evidence merged --slot B --check --attempt 1b3ed40d-73cf-4826-a39a-0be4c0feaac7`: `ok`. Worktree clean. Completion owner's ISSUE.md and all three leaf briefs read. No advisory failures, operator actions or covered proof operations.

Kept/read-back evidence: `check merge-gate-trailer: 0 implementation/check-merge-gate-trailer-1793876304482-739066.log`; `check merge-gate-final-state: 0 implementation/check-merge-gate-final-state-1793876310720-740170.log`.
