# Review B — blepsis-link

Date: 2026-10-04. Phase: check.review. Verdict: **fix**.
Base: `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`. Reviewed head: `e6ccdc6856a656bce3911f0df34ca7c352b51b20`. Worktree clean before and after probes.

## Scope and grounding

Read akrogon config/status, brief.md, design.md, plan.md including implementation notes, implementation/report.md, the spawned-caller worker brief (brief-2.md), check-issue/ponytail.md, the affected area indexes, browser-default.md, the browser connector and pack invocation contracts, and the changed callers, policy, validators, fixtures, test expectations and documentation. Debate is disabled, so positions-B.md/rebuttal-B.md do not exist. No peer review was read. No AREA.md is changed in the diff.

The deleted engine and moved specs match D16. Exact bare blepsis, legacy direct-script rejection, segment precedence, skill allowance and unresolved-indirection fixtures match D3. Ops-table parity includes extract_text_style_evidence. Teardown now opens actual targets through isolated helpers and closes them in finally. The documented behavior changes are the installed CLI, environment names, removed path flags and renamed blueprint phase, reviewed against the connector and browser-default contracts.

## Fixes

### F1 — Both replay drivers omit the missing-blepsis install message

Locations: `.claude/workflow/scripts/run-satellite-live-replay.ts:951` and `.claude/workflow/scripts/run-satellite-update-replay.ts:836`.

Source: the existing satellite live/update replay integrations call measureContrastPages while writing audit evidence for built fixture sites. On a consumer without blepsis on PATH, the new Bun.spawn executable cannot resolve. Neither driver translates that ENOENT into the install message. The live driver's exported writeAuditEvidence boundary was invoked with a representative built-site/sitemap/tokens contract and PATH=/nonexistent. It produced:

```json
{"name":"Error","code":"ENOENT","message":"Executable not found in $PATH: \"blepsis\"","installMessage":false}
```

Log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.79wTpjsi2U/missing.log` (probe exit 0 after recording the expected error). Update has the same unhandled spawn and exit handling. Its runReplay call sites reach writeAuditEvidence at lines 1377 and 1807. The live CLI's outer catch prints only the error/stack and exits 1.

Consequence today: replay users receive a raw missing-executable failure without the installation action required by the brief, design G6 and plan D4. This violates the universal missing-tool message contract and criterion 6. Add a boundary regression for the missing executable, then surface D2's install message on stderr for both drivers without fallback.

### F2 — Required real caller proofs are incomplete

Location: `implementation/report.md:21` and plan verification criterion 4.

Criterion 4 requires the executable caller contracts to run against installed blepsis. The report records only teardown liveVerify for that criterion. Its test:changed summary mentions rendered-review suites but supplies no successful real `type` call through draft-script-shared, successful `render_pdf` through press-release-deliverables, or `extract_text_style_evidence` through a replay driver. The PR prompt test substitutes a PATH fake. The press-release-deliverables tests reject bad dates before rendering. Running the moved Playwright specs against fabricated site contracts does not exercise the replay driver's contrast spawn.

Consequence today: op/argv/output drift in those converted integrations remains unchecked at the real CLI boundary, contrary to criterion 4 and design's explicit real-spawn requirement. This is a material verification gap, not a request for extra cases. Record those required caller runs and parsed outcomes under the existing grant. The earlier chart's direct-op battery is useful CLI evidence but does not prove the converted callers. Required live proof belongs to A under the check.repair handoff rule.

### F3 — Isolated caller cleanup leaves scratch runtimes after success and failure

Location: `.claude/skills/_shared/libraries/page-measure.mjs:348-352` and plan/brief criterion 8.

Source: the page-measure helper lifecycle used by capture/render consumers. Under the readiness grant, launchIsolatedBrowser started a scratch Chrome and capturePage loaded a local 127.0.0.1 fixture. Success used width 360. Failure used width 0 and caught the real set_viewport error. Both paths called closeBrowser in finally. After 500 ms, no process had that scratch user-data-dir, but the runtime still existed. The residual tree contains browser-profile/Default/Cache. closeBrowser requests SIGKILL and removes the tree without awaiting browser shutdown. This is consistent with browser subprocesses writing during teardown, but the exact writer was not identified.

The first success-only assertion failed for `/tmp/page-measure-8gEx19`. A second probe reproduced leftovers on both paths at `/tmp/page-measure-1v20B1` and `/tmp/page-measure-aFDSKV`. The final asserting comparison command reproduced both at `/tmp/page-measure-MRlgjm` and `/tmp/page-measure-qz3uam`, exit 1: `scratch runtime survives closeBrowser`.

Consequence today: converted callers leave scratch browser profile/cache directories. Criterion 8 explicitly requires both process and runtime absence after success and failure. Fix the lifecycle and leave a check that catches this failure. Do not report an anchor-present LIVE_VERIFY_FAILED as cleanup proof: it tests link detection, not absence.

## Verification evidence and base comparison

Implementation evidence reused without rerunning unrelated checks: hooks:selftest 2051 pass/0 fail, hooks:parity 17/17, contracts:verify and hooks:typecheck green. The report records targeted caller fixture suites and moved replay spec smoke runs. git diff --check is clean. The grep sweep contains only rejection machinery/fixtures, unchanged blepsis socket references and historical external leaf IDs, with no old browser routing. `.claude/browser-core` is absent. Schema and test changes match the cutover outcomes. No merge_checks were run.

Because shutdown code predates this leaf, the cleanup probe was compared with base using the identical command and arguments in each checkout:

`node /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.gZTRl8b4Un/check-cleanup.mjs`

Leaf cwd was the blepsis-link worktree. Base cwd was detached `89714d0ae240fee67b54db5d9d0f5585e83a4a0a` at `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.BelKAq2sem`. Installed base dependencies with `bun install --frozen-lockfile`, exit 0, log `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.Xgz7aya6jS.install.log`. Both runs used the same Node v26.10.0, inherited TMPDIR, Chrome discovery, loopback fixture and helper calls. Both terminal statuses were captured before printing logs. Leaf exited 1 on the runtime-absence assertion. Base exited 1 earlier on browser-core navigate / daemon_start_failed because its socket path under inherited TMPDIR exceeds 107 bytes. That different base failure does **not** explain the leaf's cleanup failure, so it does not establish the base-failure stop comparison. No claim that F3 is newly introduced is made. Criterion 8 remains unmet on the reviewed head. The detached base checkout was removed before this outcome.

Leaf log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.gZTRl8b4Un/leaf.log`.
Base log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.gZTRl8b4Un/base.log`.
Additional lifecycle log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.sG27e7dq2l/lifecycle.log`.
First failed absence assertion: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.CU2xZYJkX6/cleanup.log`.

### Leaf terminal output

```text
{"event":"created","fail":false,"runtime":"/tmp/page-measure-MRlgjm","profile":"/tmp/page-measure-MRlgjm/browser-profile","pid":4034292}
{"fail":false,"runtime":"/tmp/page-measure-MRlgjm","processes":0,"pathExists":true}
{"event":"manual_absence","fail":false,"pathExists":false,"processes":0}
{"event":"created","fail":true,"runtime":"/tmp/page-measure-qz3uam","profile":"/tmp/page-measure-qz3uam/browser-profile","pid":4035864}
{"fail":true,"runtime":"/tmp/page-measure-qz3uam","processes":0,"pathExists":true}
{"event":"manual_absence","fail":true,"pathExists":false,"processes":0}
node:internal/modules/run_main:111
    triggerUncaughtException(
    ^

AssertionError [ERR_ASSERTION]: scratch runtime survives closeBrowser

true !== false

    at file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.gZTRl8b4Un/check-cleanup.mjs:31:8
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5) {
  generatedMessage: false,
  code: 'ERR_ASSERTION',
  actual: true,
  expected: false,
  operator: 'strictEqual',
  diff: 'simple'
}

Node.js v26.10.0
```

### Base terminal output

```text
{"event":"created","fail":false,"runtime":"/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-h2eyYw","profile":"/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-h2eyYw/browser-profile","pid":4037374}
file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.BelKAq2sem/.claude/skills/_shared/libraries/page-measure.mjs:271
    throw new Error('browser-core ' + args[0] + ' failed: ' + (r.stderr || r.stdout || 'exit ' + r.status).trim());
          ^

Error: browser-core navigate failed: Error: Daemon failed to start — the daemon holds the session for reuse; no approval dialog exists on this path
{"name":"BrowserCoreError","code":"daemon_start_failed","retryable":true,"message":"Daemon failed to start — the daemon holds the session for reuse; no approval dialog exists on this path","context":{"targetId":"6C989FDD521E1C701F339E9528138EE7","sp":"/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-h2eyYw/browser-core-6C989FDD521E1C701F339E9528138EE7.sock"}}
    at bcOk (file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.BelKAq2sem/.claude/skills/_shared/libraries/page-measure.mjs:271:11)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async navigateTab (file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.BelKAq2sem/.claude/skills/_shared/libraries/page-measure.mjs:355:3)
    at async openPage (file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.BelKAq2sem/.claude/skills/_shared/libraries/page-measure.mjs:361:3)
    at async measureOnce (file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.BelKAq2sem/.claude/skills/_shared/libraries/page-measure.mjs:399:18)
    at async file:///tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.gZTRl8b4Un/check-cleanup.mjs:18:12

Node.js v26.10.0
```

## Grant use and cleanup

Grant: readiness.yaml grants[0], approved operator 2026-10-04. Operation/target/identity matched its local scratch Chrome, isolated runtime, design-inventory ops and loopback fixture bounds. Identity: local OS user ivan, no credentials. No operator tab was driven. Retained resources: none.

Created Chrome root PIDs: 4023128, 4027805, 4029088, 4034292, 4035864, 4037374. Runtime/profile IDs: the five short runtimes listed under F3 plus `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-h2eyYw` for base. Every helper lifecycle ran stop before killing Chrome. After each run, process listings found no matching scratch-profile process. Review manually removed the residual runtime trees and read back path absence. Final combined process listing found no matching scratch profiles or base engine process. Fixture servers stopped. Temporary probe scripts and contract fixtures were deleted. Log files remain under exported TMPDIR. No cleanup blocker remains.

## Nits and operator actions

None.

## Test-Change trailers and judgment

Listed below from `89714d0ae240fee67b54db5d9d0f5585e83a4a0a..e6ccdc6856a656bce3911f0df34ca7c352b51b20`. Deleting engine tests follows brief criterion 1/design standalone deletion and plan D16. Moving replay specs preserves their assertions. PATH/env/helper-seam and field changes follow D4-D6, D10-D14. Classifier fixture changes follow D2/D3, and chain changes D17/criterion 5. Deleted pack-registry source-text tests read the removed engine implementation and belong to the standalone repository after D16. Handoff skill expectations follow D11, and spec-path doc assertions follow the new connector entrypoint. The pretool warning literal changed with D2's required replacement. No changed/deleted assertion lacked a corresponding cutover outcome. Some trailers cite broad cutover decisions rather than the precise decision number, but the underlying sources support the changes. The final citation-only commit adds reasons for earlier changed tests.

```text
e6ccdc685 chore(blepsis): Test-Change citations for the cutover diff
Test-Change: .claude/browser-core/tests/README.md deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/helpers/render-harness.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/.gitkeep deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/launch.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/port-flag.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/render.contrast-evidence.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/render.error-isolation.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/render.launch.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/render.parity.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/render.pipeline.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/integration/wheel-scroll.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/.gitkeep deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/adapter.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/back.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/cdp-core-cli.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/cleanup-registry.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/daemon-ownership.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/discovery.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/errors.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/geolocation.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/jsconfig.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/launch.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/override-commands.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/port-override.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/prefix.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/press-key.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/reload.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/render.discovery.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/render.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/rendered-review-ops.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/runtime-dir.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/scroll.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/select-option.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/stop-command.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/upload-file.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/browser-core/tests/unit/wait-for-selector.test.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/skills/admin-satellite-network-decommission/test/fixtures/peer-skill-mocks/browser-core-mock.ts deleted; TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE seam replaced entrypoint-env + mock
Test-Change: .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/browser-core/scripts/browser-core.mjs deleted with the browser-core surface (upstream repo retired; blepsis is the engine)
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/dev-build-emdash/test/simple-banner.test.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/dev-build-emdash/test/spine.test.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/write-network-link-plan/test/README.md converted to blepsis invocation/env names per plan units
Test-Change: .claude/skills/write-network-link-plan/test/live.ts converted to blepsis invocation/env names per plan units
Test-Change: .claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs converted to blepsis invocation/env names per plan units
Test-Change: .claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-browser-core.ts renamed to fixture-blepsis.ts; mock now fakes blepsis ops

fb5e01065 chore(blepsis): bump browser-pack schema version 1.0.0 -> 1.0.1; shorten page-measure runtime base

9e80487a5 fix(blepsis): surface install message through browser launch; export liveVerify for live proof

bfa51827d chore(blepsis): regenerate hook checksums after cutover

35fde2281 fix(blepsis): executable PATH stub, e2e spec scanner allowlist, stale peer-test assertions
Test-Change: .claude/hooks/tests/pretool-web-surface.test.ts stale literal 'connectors/browser-automation or browser_packs:' contradicted the landed D2 replacement string blepsis <op> + install message
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis chmod +x and self-exec so PATH stubbing resolves, node literal removed for scanner compliance

f9f73166e blepsis cutover: validators and handoff schema follow blepsis rename (D8)
Test-Change: .claude/hooks/tests/pack-registry.test.ts cdp-core.mjs deleted upstream; internals now blepsis-repo scope
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts blepsis cutover: validator contract D8
Test-Change: .claude/hooks/tests/validate-spec-path.test.ts blepsis cutover: validator contract D8

a33543ed8 blepsis cutover: runtime policy + chain validator (D2/D3)
Test-Change: .claude/hooks/tests/browser-default-chain.test.ts blepsis cutover: D2/D3 policy contract
Test-Change: .claude/hooks/tests/fixtures/browser-policy/classifier-cases.json blepsis cutover: D2/D3 policy contract
Test-Change: .claude/hooks/tests/fixtures/browser-policy/hook-cases.json blepsis cutover: D2/D3 policy contract
Test-Change: .claude/hooks/tests/fixtures/browser-policy/scan-snapshot.json blepsis cutover: D2/D3 policy contract

48e7168a5 docs(blepsis): align teardown quickref/live-verify docs and link-plan test README with landed caller conversion

2a1b2f52d docs(blepsis): sweep framework docs, instructions and comment strings to blepsis
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts blepsis cutover: comment/identifier rename per D14
Test-Change: .claude/workflow/scripts/test-satellite-network-blueprint.ts blepsis cutover: comment/identifier rename per D14
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts blepsis cutover: comment/identifier rename per D14
Test-Change: .claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-blepsis.ts blepsis cutover: comment/identifier rename per D14

43ee6816e blepsis cutover: spawn bare blepsis from every caller (D4/D10)

90bd539b2 chore(blepsis): delete .claude/browser-core, move satellite replay specs
Test-Change: .claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs moved to .claude/workflow/scripts/e2e/ (git mv, content unchanged)
Test-Change: .claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs moved to .claude/workflow/scripts/e2e/ (git mv, content unchanged)
```


# Check repair B — 2026-10-04

Repair range: `e6ccdc6856a656bce3911f0df34ca7c352b51b20..d3d19ddec0649f9d48ef8195678ad7cacce8ba06`. Read both initial reviews. Six doable Fixes repaired. F2 remains for A because check-issue assigns required live runs to A. Plan/design unchanged. No operator action is open.

## Repairs and evidence

### F-A1 — installed checkout dependency

Commit `4584433d3`.
Before: “blepsis resolves on PATH after blepsis install; no repo checkout is required at runtime.”
After: “blepsis install links the command on PATH and the agent skills to the blepsis checkout. Keep that checkout at its installed path.”
Matches the install.mjs symlink contract cited by A. Connector parity and hook selftests pass.

### F-A2 — engine error name

Commit `3de3bac8b`.
Before: seven `BlepsisError` references in browser-pack invocation and browser-packs docs.
After: all seven name the real `BrowserCoreError` emitted by blepsis. This is the live envelope name A cited, not a browser-core routing instruction. contracts:verify and selftests pass.

### F1 — replay missing-tool errors

Test commit `3923d038a`, fix commit `eddb3e330`.
Added `missing-blepsis-replay.test.ts`, running each actual contrast measurement boundary in a subprocess whose PATH is empty. Exported the two existing measurement functions as the test seam. Neither the CLI nor the unit under test is mocked.

Before: 0 pass / 2 fail. Both children exited nonzero with `Executable not found in $PATH: "blepsis"` / ENOENT; the asserted install message was absent.
After: 2 pass / 0 fail, 4 assertions. Both children remain nonzero and now include the required complete D2 installation command.

Both replay drivers reuse existing audit-io commandResultAsync, which already supplies the missing-tool message. Their nonzero-result handling and output parsing remain in place. No fallback added.

### F-A4 — path-qualified script runners

Test commit `95add335f`, fix commit `ac3a9d66d`, fixture placement commit `d3d19ddec`.
Before: `/usr/bin/node /home/agent/blepsis/scripts/blepsis.mjs navigate ...` returned `unrelated` instead of `blocked`.
After: Unix node paths, quoted bun paths and Windows bun.exe paths all block as raw-browser-core. Bare blepsis still uses its exact raw-token allowance. Full policy test passed 8/8 before fixture consolidation.

The initial inline test made the default-browser-policy scanner flag its two literal forbidden node commands. Moved all four rejection cases into the existing scanner-exempt classifier fixture. Removed the duplicate inline test because `blocked command families include compound-command suffixes` now exercises those same four cases and still checks the violation kind and D2 replacement. Combined policy/scanner tests then passed 16/16. Final hooks:selftest passed 2051/2051. Both changed old test/fixture paths have Test-Change trailers citing F-A4 and the surviving test. Checksums regenerated.

### F3 — scratch browser cleanup

Test commit `64f4bb649`, fix commit `4fe19d0b6`.
Added `page-measure-lifecycle.test.ts`: real isolated Chrome, loopback fixture, successful capture and an induced width-0 set_viewport failure. closeBrowser runs in finally in each case. The check waits 500 ms and independently reads process and filesystem absence. Manual fixture cleanup in the test's outer finally keeps failed proof runs clean.

Before (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/cleanup-before.log`):
- success `/tmp/page-measure-m6pa7U`, PID 4049992: processes 0, pathExists true, assertion failed.
- failure `/tmp/page-measure-aULwXz`, PID 4051750: processes 0, pathExists true, assertion failed.
- 0 pass / 2 fail.

After (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/cleanup-after.log`):
- success `/tmp/page-measure-07ONY2`, PID 4054597: processes 0, pathExists false.
- failure `/tmp/page-measure-QSei1b`, PID 4056042: processes 0, pathExists false.
- 2 pass / 0 fail, 5 assertions.

The shared stopBrowser helper sends SIGTERM and awaits the ChildProcess close event before runtime deletion. Already-exited children require no signal. launchBrowser's failure cleanup uses the same helper, so missing-blepsis and failed-launch paths also finish browser shutdown before deleting the runtime. Blepsis daemon stop remains first in closeBrowser. The existing CLI op timeout stays unchanged.

### F-A3 — socket path budget

Test commit `96b21e9d9`, fix commit `12306b72c`.
Added `page-measure-runtime.test.ts`, launching actual isolated browsers with 37- and 42-character TMPDIR paths. It computes the real 32-character-target socket path and checks the 107-byte bound, then closes the browser and checks runtime absence.

Before (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/runtime-before.log`): 0 pass / 2 fail, `runtime socket exceeds 107 bytes` at both lengths.
After (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/runtime-after.log`): 2 pass / 0 fail, 2 assertions. Both runtime paths use the short /tmp base.

The guard now counts Buffer.byteLength(prefix) + the six-character mkdtemp suffix + the complete 51-byte socket suffix. This fixes the six-byte undercount and measures bytes rather than JavaScript string length.

## Verification against every done-criterion

- C1: `.claude/browser-core` remains absent. Reviewed repaired source/fixtures/docs for obsolete routing. BrowserCoreError is the external error class, not a route. No old routing or path flags introduced.
- C2/C3: final `bun run hooks:selftest` is 2051 pass / 0 fail, 13285 assertions, exit 0. Covers exact blepsis, skill/legacy-path rejection, compound commands, unresolved indirection and data-only text. Final log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-selftest-final.log`.
- C4: normal caller proofs already recorded remain usable, and lifecycle tests exercise real page-measure spawning. Missing PR type/PDF and replay contrast caller runs remain F2, handed to A below rather than claimed complete.
- C5: browser-default-chain acceptance/rejection tests pass within the full hook selftest.
- C6: PATH without blepsis: copied gtm-pass project through verify-script-execution exited 1 with SCRIPT_EXECUTION_ADAPTER_FAILED / spawn blepsis ENOENT and the full install message. Log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.CBCVhQ927B/gate.log`. page-measure with the actual Chrome executable `/opt/google/chrome/chrome` and missing blepsis exited 3 with BROWSER_UNAVAILABLE plus the full install message. Log: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-missing-page-measure.log`. The distro Chrome shell wrapper cannot run with an empty utility PATH, so that initial probe tested browser unavailability only; it was corrected to the real executable. Replay missing-tool tests also prove the fixed boundaries.
- C7: `bun run test:e2e:satellite-live-replay` passed 2/2, and `bun run test:e2e:satellite-update-replay` passed 1/1, through the moved specs and unchanged package scripts. Fixture-only site/status contracts, local loopback server, real Playwright browser, trace on. Logs/traces: `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/tmp.qtOlCwwcrw`. The first local fixture used `/depth/page.html` for an extensionless URL, which the exact-path static server correctly returned as 404. The fixture was corrected to `depth/page/index.html`; no shipped code or assertion changed.
- C8: both real lifecycle paths prove zero profile processes and runtime absence. Final independent read-back in `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-absence.json` finds no remaining runtime path or matching process across all eight browser roots used for fail-before/pass-after.

All configured checks ran after repairs and exited 0:
- parity: `bun run hooks:parity`, 17/17 (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-parity-final.log`).
- contracts: `bun run contracts:verify`, contracts: ok (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-contracts-final.log`).
- test: `bun run hooks:parity && bun run contracts:verify` (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-test-final.log`).
- test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, with registered base 89714d0ae (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-test-changed-final.log`).
- selftest: `bun run hooks:selftest`, 2051/2051 (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-selftest-final.log`).

Additional hooks:typecheck passed (`/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-typecheck.log`). git diff --check is clean and code worktree is clean. Existing contracts warnings about backlink-portfolio outputs_written prose remain warnings, with exit 0. No merge_checks ran.

## Grant and cleanup

Reused readiness.yaml grants[0], operator approval 2026-10-04, identity local user ivan, no credentials. Operations stayed within scratch Chrome, short isolated runtimes and local fixture HTTP servers. The path-budget fixtures use D15's short `/tmp/bl.` allocation because the test specifically controls a 37/42-character temp root. These are browser/runtime fixtures, not pass logs or base copies. Lifecycle tests ran one scratch browser at a time. Both replay specs used their existing Playwright runner against local fixtures.

Created runtime/profile IDs, root PIDs and final authenticated OS/filesystem read-back are recorded in `/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/repair-absence.json`. All fixture servers stopped, copied sites/contracts and probe scripts deleted, scratch runtimes removed and verified absent. Logs and replay traces are evidence under exported TMPDIR. No operator action, leftover fixture or retained live resource remains.

## Handed to A

- F2: record the missing criterion-4 real caller proofs for draft-script-shared `type`, press-release-deliverables `render_pdf`, replay-driver `extract_text_style_evidence`, and any remaining inventory/battery proof not evidenced in the implementation report. Required live runs are assigned to A by check-issue; an earlier direct CLI battery does not substitute for the converted callers.

## Repair commits

```text
d3d19ddec test(blepsis): keep runner rejection cases in scanner-exempt fixtures
12306b72c fix(blepsis): count temp suffix and full socket name in path budget
96b21e9d9 test(blepsis): reproduce socket overflow with mid-length temp roots
4fe19d0b6 fix(blepsis): await graceful browser shutdown before deleting runtime
64f4bb649 test(blepsis): reproduce scratch runtime leaks after browser cleanup
ac3a9d66d fix(blepsis): classify script runners by basename
95add335f test(blepsis): reproduce direct-script bypass through runner paths
eddb3e330 fix(blepsis): reuse audit spawn errors in satellite replay drivers
3923d038a test(blepsis): reproduce missing-tool failures in both replay drivers
3de3bac8b fix(blepsis): preserve the engine error name in pack contracts
4584433d3 fix(blepsis): document installed checkout dependency
```

Disposition: request check.fix for F2. Six repaired findings are ready for A's remaining proof work and B's repair re-check.


# Repair re-check B — 2026-10-04

Verdict: **ready**. Original reviewed head: `e6ccdc6856a656bce3911f0df34ca7c352b51b20`. Repair/reviewed head: `d3d19ddec0649f9d48ef8195678ad7cacce8ba06`. A's check.fix made no code changes after B's repair head; `git diff d3d19ddec..HEAD` is empty and the worktree is clean.

Inspected only the repair diff and A's added check.fix evidence in implementation/report.md. Confirmed F1, F3, F-A1, F-A2, F-A3 and F-A4 against the repaired code, tests and earlier fail-before/pass-after results. The repairs preserve bare blepsis spawning, exact-token allowance, output parsing, daemon-stop-first cleanup and existing error-code handling. The added path cases stay in the rejection fixture lane. The three repair Test-Change trailers cite F-A4 and the test retaining the same coverage; their changed old test/fixture expectations are supported by the direct-script prohibition. No AREA.md is changed. The corrected discovery and error-name docs now describe the actual installed-checkout and engine-envelope contracts. No defect introduced by the repair was found.

F2 is closed by A's recorded real caller proofs:
- draft-script-shared.sendPromptToBlepsis typed the exact prompt into a real focused fixture input, with DOM read-back and TYPE_PROOF_OK.
- press-release-deliverables rendered a 38KB PDF with a %PDF- header, followed by successful text extraction. Source tracing shows renderPdf parses the real blepsis JSON response before the file/header and verifyPdfText checks, so reaching the reported headline assertion proves the converted render/parse boundary completed.
- the live replay driver's measureContrastPages parsed real extract_text_style_evidence output into an index/light page with two records, with CONTRAST_PROOF_OK.

Limit: A's long-headline fixture did not pass the later verifyPdfText substring assertion because the PDF text wraps the headline. This review confirms the required render_pdf caller contract, not a successful complete PR publication workflow. verifyPdfText and its headline assertion are unchanged by the repair. This reported downstream issue is not treated as a new repair defect or as a claim of full PR validation.

Reused B's checks for this identical repaired head: hooks:selftest 2051/2051, parity 17/17, contracts:verify, configured test/test_changed and hooks:typecheck all passed. The missing-tool, runtime-bound and real lifecycle regression checks passed, and both moved replay specs passed. No code change, missing material check evidence or new repair concern justified repeating those runs.

A reports the new proofs under readiness.yaml grants[0], local user identity, scratch runtimes and loopback-only fixtures. This re-check read filesystem/process state only: /tmp/bl-f2 and /tmp/bl-t are absent, with no matching profile process or blepsis cdp-core daemon in the process listing. B's earlier independent cleanup read-back and success/failure lifecycle results remain recorded above. No live resources were created in this re-check, and no operator/cleanup blocker remains.

Disposition: all seven initial Fixes resolved. Request merge with verdict ready.

## Merge rebase

Target: `31d8603b976607d3714b1abab6ef04f1cafb0138`. Prior reviewed head: `d3d19ddec0649f9d48ef8195678ad7cacce8ba06`. Resolved head: `901ffa7a5d577a8c6872237893ce1d96c1d3a314`. Refreshed AKROGON_BASE to target.

Conflicts preserve main’s removal of the personal-browser tool surface and its retained Bash/Skill hook tests, while applying bare blepsis classification and runner basename rejection. Allowed Skill fixtures retain blepsis and session-helper. Inline path-qualified runner cases were moved to scanner-exempt classifier fixtures as reviewed. Checksums regenerated from integrated files.

```text
 1:  90bd539b2 =  1:  678b3d7b8 chore(blepsis): delete .claude/browser-core, move satellite replay specs
 2:  43ee6816e =  2:  a4e714671 blepsis cutover: spawn bare blepsis from every caller (D4/D10)
 3:  2a1b2f52d !  3:  cf23cc03c docs(blepsis): sweep framework docs, instructions and comment strings to blepsis
    @@ .claude/docs/browser-default.md: The connector keeps the framework on one canoni
      ## Exceptions
      
     @@ .claude/docs/browser-default.md: These require no per-issue exception note:
    - - Human checkpoint review in a personal browser.
    + - Human checkpoint review in the operator's own browser.
      - Local preview-server launch without framework-driven browser control.
      - Non-driving HTML or CSS edits that the operator renders later.
     -- Browser-core maintenance through `bun run browser-core:*`.
    @@ .claude/docs/browser-default.md: These require no per-issue exception note:
     +  connector.
      - Playwright installation through `npx playwright install` with optional
        `--with-deps`, and project E2E entrypoints named `npm run test:e2e*`.
    - - User-level `chrome-cdp` and `claude-in-chrome` skills for explicit operator requests only,
    + - Without a dedicated browsing harness, an interactive agent uses whatever
     @@ .claude/docs/browser-default.md: quietly become a second standard.
      
      - surface: Hyperframes engine shellouts from `dev-create-pitch`, specifically `npx hyperframes render` and `npx hyperframes preview`.
 4:  48e7168a5 =  4:  725283bbe docs(blepsis): align teardown quickref/live-verify docs and link-plan test README with landed caller conversion
 5:  a33543ed8 !  5:  04b494a83 blepsis cutover: runtime policy + chain validator (D2/D3)
    @@ .claude/hooks/infrastructure/browser-policy.ts
     +  | 'blepsis-command'
        | 'playwright-install'
        | 'playwright-package-script'
    --  | 'browser-core-skill'
    -+  | 'blepsis-skill'
    -   | 'user-browser-tool';
    +-  | 'browser-core-skill';
    ++  | 'blepsis-skill';
      
      export type BrowserPolicyViolationKind =
    +   | 'raw-browser-core'
     @@ .claude/hooks/infrastructure/browser-policy.ts: const COMMAND_TOKEN = String.raw`(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s;&|]+)`;
      const TRAILING_ARGUMENTS = String.raw`(?:\s+${COMMAND_TOKEN})*`;
      
    @@ .claude/hooks/infrastructure/browser-policy.ts: const COMMAND_TOKEN = String.raw
        ['playwright-package-script', new RegExp(String.raw`^\s*npm\s+run\s+test:e2e(?:[:a-z0-9_-]*)?${TRAILING_ARGUMENTS}\s*$`, 'i')],
      ];
     @@ .claude/hooks/infrastructure/browser-policy.ts: const USER_AGENT_VALUE_PATTERNS = [
    +   /(?:^|\s)-H(?:\s+|=)(?:"User-Agent:\s*([^"]*)"|'User-Agent:\s*([^']*)'|User-Agent:\s*([^\s;&|]+))/ig,
    + ];
      const BROWSER_TOKEN_PATTERN = /(?:^|[-:])(browser|chrome|playwright|puppeteer|cdp)(?:$|[-:])/i;
    - const USER_BROWSER_SKILLS = new Set(['chrome-cdp', 'claude-in-chrome']);
    - const PERSONAL_BROWSER_MCP_TOOL_PATTERN = /^mcp__claude-in-chrome__.+$/;
     -const BROWSER_CORE_SKILLS = new Set(['browser-core']);
    + const IGNORED_BROWSER_SKILLS = new Set(['claude-in-chrome']);
     +const BLEPSIS_SKILLS = new Set(['blepsis']);
     +const BLEPSIS_PATH_TOKEN_PATTERN = /[\\/]blepsis(?:\.mjs)?$/i;
     +const NODE_BUN_TOKEN_PATTERN = /^(?:node|bun)(?:\.exe)?$/i;
    @@ .claude/hooks/infrastructure/browser-policy.ts: export function classifyBrowserC
     -  if (BROWSER_CORE_SKILLS.has(normalized)) {
     -    return allowed('browser-core-skill');
     -  }
    -   if (USER_BROWSER_SKILLS.has(normalized)) {
    -     return allowed('user-browser-tool');
    +   if (IGNORED_BROWSER_SKILLS.has(normalized)) {
    +     return UNRELATED_DECISION;
        }
     @@ .claude/hooks/infrastructure/browser-policy.ts: export function classifyStaticBrowserText(line: string): StaticBrowserPolicyViol
        if (STATIC_RAW_BROWSER_CORE_PATTERN.test(line)) {
    @@ .claude/hooks/tests/fixtures/browser-policy/classifier-cases.json
     +    },
          {
            "skillName": "chrome-cdp",
    -       "status": "allowed"
    +       "status": "blocked"
     
      ## .claude/hooks/tests/fixtures/browser-policy/hook-cases.json ##
     @@
    @@ .claude/hooks/tests/fixtures/browser-policy/hook-cases.json
     +  "blockedSkill": "browser-core",
        "allowedSkills": [
     +    "blepsis",
    -     "chrome-cdp",
    -     "claude-in-chrome",
          "session-helper"
    +   ],
    +   "scaffoldingCommand": "npm create astro@latest"
     
      ## .claude/hooks/tests/fixtures/browser-policy/scan-snapshot.json ##
     @@
 6:  f9f73166e =  6:  e06896af7 blepsis cutover: validators and handoff schema follow blepsis rename (D8)
 7:  35fde2281 !  7:  2d046fa6b fix(blepsis): executable PATH stub, e2e spec scanner allowlist, stale peer-test assertions
    @@ .claude/hooks/infrastructure/default-browser-policy.ts: const ALLOWLIST_PATHS =
      const ALLOWLIST_PREFIXES = [
        '.claude/hooks/tests/fixtures/',
     
    - ## .claude/hooks/tests/pretool-web-surface.test.ts ##
    -@@ .claude/hooks/tests/pretool-web-surface.test.ts: test('Bash hook blocks every runtime red-team family with formatted policy outpu
    + ## .claude/hooks/tests/browser-policy-hooks.test.ts ##
    +@@ .claude/hooks/tests/browser-policy-hooks.test.ts: test('Bash hook blocks every runtime red-team family with formatted policy outpu
            assertTerminated(result, command);
            expect(result.status, command).toBe(2);
            expect(result.stderr.includes('[browser-path-policy]'), command).toBe(true);
    @@ .claude/hooks/tests/pretool-web-surface.test.ts: test('Bash hook blocks every ru
          }
        } finally {
          fs.rmSync(rootDir, { recursive: true, force: true });
    -@@ .claude/hooks/tests/pretool-web-surface.test.ts: test('Skill hook reaches browser enforcement and emits the formatted typed halt'
    +@@ .claude/hooks/tests/browser-policy-hooks.test.ts: test('Skill hook reaches browser enforcement and emits the formatted typed halt'
          assertTerminated(result, cases.blockedSkill);
          expect(result.status, cases.blockedSkill).toBe(2);
          expect(result.stderr.includes('[browser-path-policy]'), cases.blockedSkill).toBe(true);
    @@ .claude/hooks/tests/pretool-web-surface.test.ts: test('Skill hook reaches browse
        } finally {
          fs.rmSync(rootDir, { recursive: true, force: true });
        }
    -@@ .claude/hooks/tests/pretool-web-surface.test.ts: test('proven personal-browser MCP matcher emits one structured warning and exits
    -       hookSpecificOutput: { additionalContext: string };
    -     };
    -     expect(output.systemMessage.includes('[browser-path-policy]'), 'MCP systemMessage').toBe(true);
    --    expect(output.hookSpecificOutput.additionalContext.includes('connectors/browser-automation'), 'MCP additionalContext').toBe(true);
    -+    expect(output.hookSpecificOutput.additionalContext.includes('`blepsis <op>`'), 'MCP additionalContext').toBe(true);
    -   } finally {
    -     fs.rmSync(rootDir, { recursive: true, force: true });
    -   }
     
      ## .claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis (mode change 100644 => 100755) ##
     @@
 8:  bfa51827d <  -:  --------- chore(blepsis): regenerate hook checksums after cutover
 -:  --------- >  8:  8188fe762 chore(blepsis): regenerate hook checksums after cutover
 9:  9e80487a5 =  9:  e02b6df28 fix(blepsis): surface install message through browser launch; export liveVerify for live proof
10:  fb5e01065 = 10:  b9b4232cc chore(blepsis): bump browser-pack schema version 1.0.0 -> 1.0.1; shorten page-measure runtime base
11:  e6ccdc685 = 11:  930d71f42 chore(blepsis): Test-Change citations for the cutover diff
12:  4584433d3 = 12:  fdc00a6c7 fix(blepsis): document installed checkout dependency
13:  3de3bac8b = 13:  a10439cb2 fix(blepsis): preserve the engine error name in pack contracts
14:  3923d038a = 14:  9e484b038 test(blepsis): reproduce missing-tool failures in both replay drivers
15:  eddb3e330 = 15:  a9f7cd8ad fix(blepsis): reuse audit spawn errors in satellite replay drivers
16:  95add335f ! 16:  79bff6346 test(blepsis): reproduce direct-script bypass through runner paths
    @@ Commit message
         Test-Change: .claude/hooks/tests/browser-policy.test.ts review F-A4 and design direct-script prohibition require path-qualified node and bun runners to stay blocked
     
      ## .claude/hooks/tests/browser-policy.test.ts ##
    -@@ .claude/hooks/tests/browser-policy.test.ts: test('runtime tool classifier warns only for the proven claude-in-chrome server
    -   expect(classifyBrowserToolName('mcp__chrome-cdp__read_page').status, 'unproven chrome-cdp').toBe('unrelated');
    -   expect(classifyBrowserToolName('mcp__astro-docs__search').status, 'unrelated MCP').toBe('unrelated');
    +@@ .claude/hooks/tests/browser-policy.test.ts: test('raw google-chrome-stable debug launch stays blocked', () => {
    +   expect(decision.status).toBe('blocked');
    +   expect(decision.violationKind).toBe('chrome-debug-launch');
      });
     +
     +test('path-qualified node and bun runners cannot invoke browser engine scripts', () => {
17:  ac3a9d66d <  -:  --------- fix(blepsis): classify script runners by basename
 -:  --------- > 17:  7922c805d fix(blepsis): classify script runners by basename
18:  64f4bb649 = 18:  db7c2c7cf test(blepsis): reproduce scratch runtime leaks after browser cleanup
19:  4fe19d0b6 = 19:  9b15800fc fix(blepsis): await graceful browser shutdown before deleting runtime
20:  96b21e9d9 = 20:  b0574d334 test(blepsis): reproduce socket overflow with mid-length temp roots
21:  12306b72c = 21:  618a97171 fix(blepsis): count temp suffix and full socket name in path budget
22:  d3d19ddec ! 22:  901ffa7a5 test(blepsis): keep runner rejection cases in scanner-exempt fixtures
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-04T16:32:18.376Z",
    -+  "_generated": "2026-10-04T16:39:46.201Z",
    +-  "_generated": "2026-10-04T16:56:35.422Z",
    ++  "_generated": "2026-10-04T16:56:50.287Z",
        "_version": "1.0.0",
        "files": {
          "index.ts": "ff265d1d0ff28d6b637cacea81e8a0eda2d851226ef2fd4feb9951d14afd527c",
     @@
    -     "tests/blueprint-phase-split.test.ts": "b74c8722753259e625d6fa7b964e7d6165e44eb40febb2a5adf47bb583af5d3d",
    -     "tests/blueprint-resolution.test.ts": "fa4b4c75ec3fc6e84910c20a1f81a884756ababaf267cdf5164917701907008f",
    -     "tests/browser-path-policy.test.ts": "5453df934f6731ab9f543d84e8de87ac8336c20857718d75978822ca6d64ecdc",
    --    "tests/browser-policy.test.ts": "a47836d0323efe97654d35c9b7bd5efe4197a37fb4dafc62917c1897857c7ca9",
    -+    "tests/browser-policy.test.ts": "49446e7493749969bc1b8a4c48ce3e3040f828706f9d60c50463d5df7af068dc",
    -     "tests/business-write-process.test.ts": "b88c42a76f4e8063f9883e2e03c6a3b06e90033bab9f70ce6f60c299c157e30f",
    -     "tests/check-batch-lane-trace.test.ts": "6f9a1fa685a0effaafb1e5e7ad22fed4f86d503c2e29cf0b5fa22860a9ed338e",
    -     "tests/check-satellite-live-replay.test.ts": "f9aee2f99118573038b0a611a30ebc11652347ccd274b496038cf8f250fe1988",
    +     "tests/validate-handoff-schema.test.ts": "a2957f567cc0271bcf73cf93b415a2af9de1b48f448bcce58c3d3e1253e6a9ef",
    +     "tests/validate-spec-path.test.ts": "7f0ecfa8687adbfadc237ed8eb112e6631ba683baeeaa4e4180c41796c3f21a0",
    +     "tests/browser-policy-hooks.test.ts": "d8981a990e7733d377c34cbe14d0c4bce6d9df7bed856580701ce3356ce337d3",
    +-    "tests/browser-policy.test.ts": "144bebf185692fc2b7a5b7b595cf29a0ea58b2de819dcd7eb4c2c6d3aaf8d0f5",
    ++    "tests/browser-policy.test.ts": "f0a7eefeea7f3212d42c1c9e217e2e3296e9406b0b6638ad9a0b31061e8a3331",
    +     "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
    +     "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
    +     "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
     
      ## .claude/hooks/tests/browser-policy.test.ts ##
    -@@ .claude/hooks/tests/browser-policy.test.ts: test('runtime tool classifier warns only for the proven claude-in-chrome server
    -   expect(classifyBrowserToolName('mcp__chrome-cdp__read_page').status, 'unproven chrome-cdp').toBe('unrelated');
    -   expect(classifyBrowserToolName('mcp__astro-docs__search').status, 'unrelated MCP').toBe('unrelated');
    +@@ .claude/hooks/tests/browser-policy.test.ts: test('raw google-chrome-stable debug launch stays blocked', () => {
    +   expect(decision.status).toBe('blocked');
    +   expect(decision.violationKind).toBe('chrome-debug-launch');
      });
     -
     -test('path-qualified node and bun runners cannot invoke browser engine scripts', () => {
```

Merge cleanup reuses readiness.yaml grants[0]: local user ivan, only test-created scratch Chrome profiles and runtimes. Older orphan profiles found beneath this leaf TMPDIR, with parent 2506 and elapsed over 90 minutes, are distinct from active navigation-test profiles. IDs before cleanup: [{"pid": 3715545, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-9LKz41/browser-profile"}, {"pid": 3715547, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-SCIoR0/browser-profile"}, {"pid": 3715548, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-I1vurR/browser-profile"}, {"pid": 3715549, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-444u45/browser-profile"}, {"pid": 3715550, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-iMDVuG/browser-profile"}, {"pid": 3715551, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-2BLYQc/browser-profile"}, {"pid": 3715552, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-XFk3y1/browser-profile"}, {"pid": 3715553, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-G0fLXk/browser-profile"}, {"pid": 3715554, "ppid": 2506, "elapsed": "01:36:10", "profile": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-5KkGsw/browser-profile"}].

Cleanup authenticated local read-back: [{"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-9LKz41", "pid": 3715545, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-9LKz41/browser-core-30628704BFFCA91ABF0A79BE55BB7FEE.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-9LKz41/browser-core-7B9ADA921D9F10F814C90640EC784E7E.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-SCIoR0", "pid": 3715547, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-SCIoR0/browser-core-81F2E7E2250EFBA577C3B88DB9365DF7.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-SCIoR0/browser-core-3B1EB5BAB3842A26E01CEE4F20B54A82.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-I1vurR", "pid": 3715548, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-I1vurR/browser-core-CA8AC9FE47DA0DC978B3C7D69440536E.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-I1vurR/browser-core-317AE14683F815D605B96D40E4DE79B5.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-444u45", "pid": 3715549, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-444u45/browser-core-1309AF72A9B691042CED4136C56CBD57.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-444u45/browser-core-AC72086C98932278B11B5D2BA4ED53A0.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-iMDVuG", "pid": 3715550, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-iMDVuG/browser-core-B93852D884473BAAB878D7C36E208FBB.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-iMDVuG/browser-core-72CD260B12BA226E3D4D33496E6C5ABC.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-2BLYQc", "pid": 3715551, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-2BLYQc/browser-core-7C0B8A26EB454147EACE8A01143BA600.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-2BLYQc/browser-core-84E6C77B2134AF15F4661E1DDD065B1E.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-XFk3y1", "pid": 3715552, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-XFk3y1/browser-core-F989DF5BE1C0577ABD4812F8FCD8B7EF.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-XFk3y1/browser-core-D1534BC739F60F4EB67CADE4550BB07B.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-G0fLXk", "pid": 3715553, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-G0fLXk/browser-core-6E15EAFEE6C7DB1FB2AA866BA24701F7.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-G0fLXk/browser-core-0BC7312A253242536FC70C9D2D7A21FF.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}, {"runtime": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-5KkGsw", "pid": 3715554, "stop_exit": 1, "stop_output": "Error: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-5KkGsw/browser-core-374756F4DB56AD7D63A2A14436C34AE2.sock - Local (undefined:undefined)\nError: connect EINVAL /tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/page-measure-5KkGsw/browser-core-28DE0C4E63D0592496839DC33491505A.sock - Local (undefined:undefined)\n", "path_absent": true, "process_absent": true}]. No retained resources.

## Merge checks

All configured checks and merge checks passed on integrated code. Final head `36ee15473e272c60f839f89e13f473abdfbaccb4` adds only the Test-Change citation for the renamed browser-policy-hooks.test.ts. Code and integration stayed unchanged throughout the check run.

[
  {
    "check": "parity",
    "command": "bun run hooks:parity",
    "exit": 0,
    "log": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/merge-parity.log"
  },
  {
    "check": "contracts",
    "command": "bun run contracts:verify",
    "exit": 0,
    "log": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/merge-contracts.log"
  },
  {
    "check": "test",
    "command": "bun run hooks:parity && bun run contracts:verify",
    "exit": 0,
    "log": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/merge-test.log"
  },
  {
    "check": "test_changed",
    "command": ": \"${AKROGON_BASE:?AKROGON_BASE is required}\" && bun run hooks:parity && bun run contracts:verify",
    "exit": 0,
    "log": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/merge-test_changed.log"
  },
  {
    "check": "selftest",
    "command": "bun run hooks:selftest",
    "exit": 0,
    "log": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/merge-selftest.log"
  },
  {
    "check": "merge_verify",
    "command": "bun run framework:verify",
    "exit": 0,
    "log": "/tmp/akrogon-1000/blepsis-link-4d3a628eb9aa/merge-merge_verify.log"
  }
]

Self-test: 2044 pass, 0 fail, 13246 assertions. framework:verify exit 0, core suites completed in 1778.43 seconds. The real ten-site navigation plan/render/capture/gate test passed in 365535 ms. Both satellite replay callers, rendering helpers and variant review fixtures passed their configured integration suites. Existing backlink outputs_written contract warnings and fixture Lighthouse warnings were non-fatal.

Ten-site navigation fixture cleanup read-back: [
  {
    "runtime": "/tmp/page-measure-vu2wCi",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-YhO7l3",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-0yKkaq",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-CkMpMU",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-Il8FmJ",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-eWY8ra",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-fuhUWO",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-A6YSnv",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-25yzxH",
    "path_absent": true,
    "process_absent": true
  },
  {
    "runtime": "/tmp/page-measure-cLS4dc",
    "path_absent": true,
    "process_absent": true
  }
]. Grant: readiness.yaml grants[0], local OS user ivan, local fixture pages only. All ten runtime paths and profile processes absent. No resources retained.

Merge state check initially refused only the Python __pycache__ generated by the configured backlink fixture test. Removed that generated cache, then merged --slot B --check returned ok. No code changed. Fast-forward push confirmed: origin/main 31d8603b9..36ee15473, HEAD -> main, exit 0. Completion owner context gathered: blepsis-link/brief.md and chrome-tools-removal/brief.md in blepsis-cutover.
