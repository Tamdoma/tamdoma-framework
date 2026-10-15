# Review B — check.review — 2026-10-13

Base: `5870a83d16328d25fd878834351dea6dce837eb6`
Reviewed head: `fb9a3130c2e64533d9e991fb916526c7dbf77758`
Verdict: **fix**.

Read brief, design, plan including implementation notes, report, schema measurements, reference index and affected area entry points before reviewing all 26 changed files. Debate is disabled, so positions-B/rebuttal-B are absent as expected. No peer review was read. No code edits or commits were made.

## Fixes

### F1 — navigateTab declaration breaks the required cheap check

Location: `.claude/skills/_shared/libraries/page-measure.d.mts:40` and `playback-probe.test.ts:111`.

Real source: the configured `cheap` check runs `skills:typecheck`, which includes the changed playback test. The implementation now returns a target string and its caller assigns that string, but the declaration still returns `Promise<void>`.

Consequence today: the build rejects the assignment with `TS2322: Type 'void' is not assignable to type 'string'`. This blocks the required checks gate.

Current-head verification: `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && bun run framework:verify:cheap'` exited **2**. Full log: `implementation/check-cheap-1791925076368-3000126.log`, line 8. Other stages completed. No retry/base comparison is appropriate because the diff directly introduces the failing assignment.

Repair: keep the declaration and implementation contract consistent, then rerun the configured cheap check.

### F2 — replacing a lost tab discards the measurement conditions

Location: `page-measure.mjs:480-489`; callers `motion-probe.mjs:404-417`, `playback-probe.mjs:423-428`, and `page-measure.mjs:649-651`.

Real source: browser respawns during the leaf's own playback repetitions. `c1-playback-reps5.log:26-27` records a real `navigate` failure with `target_not_found`. The rendered-variant review command uses these same probe callers against real variants. Each sets its viewport, reduced-motion emulation or disabled JavaScript before navigation. The new recovery navigates a fresh tab without applying those conditions and consumes that tab as if the setup survived.

Consequence today: `measureLoads` can publish normal-JavaScript visibility as `js_off`, normal-motion visibility as `reduced_motion`, and anchor/playback probes can measure the wrong viewport. The per-item retry does not catch this because navigation returns success. This breaks the documented requirement to record measured facts under the requested conditions, as well as D1's unchanged record contract.

Live reproduction on the reviewed head used the real installed browser and page-measure exports: launch an isolated browser, open two tabs, set the second to 360x800 and reduced motion, evaluate its state, close that target through the browser's local `/json/close/<target>` endpoint, then call `navigateTab` on that target to a local HTTP server. Output:

```text
before {"width":360,"reduced":true}
close 200
page-measure: target 671DC7D9CF43A3F4E5766DAD67E1D5A9 gone after respawn; reopening tab
replacement {"width":780,"reduced":false}
```

This controlled closure exercises the same lost-target branch observed in the real repetition log. The local server and isolated browser were closed in `finally`; the runtime removal was reported and verified absent. An earlier probe using `about:blank` was rejected by blepsis's HTTP-only navigation contract and is not evidence for this finding.

Repair: recover at a boundary that repeats all setup for the measurement, or preserve and reapply its settings before navigation. Leave no successful path that measures an unconfigured replacement tab. Add a regression at that boundary and rerun affected live proof.

### F3 — retryable transport errors do not mean a mutating operation never ran

Location: `page-measure.mjs:288-320`.

Real source: every rendered motion/playback review passes stateful `eval`, `click`, `click_xy`, and `press_key` operations through `bcOk`. The recorded incident `issues/closed/merge-flow/motion-probe-lane/implementation/logs-r2/core-before-2.invalid-1.log:1167-1168` is a real `Runtime.evaluate` timeout marked `retryable:true`. The installed blepsis implementation (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:773-794`) sends the CDP request, then on timeout deletes the pending response and raises `cdp_timeout`; it does not cancel the operation in Chrome. Its `clickXyStr` sends moved/pressed/released events, and `evalStr` executes the supplied page expression. A dropped response or transport can therefore follow an already-applied effect.

Consequence today: the new generic retry repeats a toggle, advances focus twice, or starts a second scroll/play/pause expression while the first evaluation is still running. Probe records then represent repeated actions rather than the mapped visitor action. Silent nonzero stdout/stderr also provides no proof that the operation was never dispatched. This violates the documented measured-facts contract and introduces a new source of the pause/control flakes this leaf owns.

Repair: retry only failures proven to precede dispatch for mutating operations, or restart the complete measurement in a fresh configured context after ambiguous completion. Do not use the transport's `retryable` flag as an exactly-once guarantee. A regression must exercise a real operation applied before its response is lost.

### F4 — schema timeout inflation contradicts the binding done-criterion

Location: `schema-spine.test.ts:468,478,482,488,512`; plan D3; `implementation/schema-spine-measurements.md`.

Source and acceptance gap: brief criterion 2 and the binding design allow a raised limit only when measurements under owning-suite load show that the old limit is below normal runtime. The actual measurements are quiet 2042.21ms, loaded 2493.42/1345.64/906.58ms against the old 30000ms limit. The report calls 88475ms and stage runs of 60–230s schema-build measurements, but the dedicated measurement file attributes the known schema incident to an 83029ms outlier. Current recorded suite passes for this build are 8287.03ms, 9387.10ms and 1053.87ms (`check-selftest.log`, `check-selftest2.log`, `check-selftest3.log`).

Consequence today: five tests receive a 240000ms ceiling without the required evidence, extending failure latency while the contention cause is unaddressed. Plan D3 explicitly permits retaining the raise even when measurements land below 15s, which conflicts with the binding design and brief. A matching timeout in another test is not measurement of this unit.

Repair: hand to A as a plan correction. Follow the binding criterion by fixing the observed contention cause or supply representative measured normal runtimes that justify the chosen limit. Correct the report's attribution of the 88475ms audit timing.

### F5 — final verification does not establish the required suite-load outcome

Location: `implementation/report.md`, repetition logs and comparison metadata.

Acceptance gaps:

- C1/design require 20 repetitions under owning-suite load. The final mpa repetition log runs the standalone `node .../mpa-navigation/run.js` from 22:43 to 22:50 after `7758f144c` (22:43:27). The supplied test_changed gate ended by 22:02 and selftest gate by 22:13. No log or material-conditions record establishes owning-suite parallel lanes during these final mpa repetitions. Playback's 20 standalone iterations overlap an earlier test_changed run for part of their window, but the report records no per-repetition load evidence establishing all 20. One parallel-suite pass does not establish the required 20 repetitions.
- `cheap` was reported green from its 18:23 run before multiple page-measure/test changes. The current run is red (F1). The green `test_changed` retry began before the 22:43 navigate-retry edit and cannot prove that latest change or its self-test coverage. `compare-test-changed-1.yaml` labels those earlier logs with `leaf_revision: fb9a3130...`, which did not exist until 22:54. Record the actual revisions and rerun the changed gate on the repaired head.
- C4's inventory is materially inaccurate. It names `cast-satellite-status-report/test/fixtures/.claude` as the moved whole-directory symlink, but the changed source is `test-audit-satellite-network/test/run-fixtures.ts`. It omits moved `run-fixtures` synthetic skill output, the three package e2e outputs, four Playwright runners, and the lens proof root as separate resolved sites. The green static audit checks source heuristics, not realpath resolution, and prints its detailed inventory only on failure. The report must identify the actual moved roots and their resolved outside-checkout destinations.

Consequence today: the stated final proof cannot demonstrate criteria 1 and 4, and a mandatory gate is known red. These are material verification gaps, not requests for extra coverage. Existing proof machinery is present; the missing work is current runs and accurate evidence, so this is a Fix handed to A for required runs/report correction, not an evidence-machinery failed stop.

Repair: after product repairs, run the named plan commands under their required load at the final relevant revision, retain the command/revision/load/results evidence in the leaf, rerun the configured checks whose evidence is stale, and correct the inventory and comparison revisions. Do not call standalone repetitions loaded passes without an accompanying load record.

## Verification and scope notes

- All changed files reviewed. No AREA.md or LESSONS.md changes, so no changed area-pointer or lesson-removal audit was needed.
- Opened `.claude/guides/testing.md` and `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` for the changed behavior. The latter requires measured motion/playback facts and reduced-motion playback evidence. Scratch-output commands now use temp destinations and print evidence paths. No other documented product behavior changed.
- Existing logs show two complete 3740-pass/0-fail selftest runs, 20 git-ops passes, and green audit/writer-isolation results. These are useful evidence for the isolation changes, but do not override F1 or the load/revision gaps.
- Scratch moves were traced through their readers, including phase-lib, trace readers, handoff-relative path overrides, and synthetic enum discovery. The walker adjustment follows per-entry symlinks. No additional concrete defect was found in these changes.
- The new script-execution open_tab cases cover recovery/exhaustion/nonretryable outcomes. The later navigate retry has no corresponding navigate-failure fixture case; its planned live loaded proof remains part of F5 rather than an extra test demand.
- No merge_checks ran. No external live mutation, credentials or operator-only actions were required. No reusable Nits are retained.
- Live reproduction runtime `/tmp/akr-1000/6855/90609e13/page-measure-PoXcw6` was cleaned up. The earlier failed probe runtime `page-measure-sl3s0O` was also removed. Local probe command snippets ran through stdin and created no helper files.

## Test-Change trailers

The following are the exact commit messages containing the Test-Change trailers in base..HEAD. The trailer-only final commit adds citations to earlier changes; citations were reviewed as evidence rather than treating message placement as a product defect. Existing assertion changes were checked against the cited incident or plan outcome.

- Scratch-root/fixture/helper changes cite D4/D5 or their implementation unit. They preserve the old outcomes while changing the write destination and needed path resolution.
- The git timeout case cites D2 and keeps the timeout/error assertions.
- Playback polling/click changes cite D1 and repetition failures. The IO index-slice change cites a recorded callback-timing failure and keeps the exit/reentry assertions. The callback wrapper records `Date.now()` at delivery, so slicing at expression start preserves the intended window rather than fabricating callbacks.
- The lens writer selector correction cites a parser-only filtered run and selects the actual temp writer. New writer cases are allowed new tests.
- Playback/audit timeout trailers cite measured loaded overruns. The schema timeout trailer fails the binding acceptance requirement for the reason in F4.

```text
fb9a3130c2e64533d9e991fb916526c7dbf77758
test: cite test-path changes made by the flaky-fix commits

Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs plan U3: fixture stub extended to emit countable retryable open_tab failures for the new retry self-test cases; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/action-activation/run.js plan U6 scratch-root fix: output root re-anchored under os.tmpdir(); no test expectation changed
Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/run.js plan U6 scratch-root fix: output root re-anchored under os.tmpdir(); no test expectation changed
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/run.js plan U6 scratch-root fix: output root re-anchored under os.tmpdir(); no test expectation changed
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js plan U6 scratch-root fix: trace output root re-anchored under os.tmpdir(); no test expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts plan U6 scratch-root fix: fixture output path resolved under the private TMPDIR; no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/route-cli.test.ts plan U6 scratch-root fix: fixture output path resolved under the private TMPDIR; no expectation changed
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts plan U8 / #208 root: scratch .claude becomes a real dir with per-entry symlinks; harness change, no expectation changed
Test-Change: .claude/skills/test-audit-satellite-network/test/transient-fs.ts plan U8: walkFiles follows dir symlinks (realpath-guarded) so per-entry links stay visible; helper change required by the run-fixtures fix, no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/phase-lib.ts plan U4 scratch-root fix: PHASE_RUNS re-anchored under the moved RUNS_DIR root; no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts plan U4 scratch-root fix: RUNS_DIR moved to os.tmpdir() mkdtemp, node_modules linked for tmp roots; harness change, no expectation changed
Test-Change: integrations/tests/lens-closure-proof.test.ts plan U6 scratch-root fix: repo temp root routed under the private TMPDIR; no expectation changed

7758f144c85958bf0dc8863c1f00fc6270f9ed1c
fix(verify-script-execution): retry navigate on blepsis retryable envelopes

mpa rep-4 failed when navigate got daemon_start_failed (retryable:true)
with no retry path — same class as open_tab, same bounded 3-attempt loop.

bcf6087607ee277c9b3e48f983ec386fefeaafa3
fix(verify-script-execution): open_tab retries cover two consecutive dead launches

mpa's first rep saw both open_tab attempts return blepsis retryable
envelopes (browser_launch_failed then port_unreachable) and the gate
died on the second. Three attempts with a 2s settle matches the
page-measure launch policy; self-test stubs updated to cover the new
attempt budget.

4d11ed6add780ffcba293652b27b2045f0185933
fix(probes): re-run an item once when a respawn drops its tab; widen play poll to 60s

Rep evidence: set_viewport/ops failed target_not_found mid-item after a
daemon-side browser respawn — the item's record is invalid at that
point so it re-runs on a fresh tab (both probe runners). And the test's
play poll starved its 15s deadline under load ~95 (rep-8 16.8s fail).

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts rep-8 evidence: 'video did not start playing' at 16804ms; poll deadline 15s to 60s, no expectation changed

515335b23c6c6d6557a5da2bc539eedc8079b8f8
test(scratch-inventory): give the audit a 120s ceiling

Measured 88475ms inside a saturated selftest lane (~1.2s quiet): the
1000+ file walk plus transitive-import scan is IO-bound and starves
under load. 120s keeps 10x headroom on the worst observed.

Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts rep evidence: timed out after 5000ms at 88475ms under load; raised to 120000ms, no expectation changed

bd49b3769cab2052c7be8d9dd60b2cbcceb900ba
fix(page-measure): widen transient retries to 3 attempts with settle delay

Rep evidence: under load ~95 a second consecutive blepsis respawn ate
the single retry (navigate hit browser_launch_failed again). Two
retries with a 2s settle absorb the burst and stay bounded; the same
attempt budget applies to launchBrowser.

38b6f356d8d6c6961bca149bd7d8cc5d50b7bb8e
fix(page-measure): retry silent blepsis exits; raise probe ceiling to 600s

Rep evidence: open_tab exited 1 with zero output (engine kill under
load ~117) and a single op consumed 346s of a test. Silent nonzero exit
is unclassifiable engine death, the op never ran, so the single retry
covers it. 346899ms and 254388ms measured test runtimes under
verify:core parallel lanes mean a 240s ceiling is dishonest; 600s keeps
2x headroom on the worst observed.

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts rep evidence: 346899ms/254388ms runs under load ~117; raised per-test timeout 240s to 600s, no expectation changed

8f83363fbde62e6365154521e5e0ece8b2092b97
fix(page-measure): navigateTab re-anchors on target_not_found

Rep evidence: a daemon-side browser respawn replaced the tab mid-probe;
navigate then failed target_not_found (retryable:false) as an unhandled
error between tests. navigateTab now opens a fresh tab and navigates it
once on that exact failure, returning the target id actually navigated;
callers reassign target so subsequent ops and closePage hit the live
tab.

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts navigateTab now returns the navigated target id; caller reassigns, no expectation changed

7bc0b316a5fcacbea90cd2d1d0c94802f787043e
fix(page-measure): retry ops on blepsis's retryable class; raise probe test ceiling

Rep evidence: open_tab port_unreachable and repeated launch envelopes
under extreme parallel load took tests to 157s and 120s timeouts.
Blepsis marks the whole transient class retryable:true (launch, connect,
daemon-start, transport drops) — gate the single retry on the envelope
flag, not per-code names, and give the four live-browser tests a 240s
ceiling so bounded retries fit (csp-spine/verify real-browser
precedent).

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts rep evidence: 120684ms and 157029ms runs under verify:core parallel load; raised per-test timeout 120s to 240s, no expectation changed

c2c8e9d78d86c4279d7599b6ed0f9e12d5e11e98
fix(page-measure): include blepsis browser_launch_failed in transient launch retry

Rep-6 evidence: Chrome produced DevToolsActivePort but blepsis pinned
it with 'no DevTools announcement on stderr within 15s' — a retryable
browser_launch_failed envelope the two regexes missed, so the second
launch never ran. The envelope code is blepsis's own retryable marker;
persistent failure still throws after the second attempt.

63b13f4cbb08fa6c6b66e4fd6e53ef98875067f5
test(playback-probe): count persist-window IO calls by index, not timestamp

Rep evidence: a scroll-exit IO callback queued while the tab was hidden
was delivered 34 s before the persist eval ran, placing the exit outside
the exprStart..exprEnd window while the re-entry landed inside it.
Slice __ioCalls from a pre-expression length snapshot so only callbacks
of the measured window are counted.

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts rep-1 run evidence {"on":false,"t":-34s before exprStart}; replaced timestamp-window filter with an index slice, assertion unchanged

06140f5b3bed406d0b6b52978b97abb9c3236d21
fix(page-measure): retry every blepsis op once on retryable launch failure

C1 reps exposed a residual path: the daemon respawns the browser for any
op (observed: set_viewport hit browser_launch_failed code=21 mid-probe).
The u1 retry covered only initial launch. bc() now retries once when the
op fails with blepsis's own retryable browser_launch_failed envelope —
the op never ran, so the retry is safe; non-launch failures surface as
before.

7989620520c3ba2c7469b4a84265ff69f3669807
fix(scratch): make run-fixtures .claude a real dir with per-entry links

e969fa04b7c39bea9b00a8ab87f029e7d6ab5fb8
test(schema-spine): raise stages 8-9 per-test timeout to 240000 (plan D3)

Real bunx astro build hit the 30 s file timeout once at 83029 ms under parallel selftest load. Measured: quiet 2042 ms, load max 2493 ms across three --isolate --parallel=8 selftest runs (implementation/schema-spine-measurements.md). 240 s ceiling matches csp-spine.test.ts real-build precedent; applied to all five buildSite() callers in the describe since any of them pays the build cost under -t filtering.

Test-Change: .claude/hooks/tests/schema-spine.test.ts per-test timeout 240000 on the five stages 8-9 buildSite() callers (plan D3; measured load evidence in implementation/schema-spine-measurements.md)

a13bda6cf3484695656c030763a3eaf425bfa962
Move motion-runtime trace results root to os.tmpdir() mkdtemp

runMotionRuntimeFixtures wrote per-run Playwright traces into
kit/fixtures/motion-runtime/test-results/ inside the committed checkout.
The results root is now a fresh mkdtempSync under os.tmpdir(), printed on
the existing traces line, and removed by a process exit handler since
neither verify-*.js caller reads the directory after the run.

230c11c5c37371143b473ea24140b2bbf548efc4
fix(scratch): move four in-checkout writer roots to os.tmpdir() mkdtemp roots

- review-variants.mjs SELF_TEST_OUT -> rendered-variant-review-*
  (lazy: self-test case children never allocate one; removed on success)
- run-fixture-network.ts RUNS_DIR -> fixture-network-runs-* removed at
  exit; seedRun also links node_modules so tmp run roots resolve deps;
  phase-lib PHASE_RUNS re-anchored under RUNS_DIR/phases
- run-context-acceptance.ts EVIDENCE_BASE -> context-acceptance-*
  (lazy: checker/test importers allocate nothing); consumer scratch
  re-derived under it behind a .temp/context-acceptance symlink alias;
  ctx-acc-debug.log moves with it; scratch removed at run end
- run-internal-gate-function-proof.ts DEFAULT_OUT_DIR ->
  internal-gate-function-proof-* (lazy; --out override unchanged)

Drops all four checkout-anchored-root violations from
scratch-root-inventory.test.ts; review-variants and run-fixture-network
writer-isolation cases pass.

7030830dc59767a9b64b168ee54594ca7ed889c3
test(scratch-roots): move emdash/e2e/playwright output roots out of the checkout

- route-cli.test.ts + launch-sequence.test.ts: fixture mkdtemp moves from
  repo .temp to os.tmpdir(); setRepoRootOverride binds the fixture root so
  toRepoRelativePath serializes handoff paths against it, and
  resetRepoRootCache runs in afterEach
- package.json test:e2e:{emdash-kit,declared-surfaces,emdash-conversion}:
  --output moves to a per-run mktemp -d under TMPDIR with the evidence dir
  printed for keep
- dev-build-astro run.js x4: playwright --output + findTraces/report roots
  move to per-run mkdtemp under os.tmpdir()
- lens-closure-proof.test.ts: cwd/.temp root replaced by the existing
  os.tmpdir() makeTempDir

Test-Change: route-cli.test.ts launch-sequence.test.ts lens-closure-proof.test.ts citing plan D4: scratch roots moved to os.tmpdir; no expectation changed

add91740377416218365d8445dbb8682e1638051
test(scratch-writer-isolation): point the lens-closure writer case at a test that writes a temp dir

The 'pins the fingerprint recipe' case is a pure parser test that never
calls makeTempDir, so the TMPDIR root assertion could never observe a
root. 'canonical resolve through the runner' is the test that exercises
the temp-dir path the case audits.

Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts worker evidence: filtered -t selector matched 1 pass / 54 filtered out parser-only test; corrected selector to the writing test, no expectation weakened

b91c6e71cf531a917311bf9a44787c8db9649a24
fix(playback-probe): unthrottle poll yields, verify clicks, retry transient launch

- motion-probe POLL_HELPER: setTimeout tick replaced with a MessageChannel
  task yield (hidden-tab timer throttling starved in-page polls inside one
  Runtime.evaluate past the 15s CDP cap)
- playback-probe.test.ts pagePoll: in-page while loop replaced by Node-side
  activate + instant-condition eval loop under a wall-clock deadline
- both click sites verify v.paused and re-eval TOGGLE_POINT_EXPR + re-click
  on miss (<=2 retries)
- page-measure launchIsolatedBrowser: one bounded relaunch on the transient
  diagnostics class (exited <n> during launch, timeout after <ms> waiting
  for DevToolsActivePort); persistent failure still throws

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts plan D1: converted in-page poll to Node-side loop and click-verify retry; no expectation weakened

2f55e75a3e0fb69705828b53733ac27393263c69
fix(verify-script-execution): retry open_tab once on blepsis retryable launch failures

Transient launch-class errors (browser_launch_failed, daemon-start/timeout)
carry retryable: true in the blepsis error envelope; under parallel lanes a
single bounded retry absorbs them. Diagnostics now include the attempt count,
and the self-test stub gained an env-gated open_tab failure hook proving
retry-once, retry exhaustion, and non-retryable no-retry.

530c6434308e0fa4e65a8b18912d7dad5101d9c1
test(git-ops): run the timeoutMs case in a private repo and clear index.lock

The 1ms git add kill in the shared tmp repo can leave .git/index.lock
behind, which then fails the following gitCommitOnly test with
"index.lock: File exists". The timeout case now binds its own
setupTmpRepo() through setRepoRootOverride and removes index.lock plus
the private repo in finally, so a stale lock cannot reach siblings.

Test-Change: .claude/hooks/tests/git-ops.test.ts per plan D2 the timeoutMs test moved to a private setupTmpRepo repo and removes .git/index.lock in finally; no expectation changed

de1aa7f6ec5c26aabb26fafcdc407eca1f9772ac
test(scratch-writer-isolation): add writer cases for the in-checkout roots named by the scratch inventory

Six cases reproduce the D4 writer family as runtime proof beside the static
audit: review-variants --self-test, verify-motion-coverage --self-test,
run-fixture-network, route-cli launch fixture, launch-sequence fixture and
lens-closure-proof's cwd-.temp root each fail today because no owned root
appears under the private TMPDIR.

Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts six WriterCase entries added plus a per-case timeoutMs field for the 480s lanes; no existing expectation changed

a6b447124ca48163a303486c6cbe02d56166db4b
test(scratch-inventory): reproduce in-checkout scratch roots racing parallel lanes

Static audit over every file reachable from framework:verify:core and
hooks:selftest: .temp/test-results/.e2e-evidence/--output sites anchored at
REPO/ROOT/checkout dirs are named as violations; stub sources, skip-dir sets,
and env-overridable roots land in a printed review tier. Red at base:
SELF_TEST_OUT, RUNS_DIR, EVIDENCE_BASE, DEFAULT_OUT_DIR, playwright --output
roots, .e2e-evidence outputs, and the run-fixtures .claude dir symlink that
writes the synthetic skill tree into the real checkout (issue #208).
```


## check.repair — B — 2026-10-13

Repair starting head: `fb9a3130c2e64533d9e991fb916526c7dbf77758`. Read both latest review files. A has Nits only; no additional Fixes or operator actions.

### F1 repaired

Commit: `b1427d7f2129a2c69478f02b66db1a241229ea7a`. One declaration changed from `Promise<void>` to `Promise<string>`, matching the existing implementation and caller. This is a declaration/build-contract repair using the existing failing compiler boundary; no new test or test-file modification.

Before: `bun run skills:typecheck` on the reviewed head exited 2 with `playback-probe.test.ts(111,5): error TS2322: Type 'void' is not assignable to type 'string'`. The full configured cheap failure is retained in `implementation/check-cheap-1791925076368-3000126.log`.

After: `bun run skills:typecheck` exited 0 after the declaration edit. Current output: `implementation/repair-B-F1-typecheck.log`.

### Handed to A

- F2 — Repair needs a real-browser lost-target regression and reruns of motion/playback measurement under suite load. Skill's proven-product-defect-needing-live-rerun exception applies. Restore the complete measurement setup on recovery; retain the existing live 360px/reduced-motion to 780px/normal-motion trace as red evidence.
- F3 — Repair needs a real operation applied before a lost response, plus live probe reruns. Skill's required-live-run exception applies. Limit generic retries to failures proven before dispatch, or restart the full measurement after ambiguous completion.
- F4 — Plan D3's keep-the-raise clause contradicts the binding normal-runtime measurement rule. Skill routes plan corrections and test-expectation corrections to A. Correct the contradicted decision and schema timing attribution, then implement and prove the accepted cause fix.
- F5 — Required final loaded repetitions, stale gate evidence, incorrect comparison revision metadata, and resolved-root report corrections. Skill routes required live runs and missing planned proof to A. The proof machinery exists; no machinery blocker or operator-only action was found.

B will run the configured cheap/selftest/test_changed checks on the F1 repair head. Those gate runs do not replace the 20 repetitions or the F2/F3 live regressions handed above. C2 remains rejected under F4; C1/C4's missing acceptance proof remains owned by A under F5. C3's prior confirmation evidence is unchanged by this declaration-only repair. No merge_checks or new standalone repetition harness will be run.

Preserved the referenced temporary logs for A under `implementation/review-B-reference-c1-playback-reps5.log`, `review-B-reference-c1-playback-reps10.log`, and `review-B-reference-c1-mpa-reps2.log`. Original contents unchanged.

### Configured checks on b1427d7f2

- `cheap`: exit 0. Full log `implementation/check-cheap-1791925421683-4114819.log`; captured console `implementation/repair-B-cheap-console.log`. This clears F1's red gate.
- `selftest`: exit 0, 3740 pass / 0 fail / 24299 expect calls across 257 files, 175.47s. Full log `implementation/check-selftest-1791925613485-79581.log`; captured console `implementation/repair-B-selftest-console.log`. Command: the configured `selftest` wrapper (`akrogon run-check --name selftest -- sh -c` with locked frozen install, `akrogon guard own-modules`, and `bun run hooks:selftest`). This includes scratch inventory and writer isolation at the repair head.
- `test_changed`: exit 1. Full log `implementation/check-test_changed-1791926547748-554406.log`; captured console `implementation/repair-B-test_changed-console.log`. No filters or disabled units. Its only failing lane is the leaf-owned playback pause-persistence scenario; details below.

Additional current loaded evidence for A/F4: the 8-worker selftest measured `stages 8-9 ... astro build emits every planned route plus the build records` at 1424.23ms (`check-selftest-1791925613485-79581.log:845`). Scratch inventory passed both tests at 263.51ms/1.93ms (lines 48–49).

### F5 current loaded failure — handed to A

The complete `test_changed` run on `b1427d7f2129a2c69478f02b66db1a241229ea7a` exits 1. The runner reports only one failed lane: `test:playback-probe`, with 4 pass / 1 fail. Scenario: `pause persistence observes the page re-entry callback inside the window`; the assertion at `playback-probe.test.ts:183` fails because the page's re-entry callback was not observed. Full trace at `implementation/check-test_changed-1791926547748-554406.log:5829-5838`:

```json
{"ran":true,"paused":true,"resumed":false,"wait_ms":1200,"exprStart":1791926524761,"exprEnd":1791926527202,"calls":[{"t":1791926524771,"on":false}]}
```

This is current red evidence for brief/plan C1, strengthening F5 from a verification gap to a demonstrated failure under the owning runner. Both the test and its poll/measurement helpers are touched in the leaf diff. It is not eligible for unrelated-red retry/base comparison, and a leaf-owned done-criterion cannot be labelled known-red. B does not retry the whole gate to replace this failure with a green result.

A must determine why the fixed persistence window ends without the real re-entry callback and remove that cause, retaining the outcome assertion. If a test expectation is wrong, its correction also belongs to A under the skill's repair exception and requires real cited evidence. This scenario needs live reruns, so it remains in the existing F5 handoff rather than a new B code repair.

### Final B disposition

F1 repaired and committed. F2–F5 remain under Handed to A. All three configured checks ran to terminal results at the repair head: cheap green, selftest green, test_changed red as detailed above. Required unresolved live regressions, loaded repetitions, C2 decision correction and inventory/report corrections remain A-owned. No operator actions, comparison records, new tests, temporary helper files, or merge_checks were added. Worktree clean.

Repeatable configured check argv used in this pass:

```json
[
  "akrogon",
  "run-check",
  "--name",
  "cheap",
  "--",
  "sh",
  "-c",
  "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify:cheap'"
]
```

```json
[
  "akrogon",
  "run-check",
  "--name",
  "selftest",
  "--",
  "sh",
  "-c",
  "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run hooks:selftest'"
]
```

```json
[
  "akrogon",
  "run-check",
  "--name",
  "test_changed",
  "--",
  "sh",
  "-c",
  "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run test:changed'"
]
```



## Re-check — B — 2026-10-14

Prior reviewed base: `5870a83d16328d25fd878834351dea6dce837eb6`. Prior reviewed head: `fb9a3130c2e64533d9e991fb916526c7dbf77758`. B repair head: `b1427d7f2129a2c69478f02b66db1a241229ea7a`. Re-checked head: `68b53ce539639cedaa8b5d49c09047974b7938b5`. Verdict: **fix**.

Scope: the seven-file repair diff from the prior reviewed head, including B's declaration repair and A's five commits. The report records no branch refresh; the previous reviewed head is an ancestor and no main commits were added to the repair range. No range-diff or red-merge replay is required. Read the current plan correction and report, and checked current gate/repetition logs. No code edits or commits were made, and no peer review was consulted for this re-check.

### Earlier findings

- F1 — resolved. The caller no longer assigns a returned target, `navigateTab` again returns void, and the current configured cheap check is green.
- F2 — implementation resolved. Navigation cannot silently replace a configured target. Both probe runners restart complete items, so viewport/media/script setup executes again on a fresh target. Other measurement callers now fail on a missing target rather than publishing a successful record from an unconfigured replacement.
- F3 — mutating-op retry implementation corrected, but regression proof remains missing as detailed below. `bcOk` now dispatches eval/click/press_key/etc once, and item recovery repeats setup.
- F4 — resolved. `b68cb52f2` removes all five unmeasured 240s overrides. The plan's implementation note explicitly corrects D3 under the binding design. Current selftest proof uses the 30s floor and passes. The report distinguishes the 88475ms audit time from the schema incident.
- F5 — partial repair. The previously failing persistence scenario now passes in the current gate and twenty playback runs. Current cheap/selftest proof and final repetition counts exist. The owning-suite repetition evidence and inventory corrections are still incomplete below.

### F3 still open — no regression guard for the recorded lost-response bug

Real source and consequence remain the initial F3 trace: rendered review sends mutating page eval/click/key operations through `bcOk`, and the recorded blepsis `Runtime.evaluate` timeout occurs after dispatch without cancelling the command. Repeating it can apply a page action twice. The repair corrects this branch, but no test exercises an operation that applied its effect before a response was lost, or asserts that its ambiguous completion is not replayed.

The repair changes only the existing playback test's normal pause/IO measurement and startup precondition. Searches of the shared page-measure tests and probe test files found no lost-response/dispatch-count case. Twenty normal successful repetitions do not exercise that failure branch. Thus the realistic F3 Fix still has no test that catches restoring the original generic retry. This is the skill's specific realistic-Fix-with-no-test rule, not a request for broader error coverage. The initial finding already requested this regression, so it is a retained finding rather than a new review scope.

Required repair: add the smallest regression at the CLI/browser boundary that applies the mutating effect, loses its reply, and catches replay. Exercise the real `bcOk`/recovery unit rather than mocking it. Show the regression red on the prior broken head and green with the repair, and retain the outputs. This can use the adapter as the external boundary; it does not require adding unrelated transport cases.

### F5 still open — host load is not proof of owning-suite repetitions

Verified actual counts in the admitted logs:

- `check-playback-probe-reps-1791958836438-2047444.log`: 20 labels and 20 complete 5-pass/0-fail summaries.
- `check-mpa-navigation-reps-1791959663921-2198405.log`: 20 labels and 20 `mpa-navigation: ok` terminal results.
- `check-git-ops-reps-1791959737339-3828500.log`: 20 labels and 20 zero-failure summaries.

These are valid current individual-unit passes. However, the final playback/navigation logs contain standalone unit invocations and host-load samples, with no evidence of their owning suites running alongside each repetition. The current test_changed gate finishes before the final admitted repetition sets. The report references separate selftest load-lane files and superseded bare-run repetitions, but supplies no owning-suite command/results record establishing that the owning browser lanes co-ran with the final required repetition sets. The selftest file timestamps were inspected in UTC, distinct from Git's +0200 commit timestamps; no claim that a/b/c predate the final edit is made.

The functional gap matters: host load alone does not establish the same browser lanes, shared resources and scheduling interactions that caused the named flakes. Plan C1 and the binding design require those suite conditions, not only a load-average number. This is the original F5 gap. Required repair: run the named repetitions with the owning parallel lanes live at the final relevant head and retain command, head, suite-lane start/end and per-repetition results. A single full gate plus twenty separate passes does not establish that outcome.

F5's inventory gap also remains: the revised table correctly names the synthetic skill writer and the four moved run.js outputs, but still does not list the three distinct package-script output roots `test:e2e:emdash-kit`, `test:e2e:declared-surfaces`, and `test:e2e:emdash-conversion`. Row 6's 'package e2e runners' names action-activation/hero-small-h1/lead-trigger run.js roots instead. Those three package scripts are separate moved sites in D4 and in the original F5 request. Add their actual outside-checkout roots to the inventory required by C4. No new product defect is claimed in their unchanged code.

The report also retains contradictory current proof summaries (10 vs 20 mpa repetitions) and older cause descriptions, but those wording inconsistencies alone are not additional blocking findings. Judge the actual admitted logs above.

### Verification evidence and limits

- Current `cheap`: supplied full log `check-cheap-1791948310759-3744219.log`, green.
- Current `selftest`: supplied `check-selftest-1791950174354-1373301.log`, 3740 pass / 0 fail / 24299 expectations / 257 files, 164.13s.
- Current `test_changed` retry: supplied `check-test_changed-1791957153679-2553455.log`, green, playback 5/5. The prior complete red and green retry are preserved in `compare-test-changed-2.yaml`. Its state is inconsistent; the green retry is not proof that this unit failed on base, regardless of the unit's `known-red` label. No base-red claim is accepted here.
- The persistence test now consumes the real exported measurement, retains pause and exit/re-entry assertions, and seeds the initial IO transition using the recorded precondition failure. Its current twenty-pass result is accepted as normal-path proof. The test observes callbacks for up to 3s after the measure as well; this is not evidence of a loss-induced F3 recovery.
- No latest test/helper edit postdates the supplied admitted current runs. No tests were skipped or filtered in the current full gate.
- No new product Fix is added outside the repair scope. No AREA.md, LESSONS.md, suite composition, or skip/quarantine changes occurred in this repair. The documented measured-facts and pause-persistence contracts remain the review standard. No other documented behavior changed.
- No checks were rerun: current supplied results establish their exercised outcomes; the missing F3 regression and F5 suite-loaded repetitions must be supplied by the fixing seat. No live fixtures, operator actions or merge_checks were needed for this re-check.

### Repair Test-Change trailers

Reviewed every new trailer against its cited source. Schema overrides are reverted under corrected D3; target caller changes follow F2; persistence measurement changes follow the real prior F5 re-entry failure; startup scroll-out follows the recorded play-precondition failure. The assertions remain intact. Stale prose in trailer descriptions (time filtering vs actual index slicing, which declaration was changed) does not add a product defect. Existing-source citations are accepted; they do not supply the missing F3 regression.

```text
68b53ce539639cedaa8b5d49c09047974b7938b5
fix(playback-probe-test): seed an IO entry before waiting for playing state

F5 rep evidence: a tab hidden at load can miss initial intersection
entries; scrollIntoView on an already-intersecting element emits no
event, so the 60s play poll starved with paused:true. Scroll out first
(PAUSE_AWAY_EXPR) so the poll's scroll-back produces the entry that
calls play().

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts check.fix F5: play precondition scrolls out first to seed the IO entry (rep-6 evidence: 60s poll starved, paused:true)

33b31572a0d2abd48c6bff7138a66a6e484e196d
fix(probes): restart measurement items up to 3 attempts, restart persist measure on lost transport

F2/F5 rep evidence: two consecutive transport deaths in one storm
exhausted the single re-run; silent 'exit 1' daemon kills sat outside
the regex; and a death inside the persist measure never reached the
item boundary. Item attempts 2 -> 3, regex gains silent 'exit 1'
(TRANSPORT_LOST), measurePausePersist restarts once internally — the
paused state lives on the page, not in the process.

e94a2cc79f35f22f2afdc54281e4dea1429bd2d4
fix(playback-probe): measure pause persistence across activated evals

check.fix F5 red: IO re-entry needs a produced frame; a hidden headless
tab suspends frames so the re-entry callback starved for the full window
while getBoundingClientRect still reported re-entry. Split the measure:
PAUSE_AWAY_EXPR (scroll exit), PAUSE_BACK_EXPR (one re-entry observation
round), measurePausePersist Node loop re-activating the tab per round —
the D1 pattern the plan fixed for pagePoll, applied at the persist
boundary. The test consumes the same exported measure and brackets its
window across the whole measurement, filtering __ioCalls by time.

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts check.fix F5: consume measurePausePersist; window brackets the Node measurement, __ioCalls filtered by in-window timestamps; assertions unchanged
Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.d.mts check.fix F5: PAUSE_PERSIST_EXPR replaced by PAUSE_AWAY_EXPR/PAUSE_BACK_EXPR/measurePausePersist

84a35da1056e4feaf3795d2b41d5c970e3b29a2d
fix(page-measure): recover lost targets at the measurement boundary, not inside navigate

check.fix F2/F3: a fresh tab navigated inside navigateTab measured
without the caller's viewport/emulation/script conditions (B's live
repro: 360/reduced -> 780/normal). And retryable transport envelopes
do not prove a mutating op (eval, click, scroll, reload, media/script
toggles) never ran; a generic retry could apply it twice. So:

- navigateTab/openPage back to void; callers revert to const targets.
- bcOk retries only dispatch-free ops (open_tab, navigate, list_tabs,
  new_tab); every other op is a single dispatch.
- A respawn or ambiguous completion now restarts the whole item once
  on a fresh configured tab (TARGET_GONE widened to the full
  retryable/lost-transport set in both probe runners) — the boundary
  that repeats all measurement setup.
- PAUSE_PERSIST_EXPR observation window 1200ms -> WAIT_DEADLINE_MS:
  the rep failure showed ran:true, resumed:false after the full 1.2s
  wait — IO re-entry delivery lags on a hidden tab under load; the
  probe's own deadline is the right bound.

Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts check.fix F2: callers revert to const target after navigateTab reverted to void; no expectation changed
Test-Change: .claude/skills/_shared/libraries/page-measure.d.mts check.fix F2: navigateTab/openPage reverted to Promise<void>/Promise<string> matching pre-re-anchor contract

b68cb52f23e3fff32ea1b204727f0845add9bd4e
test(schema-spine): revert the unmeasured 240s raise; the 30s floor stands

check.fix F4 / corrected D3: measured quiet ~2042ms, suite-load max
~2493ms vs the 30000ms floor — the old limit was never too short; the
83029ms incident was a starvation outlier whose cause class (in-checkout
scratch interference) D4/D5 removed. Plan corrected in the leaf's
implementation notes; a recurrence becomes a comparison record.

Test-Change: .claude/hooks/tests/schema-spine.test.ts check.fix F4 plan correction: removed { timeout: 240000 } from the five stages 8-9 tests; expectations unchanged, floor restored per binding criterion 2

b1427d7f2129a2c69478f02b66db1a241229ea7a
fix(page-measure): declare the navigated target return type

Repair review B F1: navigateTab returns the live target ID, and the playback caller assigns it. Declare Promise<string> so skills:typecheck accepts the existing caller.

```


## check.repair — B — 2026-10-14 — second repair pass

Starting and ending head: `68b53ce539639cedaa8b5d49c09047974b7938b5`. Worktree clean. Read every remaining Fix in B's latest re-check entry; F1/F2/F4 are resolved, leaving F3 and F5. No code changes, commits or tests were added in this pass.

### Handed to A

- F3 — **Repeated missing regression proof / plan correction.** The original F3 handoff requested a loss-after-dispatch regression, and the latest re-check still finds no such guard. The product branch is corrected; the repeated missing step is a committed reproduction that exercises real `bcOk`/recovery through the CLI/browser boundary, applies a mutating effect before losing its reply, and catches replay. Add that proof step to the leaf plan, show the check red on the prior broken implementation and green on the repaired implementation, and retain commands, revisions and outputs. This is the skill's repeated-problem/missing-plan-step handoff, not an evidence-machinery failure: the runner and adapter boundary already exist.
- F5 — **Repeated suite-load evidence gap / required live runs.** The prior pass supplied twenty standalone passes and load averages, but still no evidence that the owning parallel browser lanes co-ran with the required repetitions. Correct the plan/proof execution step to retain the owning suite command and lane lifetime alongside the final relevant revision and repetition outcomes. Run the required live repetitions, then correct the report's resolved-root inventory to include `test:e2e:emdash-kit`, `test:e2e:declared-surfaces`, and `test:e2e:emdash-conversion` as distinct moved package-script roots. The repeated proof gap and its report correction remain together with A.

### Evidence reused and disposition

Current-head evidence already inspected in the latest re-check: configured cheap green (`check-cheap-1791948310759-3744219.log`), selftest green with 3740 pass/0 fail (`check-selftest-1791950174354-1373301.log`), and the preserved test_changed green retry (`check-test_changed-1791957153679-2553455.log`). The final individual playback/navigation/git repetition logs each contain twenty successful outcomes. These results prove their exercised outcomes but do not close the two missing proof steps above.

No checks were rerun because this pass made no code/test/helper/fixture change and hands the required missing live runs to A. No stale run is represented as proof of a newly added test. No merge_checks, operator-only actions, fixtures, cleanup work, comparison records or reusable Nits were introduced. Nothing remains B-owned in this pass. Destination: `check.fix`, with F3/F5 open and no claim of leaf completion.


## Re-check — B — 2026-10-14 — final proof repair

Prior reviewed base: `5870a83d16328d25fd878834351dea6dce837eb6`. Prior reviewed head: `68b53ce539639cedaa8b5d49c09047974b7938b5`. Re-checked head: `9a5527232fdcf43a20064ad5520fb327f999875c`. Verdict: **ready**.

Scope: the single-file repair diff (`page-measure.test.ts`) and the refreshed evidence/report closing F3/F5. The prior reviewed head is an ancestor; no branch refresh or main commits were added, so no range-diff is needed. No code edits, commits or peer review consultation in this pass.

### F3 resolved

`9a5527232` adds a regression through an external blepsis CLI shim while executing the real exported `bcOk`. The shim records each dispatch before emitting the actual post-dispatch `cdp_timeout`/`retryable:true` envelope. The test requires a raised error and exactly one dispatch of the mutating eval, so restoring generic retries fails it. The external adapter is fault-injected, not the unit under test. Its source is the already-recorded real Runtime.evaluate timeout from the initial F3 finding.

Fail-before evidence is recorded in the repair commit and implementation report against the pre-repair `b1427d7f2` library: Expected 1 / Received 3, failing regression at 4026.61ms. Current pass-after evidence is retained in `implementation/check-page-measure-regression-1791966067639-1535833.log`: the regression passes at 7.80ms, and the entire existing file is 6 pass / 0 fail / 31 assertions. This is after the latest test edit. PATH restoration and scratch cleanup execute in finally blocks. The original replay failure now has its regression guard.

### F5 resolved

Accepted current owning-suite co-run evidence on `9a5527232`:

- Playback: `check-playback-probe-reps-1791962749476-2376631.log`. Twenty standalone 5-pass/0-fail outcomes, of which repetitions 1–19 record the concurrent test_changed suite alive. Repetition 20 records suite_alive=no and is not counted as loaded proof. The same complete owning-suite run contains its own passing playback invocation (5 pass / 0 fail at lines 6292–6296). **Nineteen co-running passes plus the suite's own pass establish twenty under-suite playback outcomes.** The additional standalone twentieth pass is extra evidence, not a reason to demand another full run. Suite start/end and successful exit are retained; it runs the parallel core members including render, variant, workers, audit and motion lanes.
- Navigation: `check-mpa-navigation-reps-1791964833771-2483528.log`. Twenty repetitions all record suite_alive=yes and twenty `mpa-navigation: ok` outcomes. The full co-running test_changed suite exits 0, with retained start/end 09:43–10:00.
- Git operations: `check-git-ops-reps-1791965416652-853707.log`. Twenty repetitions all record suite_alive=yes and twenty unit zero-failure summaries; the separate complete co-running hooks:selftest summary also passes. The suite runs its normal eight-worker flags and exits 0, with retained start/end 10:07–10:10.

Unlike the earlier host-load-only proof, these logs contain the live owning workloads and their terminal results. The report now lists the three separate package-script roots `test:e2e:emdash-kit`, `test:e2e:declared-surfaces` and `test:e2e:emdash-conversion`, with their TMPDIR prefixes and evidence output behavior, closing the missing C4 inventory rows.

### Verification and earlier findings

F1/F2/F4 remain resolved as verified in the prior re-check. No product/helper/fixture/runner code changed in this last repair, and the retained configured cheap/selftest/test_changed results still cover that unchanged implementation. The newly added F3 test has its separate complete current six-test run, so no earlier run is used to claim it passed. Current co-running full test_changed and hooks:selftest outputs additionally demonstrate the named suite outcomes on the final relevant head. No merge_checks were run.

Reviewed the new Test-Change trailer against the established F3 source and the actual added assertions; no existing expectation is weakened or deleted. There are no AREA.md, docs, lesson-removal, suite-composition, skip or quarantine changes. No documented behavior changed in this test-only repair. No new defects or reusable Nits are held. No checks were rerun because current complete evidence resolves the specific missing outcomes and the product implementation is unchanged. Worktree clean.

### New Test-Change trailer

```text
9a5527232fdcf43a20064ad5520fb327f999875c
test(page-measure): regression guard for the post-dispatch lost-reply replay

check.fix round 2 F3: a mutating op whose blepsis reply times out after
dispatch (cdp_timeout, retryable:true — the recorded incident) must not
be replayed. The stub CLI at the real bc boundary records every
invocation and always answers eval with the lost-reply envelope; the
test asserts exactly one dispatch and a raised error.

Red on the prior broken head: same test against b1427d7f2's
page-measure.mjs dispatches eval 3 times (generic retry) and fails
'Expected: 1, Received: 3' (/tmp kept: red run output below). Green on
HEAD: 1 dispatch, throws 'blepsis eval failed'.

Broken-head red output (b1427d7f2 lib, new test):
  Expected: 1 / Received: 3
  (fail) bcOk does not replay a mutating op whose reply was lost post-dispatch [4026.61ms]

Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts check.fix r2 F3: new regression test for lost-reply replay; asserts single dispatch on the mutating-op path

```


## Merge — B — 2026-10-14 — authentication blocker

Attempt: `48e7b72b-62fd-47d5-a8b1-d924325f943c`, solo. Reviewed and restored head: `9a5527232fdcf43a20064ad5520fb327f999875c`. Pre-refresh AKROGON_BASE: `5870a83d16328d25fd878834351dea6dce837eb6`. Configured remote/default branch: origin/main.

Blocker: **GitHub authentication for origin is unavailable.** Attempted operation: `git fetch origin`, target `https://github.com/Tamdoma/tamdoma-framework.git`. Git had no configured credential helper, so the fetch used no authenticated HTTPS identity. Observed error: `fatal: could not read Username for 'https://github.com': No such device or address`.

Identity check: `gh auth status` reports active default account `ivanjuras`, with `Failed to log in` and `The token in default is invalid`. No token value was read or printed. Owner: operator Ivan. Required operator actions:

```sh
gh auth login --hostname github.com
gh auth setup-git --hostname github.com
```

The initial command sequence incorrectly continued to `git rebase origin/main` after the failed fetch, using the cached origin/main tip `38ef05f8d` and reaching package.json/mpa-navigation conflicts. B immediately ran `git rebase --abort`, verified the original reviewed head was restored, and verified the worktree is clean. No conflict resolution or rebased commit is retained. No merge checks ran because a fresh remote baseline could not be fetched. No push, completion-owner move or broadcast occurred.

This is an operator-only authentication blocker, not a code/review repair. Per merge-issue Shared context, end the pass with failed status and this exact required operator action rather than retrying invalid credentials or reporting a cached rebase as current verification.


## Merge — B — 2026-10-14 — attempt 0466fb29-7837-4000-bb17-774f82a70bf5

Fetch origin succeeded. Rebased prior reviewed head `9a5527232fdcf43a20064ad5520fb327f999875c` from old base `5870a83d16328d25fd878834351dea6dce837eb6` onto `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`. Resolved head: `809cf58d2b337230352fd1af4d61d655604e1d8d`. Refreshed AKROGON_BASE to the rebase target. Worktree clean.

Conflicts: package.json retains main’s explicit Playwright configs and the leaf’s external scratch outputs. mpa-navigation/run.js retains main’s TAMDOMA_BROWSER_HELPER environment and the leaf’s external output directory. No assertions or expectations changed. Retired-lesson helper returned `none`.

Range-diff:

```text
 1:  a6b447124 =  1:  287cf4ea6 test(scratch-inventory): reproduce in-checkout scratch roots racing parallel lanes
 2:  de1aa7f6e =  2:  1364f77d4 test(scratch-writer-isolation): add writer cases for the in-checkout roots named by the scratch inventory
 3:  530c64343 =  3:  8dc348a0f test(git-ops): run the timeoutMs case in a private repo and clear index.lock
 4:  2f55e75a3 =  4:  83322ebea fix(verify-script-execution): retry open_tab once on blepsis retryable launch failures
 5:  b91c6e71c =  5:  10f007ac0 fix(playback-probe): unthrottle poll yields, verify clicks, retry transient launch
 6:  add917403 =  6:  bfa73c76a test(scratch-writer-isolation): point the lens-closure writer case at a test that writes a temp dir
 7:  7030830dc !  7:  91f35397e test(scratch-roots): move emdash/e2e/playwright output roots out of the checkout
    @@ .claude/skills/dev-build-astro/test/action-activation/run.js: async function mai
     -    const spec = await run('bunx', ['playwright', 'test', 'e2e/actions.spec.ts', '--project=chromium', '--output=test-results/actions'], {
     +    const spec = await run('bunx', ['playwright', 'test', 'e2e/actions.spec.ts', '--project=chromium', '--output=' + outputDir], {
            cwd: here,
    -       env: { ...process.env, ACTION_BASE_URL: baseUrl },
    +       env: { ...process.env, ACTION_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), },
          });
     @@ .claude/skills/dev-build-astro/test/action-activation/run.js: async function main() {
        } finally {
    @@ .claude/skills/dev-build-astro/test/hero-small-h1/run.js: async function main()
     -    const spec = await run('bunx', ['playwright', 'test', 'e2e/hero.spec.ts', '--project=chromium', '--output=test-results/hero'], {
     +    const spec = await run('bunx', ['playwright', 'test', 'e2e/hero.spec.ts', '--project=chromium', '--output=' + outputDir], {
            cwd: here,
    -       env: { ...process.env, HERO_BASE_URL: baseUrl },
    +       env: { ...process.env, HERO_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), },
          });
     @@ .claude/skills/dev-build-astro/test/hero-small-h1/run.js: async function main() {
        } finally {
    @@ .claude/skills/dev-build-astro/test/mpa-navigation/run.js: async function main()
        console.log('mpa-navigation: serving dist on ' + baseUrl + ' (/about no-store)');
      
        console.log('mpa-navigation: playwright test...');
    --  const spec = await run('bunx', ['playwright', 'test', '--project=chromium'], { cwd: here, env: { ...process.env, MPA_BASE_URL: baseUrl } });
    +-  const spec = await run('bunx', ['playwright', 'test', '--project=chromium'], { cwd: here, env: { ...process.env, MPA_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: process.env.TAMDOMA_BROWSER_HELPER ?? path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), } });
     +  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-e2e-'));
    -+  const spec = await run('bunx', ['playwright', 'test', '--project=chromium', '--output=' + outputDir], { cwd: here, env: { ...process.env, MPA_BASE_URL: baseUrl } });
    ++  const spec = await run('bunx', ['playwright', 'test', '--project=chromium', '--output=' + outputDir], { cwd: here, env: { ...process.env, MPA_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: process.env.TAMDOMA_BROWSER_HELPER ?? path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), } });
        process.stdout.write(spec.stdout);
        process.stderr.write(spec.stderr);
        if (spec.code !== 0) { console.error('mpa-navigation: playwright spec failed'); failed = true; }
    @@ integrations/tests/lens-closure-proof.test.ts: describe('Lens resolve closure bo
      ## package.json ##
     @@
          "test:integrations": "bun test ./integrations/",
    -     "test:e2e:satellite-live-replay": "playwright test .claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs --trace=on --output=\"${SATELLITE_REPLAY_EVIDENCE_DIR:?SATELLITE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
    -     "test:e2e:satellite-update-replay": "playwright test .claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs --trace=on --output=\"${SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR:?SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
    --    "test:e2e:emdash-kit": "playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence",
    --    "test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence",
    --    "test:e2e:emdash-conversion": "playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-emdash/test/.e2e-evidence",
    -+    "test:e2e:emdash-kit": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-kit-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --trace=on --output=\"$out\"'",
    -+    "test:e2e:declared-surfaces": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-declared-surfaces-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --trace=on --output=\"$out\"'",
    -+    "test:e2e:emdash-conversion": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-conversion-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --trace=on --output=\"$out\"'",
    +     "test:e2e:satellite-live-replay": "playwright test .claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts --trace=on --output=\"${SATELLITE_REPLAY_EVIDENCE_DIR:?SATELLITE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
    +     "test:e2e:satellite-update-replay": "playwright test .claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts --trace=on --output=\"${SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR:?SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
    +-    "test:e2e:emdash-kit": "playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence",
    +-    "test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --config .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts --trace=on --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence",
    +-    "test:e2e:emdash-conversion": "playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --config .claude/skills/dev-build-emdash/test/playwright.config.ts --trace=on --output=.claude/skills/dev-build-emdash/test/.e2e-evidence",
    ++    "test:e2e:emdash-kit": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-kit-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --trace=on --output=\"$out\"'",
    ++    "test:e2e:declared-surfaces": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-declared-surfaces-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --config .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts --trace=on --output=\"$out\"'",
    ++    "test:e2e:emdash-conversion": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-conversion-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --config .claude/skills/dev-build-emdash/test/playwright.config.ts --trace=on --output=\"$out\"'",
          "test:e2e:hero-small-h1": "node .claude/skills/dev-build-astro/test/hero-small-h1/run.js",
    -     "test:e2e:action-activation": "node .claude/skills/dev-build-astro/test/action-activation/run.js", 
    -     "test:audit-design-impeccable": "bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/",
    +     "test:browser-owner": "bun test --timeout=240000 ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts",
    +     "test:e2e:action-activation": "node .claude/skills/dev-build-astro/test/action-activation/run.js",
 8:  230c11c5c =  8:  5a3c76cb5 fix(scratch): move four in-checkout writer roots to os.tmpdir() mkdtemp roots
 9:  a13bda6cf !  9:  26e00a166 Move motion-runtime trace results root to os.tmpdir() mkdtemp
    @@ .claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js
     +const os = require('node:os');
      const path = require('node:path');
      const { chromium } = require('@playwright/test');
    - 
    + const { launchTestBrowser } = require('../../_shared/libraries/browser-owner/index.mjs');
     @@ .claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js: function createServer(rootDir) {
      }
      
10:  e969fa04b = 10:  f2a110c5a test(schema-spine): raise stages 8-9 per-test timeout to 240000 (plan D3)
11:  798962052 = 11:  2ae2022d0 fix(scratch): make run-fixtures .claude a real dir with per-entry links
12:  06140f5b3 = 12:  6d5d4e187 fix(page-measure): retry every blepsis op once on retryable launch failure
13:  63b13f4cb = 13:  4a3c79617 test(playback-probe): count persist-window IO calls by index, not timestamp
14:  c2c8e9d78 = 14:  9de687c37 fix(page-measure): include blepsis browser_launch_failed in transient launch retry
15:  7bc0b316a = 15:  d58fdb0bb fix(page-measure): retry ops on blepsis's retryable class; raise probe test ceiling
16:  8f83363fb = 16:  419612913 fix(page-measure): navigateTab re-anchors on target_not_found
17:  38b6f356d = 17:  92bd62601 fix(page-measure): retry silent blepsis exits; raise probe ceiling to 600s
18:  bd49b3769 = 18:  0b4a227fb fix(page-measure): widen transient retries to 3 attempts with settle delay
19:  515335b23 = 19:  0bc7f8434 test(scratch-inventory): give the audit a 120s ceiling
20:  4d11ed6ad = 20:  50ea436ed fix(probes): re-run an item once when a respawn drops its tab; widen play poll to 60s
21:  bcf608760 = 21:  fa3d8060f fix(verify-script-execution): open_tab retries cover two consecutive dead launches
22:  7758f144c = 22:  47e0284df fix(verify-script-execution): retry navigate on blepsis retryable envelopes
23:  fb9a3130c = 23:  67d9c9969 test: cite test-path changes made by the flaky-fix commits
24:  b1427d7f2 = 24:  606ecc928 fix(page-measure): declare the navigated target return type
25:  b68cb52f2 = 25:  5ec7662b5 test(schema-spine): revert the unmeasured 240s raise; the 30s floor stands
26:  84a35da10 = 26:  0ee3da45f fix(page-measure): recover lost targets at the measurement boundary, not inside navigate
27:  e94a2cc79 = 27:  606b6df77 fix(playback-probe): measure pause persistence across activated evals
28:  33b31572a = 28:  b8e4fc414 fix(probes): restart measurement items up to 3 attempts, restart persist measure on lost transport
29:  68b53ce53 = 29:  af0e07abd fix(playback-probe-test): seed an IO entry before waiting for playing state
30:  9a5527232 = 30:  809cf58d2 test(page-measure): regression guard for the post-dispatch lost-reply replay
```

Configured merge_covers includes all three ordinary checks. Running the configured merge check `verify` on the resolved head.


## Merge resumed — B — 2026-10-14 — attempt 0466fb29-7837-4000-bb17-774f82a70bf5

Fetch succeeded. Rebase onto origin/main reported up to date. Tested base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`. Tested top: `809cf58d2b337230352fd1af4d61d655604e1d8d`. Prior reviewed/saved holder head: `9a5527232fdcf43a20064ad5520fb327f999875c`. The earlier conflict resolutions and range-diff are recorded above. Repeated retired-lesson helper returned `none`. Worktree clean after the check.

Command exactly as invoked:

```sh
AKROGON_BASE=38ef05f8d24f2aca0efaa7661d8ab31e266b1cba akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run: `31470fe8-85d9-4fa6-9ab1-d7d75a9d25a9`. Exit: 1. Complete log: `implementation/check-verify-1791970141722-3700441.log`. The fast stage failed, so the core stage was not reached. Correction to the progress update: the cheap stage also failed, rather than passing.

- **F6 — Fix: new inventory source triggers main's browser-adoption scanner.** `browser-owner.test.ts:508` expected no offenders and received only `.claude/hooks/tests/scratch-root-inventory.test.ts`. The leaf-added file's line 58 comment contains `playwright test`, which the adoption scanner at lines 503–505 treats as an executable lane without `--config` or `TAMDOMA_BROWSER_HELPER`. This deterministic integration failure is caused by the holder's added source. Repair the source/scanner interaction without weakening real browser ownership checks.
- **F7 — Fix: inventory misclassifies temporary fixture outputs.** `scratch-root-inventory.test.ts:308` expected no violations and received `checkout-output-dir .../port-parallel.test.ts:71` and `:72`, the two `--output=test-results/run1` / `run2` arguments. Main's port-parallel test launches these commands with cwd `copies[0]` / `copies[1]`, each created by `mkdtempSync(path.join(os.tmpdir(), ...))` at line 58. These outputs resolve outside the checkout. The holder's new inventory assumes all relative test-results outputs are checkout-anchored without considering command cwd. This failing unit is the leaf's own C4 proof and cannot be accepted as known-red. A must repair the audit based on the real resolved output root and preserve detection of actual checkout writes.
- **F8 — Additional red, not attributed:** `prereq-fails.test.ts:115`, `brief criterion 2: each proof runs and passes with the prerequisite present > run-fixtures headless-chrome case passes with Chrome on PATH`, expected subprocess status 0, received 1 after 14032.71ms. The test does not expose subprocess output in its assertion. This file is unchanged by the leaf. No base-defect claim or comparison was made because F6/F7 already require holder repair. Hook suite terminal result: 3760 pass, 2 fail, 24404 expectations, 258 files, 147.53s.

No tests or expectations changed at merge. No push attempted. `akrogon phase flaky-test-fixes check.fix --slot B --attempt 0466fb29-7837-4000-bb17-774f82a70bf5 --culprit flaky-test-fixes` printed `ejected flaky-test-fixes` and `moved check.fix`. The evidence append initially failed on Python string quoting, so this entry was saved immediately after the state move. The command owns the restored head and phase transition.

Post-transition head observed: `809cf58d2b337230352fd1af4d61d655604e1d8d` (the rebased solo head remains). State confirms `phase: check.fix`, `fix_rounds: 3`.


## Re-check — B — 2026-10-14 — red merge repair F6–F8

Verdict: **ready**. Base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`. Prior reviewed/rebased head: `809cf58d2b337230352fd1af4d61d655604e1d8d`. Reviewed head: `165f80f921ab542064349873e83b10a5adb3b7a0`.

Scope: only `809cf58d2..165f80f92`, commits `b7ba0a424` and `165f80f92`, changing `skill-registry.ts` and `scratch-root-inventory.test.ts`. The saved merge head is an ancestor of HEAD and check.fix did not refresh the branch. No additional range-diff is required, and main's commits were not re-reviewed. Read the plan, design, report, own earlier review and affected live contracts. No code edits, commits, peer review consultation or push in this pass.

### Earlier findings

- **F6 resolved.** The inventory comment no longer matches the browser-adoption scanner's executable-command expression. The scanner itself remains unchanged. Its adoption test passes in the focused F6/F7 log, the configured cheap check and the final verify replay.
- **F7 resolved.** Relative `test-results` output now considers the spawn cwd. The actual `port-parallel.test.ts:71–72` calls use `copies[i]`, populated from `mkdtempSync(path.join(os.tmpdir(), ...))` at lines 56–61. These unresolved array bindings enter the review tier rather than being called checkout violations. Manually traced both outputs outside the checkout. Missing cwd and checkout cwd still fail. `check-f7-break-1791970618990-184235.log` proves replacing the real first call's cwd with `ROOT` turns the audit red with `checkout-output-dir`; current focused output is 8 pass / 0 fail across inventory and browser-owner. Final verify also passes both inventory tests.
- **F8 resolved.** `run-fixtures.ts` creates a real scratch `.claude/skills` and symlinks each skill directory. `getSkillRegistry()` calls `findSkillFiles()`, whose former Dirent-only directory check skipped those entries, leaving batch-lane without registered log paths. The repair follows directory symlinks before recursing. The pre-fix reproduction records `batch-lane: invalid log_path` and the headless fixture failure. `check-f8-green-1791970637292-186497.log` records all 11 prereq tests passing. The same headless case passes in the final verify at 15388.21ms. The existing real-boundary regression catches the defect without changing its expectation.

F1–F5 retain their earlier disposition. No repair-introduced Fix or Nit remains. Opened `.claude/docs/semantic-routing.md`, `.claude/hooks/README.md`, the reference index and hooks area. No documented behavior changed. No AREA.md or lesson removal occurs in the repair diff.

### Red-merge replay evidence confirmed

The report's `check.fix after merge verify red (attempt 0466fb29)` section records the rejected and rerun base/head pairs, causes, results and log references. Its abbreviated inline command explicitly points to the complete rejected command above in this review, and `implementation/compare-verify-1.yaml` carries the complete replay argv and cwd. Resolved those references and confirmed the command and arguments match the rejected configured verify command:

```sh
AKROGON_BASE=38ef05f8d24f2aca0efaa7661d8ab31e266b1cba akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Working directory: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes` for all three runs.

| Run | Base | Head | Exit | Retained log |
|---|---|---|---|---|
| Rejected merge | `38ef05f8d` | `809cf58d2` | 1 | `implementation/check-verify-1791970141722-3700441.log` |
| Repair replay | `38ef05f8d` | `165f80f92` | 1 | `implementation/check-verify-1791972586996-1664813.log` |
| Same-command retry | `38ef05f8d` | `165f80f92` | 0 | `implementation/check-verify-1791973252136-3198197.log` |

Confirmed terminal exits independently in the registered checkout's `issues/timings.jsonl`: rejected run `31470fe8-85d9-4fa6-9ab1-d7d75a9d25a9`, replay `d4033d3e-dc35-40a3-b428-751e4ea76460`, retry `5c61a26c-ff11-40e3-bb1f-e5994b8c8147`. The complete retry includes cheap, selftest and all core lanes. Selftest is 3762 pass / 0 fail.

The first replay's unrelated EmDash lane contains both an unnamed hook timeout after `cache-response.test.ts` and the cold-install timeout (61405.07ms, nested child status null). The unchanged cache tests and cold-install test all pass in the same-command retry, with cold-install at 17702.25ms. Neither repair file is imported by those tests, and no plausible leaf cause appears in their dependency path. The comparison's `inconsistent` state is the green-retry disposition, not evidence of a base defect. No base run or further retry is needed. Passing `implementation/compare-verify-1.yaml` on the phase move.

### Current checks and test-change citation

Registered timing records confirm `cheap`, `selftest` and `test_changed` each exited 0 during check.fix, after the latest repair edits, with logs `check-cheap-1791970717518-223884.log`, `check-selftest-1791970865776-239348.log` and `check-test_changed-1791971818722-424571.log`. Existing evidence is current and sufficient, so B ran no additional checks and did not run merge_checks.

The only new Test-Change trailer in the repair range is:

```text
Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts merge verify red on attempt 0466fb29 (F6: browser-owner adoption matched the comment at :58; F7: port-parallel.test.ts:71-72 --output runs in copies[i], an os.tmpdir mkdtemp from :58, not the checkout)
```

Accepted against the actual merge failure, scanner and temporary-cwd source above. `skill-registry.ts` does not match `src/test-files.ts`'s test-path rule. No test was skipped, filtered or disabled by the repair. Worktree remains clean.

Phase result: `akrogon phase flaky-test-fixes merge --slot B --verdict ready --compare implementation/compare-verify-1.yaml` exited 0 and printed `moved merge`. The command accepted the comparison and confirmed its existing repo red entry. Leaf is stopped for chart A to start, per operator order. No push attempted.


## Merge — B — 2026-10-14 — attempt 9edb2211-f4e0-487c-8c96-73f4dcfa48c3

Prior reviewed head: `165f80f921ab542064349873e83b10a5adb3b7a0`. Old base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`. Fetch succeeded. Rebase target: `79bd00cbe5be13101ed6003c585c15971468b158` (`origin/main`). Resolved head: `70cddbde4094bf564675b7279151272a62a864c3`. One package.json conflict: retained main's removal of forced `--trace=on` for the three affected E2E scripts, retained the leaf's tmpdir outputs and main's explicit Playwright config paths. No existing test assertion or fixture changed at merge. Retired-lesson helper returned `none`.

Range-diff:

```text
 1:  287cf4ea6 =  1:  0a1f1edd2 test(scratch-inventory): reproduce in-checkout scratch roots racing parallel lanes
 2:  1364f77d4 =  2:  e6255de4a test(scratch-writer-isolation): add writer cases for the in-checkout roots named by the scratch inventory
 3:  8dc348a0f =  3:  cdb34cd74 test(git-ops): run the timeoutMs case in a private repo and clear index.lock
 4:  83322ebea =  4:  7b6d8cdca fix(verify-script-execution): retry open_tab once on blepsis retryable launch failures
 5:  10f007ac0 =  5:  314d03ef1 fix(playback-probe): unthrottle poll yields, verify clicks, retry transient launch
 6:  bfa73c76a =  6:  59608ebc0 test(scratch-writer-isolation): point the lens-closure writer case at a test that writes a temp dir
 7:  91f35397e !  7:  f1a2aae39 test(scratch-roots): move emdash/e2e/playwright output roots out of the checkout
    @@ Commit message
         Test-Change: route-cli.test.ts launch-sequence.test.ts lens-closure-proof.test.ts citing plan D4: scratch roots moved to os.tmpdir; no expectation changed
     
      ## .claude/skills/dev-build-astro/test/action-activation/run.js ##
    -@@
    - import { spawn } from 'node:child_process';
    - import fs from 'node:fs';
    - import http from 'node:http';
    -+import os from 'node:os';
    - import path from 'node:path';
    - import { fileURLToPath } from 'node:url';
    - 
     @@ .claude/skills/dev-build-astro/test/action-activation/run.js: async function main() {
    -   const baseUrl = 'http://127.0.0.1:' + server.address().port;
    -   console.log('action-activation: serving ' + distDir + ' on ' + baseUrl);
    +   fs.mkdirSync(evidenceDir, { recursive: true });
    +   const outputDir = fs.mkdtempSync(path.join(evidenceDir, 'action-e2e-'));
        let code = 1;
     +  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'action-e2e-'));
        try {
    --    const spec = await run('bunx', ['playwright', 'test', 'e2e/actions.spec.ts', '--project=chromium', '--output=test-results/actions'], {
    -+    const spec = await run('bunx', ['playwright', 'test', 'e2e/actions.spec.ts', '--project=chromium', '--output=' + outputDir], {
    +     const spec = await run('bunx', ['playwright', 'test', 'e2e/actions.spec.ts', '--project=chromium', '--output=' + outputDir], {
            cwd: here,
    -       env: { ...process.env, ACTION_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), },
    -     });
    -@@ .claude/skills/dev-build-astro/test/action-activation/run.js: async function main() {
    -   } finally {
    -     await new Promise((resolve) => server.close(() => resolve()));
    -   }
    --  const traces = findTraces(path.join(here, 'test-results'));
    -+  const traces = findTraces(outputDir);
    -   console.log('action-activation: trace artifacts: ' + (traces.length > 0 ? traces.join(', ') : 'none'));
    --  const reportDir = path.join(here, 'test-results');
    -+  const reportDir = outputDir;
    -   fs.mkdirSync(reportDir, { recursive: true });
    -   const reportPath = path.join(reportDir, 'action-activation-report.json');
    -   fs.writeFileSync(reportPath, JSON.stringify({
     
      ## .claude/skills/dev-build-astro/test/hero-small-h1/run.js ##
    -@@
    - import { spawn } from 'node:child_process';
    - import fs from 'node:fs';
    - import http from 'node:http';
    -+import os from 'node:os';
    - import path from 'node:path';
    - import { fileURLToPath } from 'node:url';
    - 
     @@ .claude/skills/dev-build-astro/test/hero-small-h1/run.js: async function main() {
    -   const baseUrl = 'http://127.0.0.1:' + server.address().port;
    -   console.log('hero-small-h1: serving ' + distDir + ' on ' + baseUrl);
    +   fs.mkdirSync(evidenceDir, { recursive: true });
    +   const outputDir = fs.mkdtempSync(path.join(evidenceDir, 'hero-e2e-'));
        let code = 1;
     +  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-e2e-'));
        try {
    --    const spec = await run('bunx', ['playwright', 'test', 'e2e/hero.spec.ts', '--project=chromium', '--output=test-results/hero'], {
    -+    const spec = await run('bunx', ['playwright', 'test', 'e2e/hero.spec.ts', '--project=chromium', '--output=' + outputDir], {
    +     const spec = await run('bunx', ['playwright', 'test', 'e2e/hero.spec.ts', '--project=chromium', '--output=' + outputDir], {
            cwd: here,
    -       env: { ...process.env, HERO_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), },
    -     });
    -@@ .claude/skills/dev-build-astro/test/hero-small-h1/run.js: async function main() {
    -   } finally {
    -     await new Promise((resolve) => server.close(() => resolve()));
    -   }
    --  const traces = findTraces(path.join(here, 'test-results'));
    -+  const traces = findTraces(outputDir);
    -   console.log('hero-small-h1: trace artifacts: ' + (traces.length > 0 ? traces.join(', ') : 'none'));
    -   if (code !== 0) process.exit(1);
    -   if (traces.length === 0) { console.error('hero-small-h1: no trace.zip produced'); process.exit(1); }
     
      ## .claude/skills/dev-build-astro/test/lead-trigger/run.js ##
     @@
    @@ package.json
          "test:integrations": "bun test ./integrations/",
          "test:e2e:satellite-live-replay": "playwright test .claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts --trace=on --output=\"${SATELLITE_REPLAY_EVIDENCE_DIR:?SATELLITE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
          "test:e2e:satellite-update-replay": "playwright test .claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts --trace=on --output=\"${SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR:?SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required}/e2e\"",
    --    "test:e2e:emdash-kit": "playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence",
    --    "test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --config .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts --trace=on --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence",
    --    "test:e2e:emdash-conversion": "playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --config .claude/skills/dev-build-emdash/test/playwright.config.ts --trace=on --output=.claude/skills/dev-build-emdash/test/.e2e-evidence",
    -+    "test:e2e:emdash-kit": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-kit-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --trace=on --output=\"$out\"'",
    -+    "test:e2e:declared-surfaces": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-declared-surfaces-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --config .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts --trace=on --output=\"$out\"'",
    -+    "test:e2e:emdash-conversion": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-conversion-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --config .claude/skills/dev-build-emdash/test/playwright.config.ts --trace=on --output=\"$out\"'",
    +-    "test:e2e:emdash-kit": "playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence",
    +-    "test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --config .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence",
    +-    "test:e2e:emdash-conversion": "playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --config .claude/skills/dev-build-emdash/test/playwright.config.ts --output=.claude/skills/dev-build-emdash/test/.e2e-evidence",
    ++    "test:e2e:emdash-kit": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-kit-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --output=\"$out\"'",
    ++    "test:e2e:declared-surfaces": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-declared-surfaces-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --config .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts --output=\"$out\"'",
    ++    "test:e2e:emdash-conversion": "sh -c 'out=$(mktemp -d \"${TMPDIR:-/tmp}/e2e-emdash-conversion-XXXXXX\") && printf %s\\n \"e2e evidence: $out\" && playwright test .claude/skills/dev-build-emdash/test/e2e.spec.ts --config .claude/skills/dev-build-emdash/test/playwright.config.ts --output=\"$out\"'",
          "test:e2e:hero-small-h1": "node .claude/skills/dev-build-astro/test/hero-small-h1/run.js",
          "test:browser-owner": "bun test --timeout=240000 ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts",
          "test:e2e:action-activation": "node .claude/skills/dev-build-astro/test/action-activation/run.js",
 8:  5a3c76cb5 =  8:  aa3697f03 fix(scratch): move four in-checkout writer roots to os.tmpdir() mkdtemp roots
 9:  26e00a166 =  9:  e1f8a5ed2 Move motion-runtime trace results root to os.tmpdir() mkdtemp
10:  f2a110c5a = 10:  fac7f8488 test(schema-spine): raise stages 8-9 per-test timeout to 240000 (plan D3)
11:  2ae2022d0 = 11:  5908a9cf5 fix(scratch): make run-fixtures .claude a real dir with per-entry links
12:  6d5d4e187 = 12:  57606d0ab fix(page-measure): retry every blepsis op once on retryable launch failure
13:  4a3c79617 = 13:  8666b2e1c test(playback-probe): count persist-window IO calls by index, not timestamp
14:  9de687c37 = 14:  fd3455fe2 fix(page-measure): include blepsis browser_launch_failed in transient launch retry
15:  d58fdb0bb = 15:  a44d2a3ee fix(page-measure): retry ops on blepsis's retryable class; raise probe test ceiling
16:  419612913 = 16:  e8b7e3fc3 fix(page-measure): navigateTab re-anchors on target_not_found
17:  92bd62601 = 17:  7d0c5a6ea fix(page-measure): retry silent blepsis exits; raise probe ceiling to 600s
18:  0b4a227fb = 18:  90de869d2 fix(page-measure): widen transient retries to 3 attempts with settle delay
19:  0bc7f8434 = 19:  a24ada959 test(scratch-inventory): give the audit a 120s ceiling
20:  50ea436ed = 20:  426fb34a2 fix(probes): re-run an item once when a respawn drops its tab; widen play poll to 60s
21:  fa3d8060f = 21:  c01eec26d fix(verify-script-execution): open_tab retries cover two consecutive dead launches
22:  47e0284df = 22:  e6075a824 fix(verify-script-execution): retry navigate on blepsis retryable envelopes
23:  67d9c9969 = 23:  e193d60be test: cite test-path changes made by the flaky-fix commits
24:  606ecc928 = 24:  413daa257 fix(page-measure): declare the navigated target return type
25:  5ec7662b5 = 25:  e5d8e5e8d test(schema-spine): revert the unmeasured 240s raise; the 30s floor stands
26:  0ee3da45f = 26:  9349e8fda fix(page-measure): recover lost targets at the measurement boundary, not inside navigate
27:  606b6df77 = 27:  760d1124d fix(playback-probe): measure pause persistence across activated evals
28:  b8e4fc414 = 28:  61de43e48 fix(probes): restart measurement items up to 3 attempts, restart persist measure on lost transport
29:  af0e07abd = 29:  24c2444cf fix(playback-probe-test): seed an IO entry before waiting for playing state
30:  809cf58d2 = 30:  bc311c97b test(page-measure): regression guard for the post-dispatch lost-reply replay
31:  b7ba0a424 = 31:  85269efb5 fix(skill-registry): follow directory links when finding skill files
32:  165f80f92 = 32:  70cddbde4 fix(scratch-inventory): resolve relative --output against the spawn cwd
```

All ordinary checks are covered by merge verify. Running the exact configured verify command with refreshed AKROGON_BASE.

Automatic merge overlap found on range-diff review: action-activation and hero-small-h1 each had two outputDir declarations, because main already moved those roots outside the checkout to ~/.local/state/tamdoma/test-evidence. Interrupted preliminary verify run `c7e4f402-d4d6-47f3-a88f-e5f5ec7cd6d5` with SIGTERM (exit 143), before changing files. It is incomplete and makes no pass/base-defect claim. Scoped integration commit `f2f17008ad5fcd1594a1608126aa29cecfc11f92` removes only the duplicate tmpdir declarations, retaining main's external evidence roots and all assertions. Both Node syntax checks and git diff --check pass. Fresh complete verify required.

Full verify exited 0 on head `f2f17008ad5fcd1594a1608126aa29cecfc11f92`, base `79bd00cbe5be13101ed6003c585c15971468b158`. Run `bb450e7b-c648-40cf-a6a7-7fabc59b11fc`. Log: `implementation/check-verify-1791974693211-1322051.log`. Complete cheap, hook selftest and core stages passed. No advisory failures.

Command exactly as invoked:

```sh
AKROGON_BASE=79bd00cbe5be13101ed6003c585c15971468b158 akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Merged --check with attempt 9edb2211-f4e0-487c-8c96-73f4dcfa48c3 exited 0 and printed `ok`. The evidence append first failed due to Python literal quoting and was corrected before push. Worktree clean. Completion owner flaky-tests has one leaf; its ISSUE.md and leaf brief read.
