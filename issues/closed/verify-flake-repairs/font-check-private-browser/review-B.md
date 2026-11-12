# Review B

2026-11-11, slot B, initial `check.review`. Reviewed independently without reading A's review.

Base: `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`.
Reviewed head: `ff949b2453138dbcb907b918deba94e9fe2025c9`.
Worktree was clean. Verdict: **fix**.

## Finding

### F1 — Criterion 3's failure-exit cleanup proof is incomplete

Location: `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts:356–378,409–426`.

Brief criterion 3 requires the owned browser to stop answering and both runtime paths to disappear after acceptance and failure, and explicitly extends that outcome to the Chrome version read. The version-read subcase exercises only a successful `--version`. There is no version-read launch-failure or post-launch read-failure case. The font-refusal subcase checks directory removal only, without observing the launched browser's port and checking that it stopped answering. Directory removal alone does not establish that a browser stopped.

Consequence today: the reported C3 completion exceeds what the saved proof observes. A cleanup failure confined to version discovery errors, or a live browser surviving font refusal after its profile directory is removed, would not be caught by these cases. This blocks on the explicitly required cleanup outcome, not on a speculative product defect. The current product's `finally` blocks look correct on inspection.

Required repair: use the existing real-browser runner, runtime capture, port observation and executable-shim machinery to cover Chrome-version launch failure and a failing `--version` after launch, and observe browser shutdown after font refusal. Assert the expected halt code, runtime removal and, wherever a browser launched, its live-then-closed port. Keep the output of a current planned proof run. This lacks cases/captures only, not proof machinery, so it falls under the repair skill's handoff-to-A rule.

## Implementation and contract review

`assertSiteFonts` and `chromeVersion` launch through the existing helper and release the returned owner in `finally`. The Playwright connection and pages belong to that owner's port. The sole remaining `blepsis` call is `--version`; no unscoped launch, quit or tab operation remains. Font evidence collection, `document.fonts.ready`, platform-font evidence and Lighthouse-major refusal remain intact. `main` records `chromeVersion()` and sets the pinned `CHROME_PATH` first, with `CDP_BROWSER_BINARY` retaining precedence through the helper. The capture manifest is untouched. No product defect found in these paths.

Read `docs/reference-index.md`, `.claude/workflow/AREA.md`, and the capture entry in `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`. No documented behavior changed beyond the owned script's updated browser-ownership header. No `AREA.md` is changed in the diff.

The extracted fixture preserves the former fixture's render, validation and assertions. Existing font cases and recapture expectations remain unchanged. No configured runner, filter, skip or dependency configuration changed. The 120-second `goto` bound is explicit in the report and the final owning-suite run exercises it.

## Verification evidence

Read the kept logs back with `akrogon log` and checked their timing records in `issues/timings.jsonl`:

- `implementation/check-base-private-browser-1794414865696-1562574.log`: exit 1. The shared-owner overlap loses the held navigation (`net::ERR_ABORTED`, followed by `Target.createTarget` failure), and the bystander assertion observes its browser gone. Establishes the original ownership defect.
- `implementation/check-base-chromeversion-chrome-path-1794414923676-1649358.log`: desktop version `156.0.8078.79`, shim marker absent. Establishes the old version read ignoring `CHROME_PATH`.
- `implementation/check-private-browser-rebased-1794416769557-4179521.log`: exit 0, five tests pass, including both overlap outcomes, bystander survival and binary precedence.
- `implementation/check-satellite-network-suite2-1794417414196-672019.log`: exit 0, 198 tests across 37 files. Includes the latest private-browser cases, all existing font refusals, recapture refusal, capture integration and Chromium-major refusal. This is later than the final timeout change and includes all cases of the plan's C5 command through the unchanged owning runner.
- `implementation/check-cheap-1794417439044-1023350.log`: exit 0 in the timing record, matching the report's green `akrogon verify` on the reviewed head. Earlier failing witness/suite runs were followed by implementation or fixture changes and the final green run above.

C1, C2, C4 and C5 have saved passing browser-boundary evidence; C6 passes code inspection. C3 is blocked by F1. No rerun was needed to establish a missing case. No paid or covered live operation was launched by this review; the leaf's local browser tests consume no grants.

## Test-Change trailers

Checked `<base>..HEAD` against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All three affected test paths match its `test` path-segment rule.

`cb8f8835598e2ddd873317249c195be4511a444a`:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts new — overlap, bystander, cleanup and binary-pick witnesses for font-check-private-browser criteria 1-4 plus the kept CHAIN_CHROMIUM_MISMATCH case (criterion 5)
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-font-fixture.ts new — rendered-site fixture extracted verbatim so both font-boundary test files share it
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts refactored — fixtureSite moved to chain-font-fixture.ts, behavior unchanged (font-check-private-browser)
```

These match the brief's outcomes and the unchanged extracted assertions. No old expectation was weakened or removed.

`ff949b2453138dbcb907b918deba94e9fe2025c9`:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts mechanics repair — the gate serves the dist tree directly (the upstream fetch died mid-suite), hold-kill mode observes DevToolsActivePort before the navigation refusal, and the concurrent rejection is captured manually because expect().rejects spins a nested loop that froze outer continuations; every criterion assertion unchanged
```

The final diff changes fixture transport and navigation-failure observation while retaining the required outcomes. The report cites the failed implementation runs as its source, and the final owning-suite run includes this revised test. No proof-command correction or planned-case filtering occurred. F1 remains a completeness gap rather than an unauthorized expectation change.

## Operator actions and nits

None. No lesson removals or reusable Nits to record.

## 2026-11-11 check.repair

Started from reviewed head `ff949b2453138dbcb907b918deba94e9fe2025c9`. Read both initial reviews. Finding references below include their review seat because both reviews use F1.

### Repaired: review-A F1

- Reproduction commit: `fa53bfff2668ee2947645a1de98670d5c05e5187`. The test delegates the connection to real Chromium, disconnects that CDP connection before handing it back, and invokes the real `assertSiteFonts`. Only the connection boundary is intercepted; the font check is not mocked. Before the repair it throws `undefined is not an object (evaluating 'browser.contexts()[0].newPage')` instead of the required navigation refusal. The commit's `Test-Change` trailer cites review-A F1 and its lost-CDP source.
- Product repair commit: `c9c1ac5279596ecefc364c1cf4d5e12d47784f3b`. Moved context access and `newPage()` into the existing navigation-error catch. All page-opening failures now receive the same `CHAIN_FONT_REFUSED <site> <url>: browser navigation failed:` classification as `goto` failures. Existing owner cleanup stays in place.
- Setup receipt: `check repair-setup: 0 implementation/check-repair-setup-1794417770167-1635442.log`, using the configured locked install command.
- Red before the product repair: `check repair-page-open-red: 1 implementation/check-repair-page-open-red-1794417820664-1705042.log`.
- Green after the product repair: `check repair-page-open-green: 0 implementation/check-repair-page-open-green-1794417839120-1736956.log`.
- Both reproduction runs use `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts --test-name-pattern 'a CDP connection lost before opening a page'`. Their output was read back with `akrogon log`.
- Current planned proof on committed head `c9c1ac5279596ecefc364c1cf4d5e12d47784f3b`: `check repair-planned-font-proofs: 0 implementation/check-repair-planned-font-proofs-1794418022912-1767223.log`; 16 pass, 0 fail across three files, 174.03 seconds. Read back with `akrogon log`. Command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts`. This is the plan's unchanged C5 command and includes its C1–C4 cases, all originally authored by A, plus B's reproduction. Those existing planned cases pass after the product repair. C6 still passes code inspection. C3's missing cases remain explicitly handed to A below.

### Handed to A

- **review-B F1, criterion 3**: the existing Bun browser-boundary runner, `RuntimeCapture`, `watchPort`, gate server and executable shims can exercise the missing Chrome-version launch failure, post-launch version-read failure, and live-then-closed browser after font refusal. This is missing cases/captures only, so check-issue's explicit proof-case exception assigns it to A. No absent machinery, dependency on another leaf, or operator action prevents those cases. Rerun the planned proof and owning suite after adding them.

No other blocking finding remains for B to repair. Review-A N1–N3 remain deferred Nits, with no adjacent mechanics or comment edits in this pass. No operator actions, covered live operations or paid calls. The brief, design and plan are unchanged. No `akrogon verify` or merge checks are run for this handoff to `check.fix`.

## 2026-11-11 check.review after check.fix

Verdict: **ready**. Both earlier Fixes are resolved. No defect introduced by the repair and no new Nit found.

### Reviewed scope and rebase

Prior reviewed base/head: `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc` / `ff949b2453138dbcb907b918deba94e9fe2025c9`.
Handed-off base/head: `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57` / `690ca46038c609a7901c3954be28f18c47ee769b`.

Computed the required range comparison independently: `git range-diff 8f33da9f14..ff949b2453 46f03ccc3a..690ca46038`.
Receipt: `check recheck-repair-range: 0 implementation/check-recheck-repair-range-1794418689114-3228129.log`, read back with `akrogon log`.

Both original commits compare equal after rebase. The added commits are B's reproduction (`9f86c7aa30`, formerly `fa53bfff26`), B's page-opening repair (`ee9e1bb794`, formerly `c9c1ac5279`) and A's cleanup cases (`690ca46038`). Reviewed those additions only, including the complete added test diff. The upstream renderer and recorded-manifest changes belong to main and are not repair changes. The worktree is clean.

### Findings resolved

- **review-A F1**: context lookup and `newPage()` remain inside the navigation-error catch. The real-browser disconnect reproduction passes in the final owning-suite run, preserving `CHAIN_FONT_REFUSED` for the failure that previously escaped unclassified. The earlier red/green reproduction evidence remains valid for the unchanged repair.
- **review-B F1**: font refusal is now held at an HTTP gate, with one private runtime and its DevTools port observed before releasing it to refuse; both runtime paths and the port are checked gone afterward. `chromeVersion` now has a missing-binary case asserting `CHAIN_VERSION_DISCOVERY` and runtime cleanup, plus a real launched Chromium with a failing `--version` shim, its port observed before the refusal and checked closed afterward. These complete the requested criterion-3 observations using the existing runner and helpers. The version-shim comment also now names the variable actually set (review-A N3).

No existing outcome was weakened or removed. No runner, fixture dependency, skip/filter configuration, plan command or blocking policy changed. No documented behavior or `AREA.md` changed in this repair. No additional B Nits or reusable lessons arise from this repair review.

### Current verification

Read all cited proof logs back with `akrogon log` and checked their exits and order in `issues/timings.jsonl`.

- `check c3-break-version-launch: 1 implementation/check-c3-break-version-launch-1794418167446-2282967.log`: the new missing-binary case goes red when launch refusal is deliberately swallowed. The log names the case and the incorrectly resolved promise.
- `check c3-break-no-closebrowser: 1 implementation/check-c3-break-no-closebrowser-1794418174468-2334119.log`: removing owner cleanup leaves a runtime present and makes the cleanup case red.
- `check c3-added-cases-green: 0 implementation/check-c3-added-cases-green-1794418272609-2344961.log`: the plan's unfiltered private-browser-file command passes all six tests after the additions.
- `check satellite-network-suite3: 0 implementation/check-satellite-network-suite3-1794418626981-2507773.log`: the configured `bun run test:satellite-network` command runs all 199 tests across 37 files and passes, including the expanded cleanup case, disconnect reproduction, both overlap outcomes, bystander survival, binary selection, existing font refusals, recapture and capture integration. This current owning-suite run includes every case of the plan's C5 command and follows the latest committed test/helper change. No proof-command correction was needed.
- `check cheap: 0 implementation/check-cheap-1794418651159-3098997.log`: the configured check completes successfully. Its logged baseline/head are `46f03ccc3a` / `690ca46038`, agreeing with the report's green `akrogon verify` and the handed-off head.

The saved evidence is current and sufficient, so no browser proof rerun was needed in this re-check. C1–C5 are supported by the current owning-suite run, and C6's ownership code shape is unchanged except for the repaired refusal catch. No covered live operation or paid launch occurred in review, and no operator action remains.

### Repair Test-Change trailers

The original trailers remain covered by the initial review; range-diff confirms those commits unchanged. The added trailers below both match `src/test-files.ts` through the `test` path segment:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts review-A F1: losing the private Chromium CDP connection before opening a sampled page must retain the existing CHAIN_FONT_REFUSED navigation refusal
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts check.repair handoff — criterion 3's missing version-read failure cases and refusal-time port witness, written on the existing gate/RuntimeCapture/shim machinery B named (brief done-criterion 3)
```

The first cites the reviewed lost-connection defect and adds its reproduction. The second cites the explicitly handed-off criterion-3 gap and adds the requested observations. Both sources support their changes, and current green evidence runs the final assertions.
