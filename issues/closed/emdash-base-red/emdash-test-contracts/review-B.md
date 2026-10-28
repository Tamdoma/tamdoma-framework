# Review B: emdash-test-contracts

Date: 2026-10-27. Phase: check.review. Verdict: **ready**.

Base: `022d40cf15ac530c38067dde918be9600bbf799d`
Reviewed head: `737e0158356b2a21494be98df870a0d1007fe82b`

## Findings

No Fixes, Nits, unresolved questions, or operator actions. Reviewed independently without reading the peer's review. The complete diff matches the four owned files and the plan. No product code, fixtures, runner configuration, package scripts, or existing tests were deleted or disabled.

## Criteria

- C1: The shared content fixture and both import setup calls pass their copied fixture's existing `inputs/composition-maps` directory. The required flag and conversion-fit implementation remain unchanged. The recorded whole-file run reaches all content and import cases that the baseline setup failures hid.
- C2: The seed test names both gallery sources, their alt text, SHA-1 string length, positive byte size, and nonempty usages. Expectations are literal and independent of `offerMediaPlan`; source order matches the unchanged producer and the fixture declares both images.
- C3: The fetch stub matches GET `/` exactly and returns 200 with `text/html`. `stubLaunchDeps` does not inject `checkLiveness`, so the real post-import probe executes before gate closure. The launch assertion reaches `gateClose`, and the added unstubbed-path case verifies the unchanged 404 default.

No documented behavior changed. Read `docs/reference-index.md`, the skill entry point, `subroutines/convert.md`, and `subroutines/launch/launch.md` against the live producer and launch flow. No `AREA.md` or lesson file changed.

## Test-Change trailers

All four existing paths match the rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` through their `test` path segment. These are all trailers in `022d40cf15ac530c38067dde918be9600bbf799d..HEAD`:

1. T1, `2e08d03b3026752cc19fa52801f6125898929288`:
   `Test-Change: .claude/skills/dev-build-emdash/test/helpers/content-fixture.ts supplies the fixture's inputs/composition-maps dir to write-profile, required since product commit 65c9ec983.`
   Accepted: the cited commit adds the required argument and fit check before writes.
2. T2, `3a9145c90f392ca018bb5007eef1072d743af72d`:
   `Test-Change: .claude/skills/dev-build-emdash/test/import.test.ts supplies the fixture's inputs/composition-maps dir to write-profile in both calls, required since product commit 65c9ec983.`
   Accepted against the same live required-argument contract, including the media-less variant's own copied directory.
3. T3, `79397134dc21958e37fd57d091484048ebe70ad8`:
   `Test-Change: .claude/skills/dev-build-emdash/test/build-seed.test.ts names gallery-1 and gallery-2 by source with their metadata, matching the shared fixture's two gallery images since product commit 7a10e4153.`
   Accepted: the cited fixture diff adds gallery-2 with the asserted alt text. The old count contradicts the real shared input.
4. T4, `737e0158356b2a21494be98df870a0d1007fe82b`:
   `Test-Change: .claude/skills/dev-build-emdash/test/route-cli.test.ts answers GET / with 200 text/html for the liveness probe added in product commit 0af9d2af5, keeps the 404 fallthrough, and adds one assertion that unstubbed paths still return 404.`
   Accepted: the cited commit wires the real post-import liveness probe and smoke persistence before close. The additional assertion covers brief criterion 3 and plan D8.

## Verification evidence

- E1: Read back `implementation/check-emdash-six-file-red-baseline-1793119004436-921851.log` with `akrogon log`. Recorded command result: `check emdash-six-file-red-baseline: 1`. Base result: 35 pass, 6 fail, 104.34s. The failures are the four setup failures, stale media count, and the real liveness probe receiving 404.
- E2: Read back `implementation/check-emdash-six-file-green-1793119740875-1088702.log` with `akrogon log`. Recorded command result: `check emdash-six-file-green: 0`. Head result: 66 pass, 0 fail, 596 assertions, 478.14s. All six planned files ran whole through the exact planned `bun test --isolate ./...` command. No proof-command correction, filtering, skipped test, or newly exposed failure. The run follows the final test/helper changes on committed head `737e0158`; no subsequent code changes exist.
- E3: Required `akrogon verify` receipt `b817b3f6-25f6-4ce2-9183-c450918f5b6c` in the registered checkout's `issues/verify-runs.jsonl` records setup 0 and cheap 0 on the reviewed head, ending `2026-10-27T16:49:32.978Z`. Read its kept log with `akrogon log`: `implementation/check-cheap-1793119772976-1376811.log`. No required check is red.
- E4: Review inspection receipts, all read back with `akrogon log`: `check review-b-context: 0 implementation/check-review-b-context-1793119814991-1491558.log`; `check review-b-trace: 0 implementation/check-review-b-trace-1793119852917-1496457.log`; `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1793119870598-1497962.log`. These establish the full diff and trailers, cited source commits, fixture paths, live liveness wiring, clean worktree, unchanged head, and passing `git diff --check`.

Reused the current completed proof and verify receipt because neither code changes nor a specific concern required rerunning them. A diagnostic search for a nonexistent akrogon source glob exited 2; the corrected search and source reads succeeded. It was not a test or configured check failure.

The proof covers the six named files. It makes no claim about the complete conversion directory. No reusable Nit remains to record as a lesson.

## Merge attempt bb40a37d-53cf-4608-b286-14ecd7dab819

Date: 2026-10-27. Rebase target: `0b22b21f8829ccfc1b04db943e69617c7927cc20`. Prior reviewed head: `737e0158356b2a21494be98df870a0d1007fe82b`. Applied and tested top: `018c151e5fa28071377670665447ffee55ebfcec`.

M1: The command already applied the rebase. B did not fetch or rebase. `git range-diff 022d40cf15ac530c38067dde918be9600bbf799d..737e0158356b2a21494be98df870a0d1007fe82b 0b22b21f8829ccfc1b04db943e69617c7927cc20..HEAD` shows all four commits unchanged (`=`). The worktree is clean and the diff remains confined to the four reviewed test files. Evidence, read back with `akrogon log`: `check merge-b-red-state: 0 implementation/check-merge-b-red-state-1793121364882-2125149.log`.

M2: The command's merge verification run `9c4cd020-6bd0-4dd9-83a2-381e46b83ec1` ran `bun run framework:verify` on that top, setup 0, verify 1, from `2026-10-27T16:54:42.784Z` to `2026-10-27T17:15:34.756Z`. Read its log with `akrogon log`: `implementation/check-verify-1793121334044-1526759.log`.

The failing unit is `bun run test:e2e:emdash-kit`, which invokes:

```sh
sh -c 'out=$(mktemp -d "${TMPDIR:-/tmp}/e2e-emdash-kit-XXXXXX") && printf %s\\n "e2e evidence: $out" && playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --output="$out"'
```

Failure: `emdash-kit e2e > routing and SEO head`, beforeAll at `e2e.spec.ts:202`, `pollUntil timeout on http://127.0.0.1:42547/: last=connection refused`. The run reports 1 failed and 15 did not run, then `framework:verify:core` and `framework:verify` exit 1.

M3: No plausible cause exists in this leaf's diff. The failing suite copies `dev-build-astro/test/emdash-kit/site` and starts the unchanged kit local server, rather than using any of the four edited emdash conversion test files. The apparent remote-image failure message is its intentional proxy control: `proxy-control.js` requires that child to exit 1 and then succeeds. Evidence, read back with `akrogon log`: `check merge-b-failure-boundary: 0 implementation/check-merge-b-failure-boundary-1793121405244-2129824.log`.

M4: The required unchanged-head retry, `akrogon verify --attempt bb40a37d-53cf-4608-b286-14ecd7dab819`, completed green. Receipt `ddc2b20d-a77e-453f-9ed6-69ef8a3543d6` records the same head and tree, setup 0, `bun run framework:verify` exit 0, from `2026-10-27T17:16:32.967Z` to `2026-10-27T17:37:44.182Z`. Output: `verify merge 018c151e5fa28071377670665447ffee55ebfcec: green`. Read back its log with `akrogon log`: `implementation/check-verify-1793122663706-2125715.log`; all 16 EmDash kit browser tests pass, including `routing and SEO head`.

Disposition: **inconsistent** initial verification, supported by the red M2 and green M4 logs on the identical tree. No repair, known-red comparison, or base-red filing is warranted. Proceed to the merge gates on the green receipt.

M5: `akrogon phase emdash-test-contracts merged --slot B --check --attempt bb40a37d-53cf-4608-b286-14ecd7dab819` returned `ok`. After gathering the completion owner's brief, the corresponding `merged` call exited 0 and printed `moved merged`, `issue complete emdash-base-red`, and `deployed 0b22b21f8829..018c151e5fa2`. The command pushed the tested head and moved the issue to `issues/closed/emdash-base-red`. B made no code changes or commits during merge.
