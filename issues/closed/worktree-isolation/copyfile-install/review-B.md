# Review B

Date: 2026-10-11
Phase: check.review
Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Reviewed head: `bcecc0977b5f9f9be3e5fa0a41da9a8d3fd8e038`
Verdict: **fix**

Reviewed the whole diff against brief.md, plan.md (including implementation notes), design.md and implementation/report.md. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: Default installs still hardlink, so done-criterion 1 is unmet

Source: a normal flagless `bun install` in the framework checkout or worktree, including the currently configured setup/check commands. `bunfig.toml:2` adds `backend = "copyfile"`, but Bun 1.4.2 ignores that setting. The implementation report explicitly leaves brief done-criterion 1 unverified. Implementation notes cannot replace a binding design decision or done-criterion.

Consequence today: these installs still share file inodes with Bun's cache and other installs. The leaf does not deliver the promised default install isolation.

Evidence: on the same home filesystem as the checkout/cache, a temporary project with the reviewed repo's exact bunfig.toml and typescript@5.9.3 produced **134 files with link count >1** after `bun install` (exit 0). Removing its node_modules and running `bun install --backend=copyfile` produced **0** (exit 0). The temporary project was removed. A separate system-temp probe produced 0 even without the flag, demonstrating why a different-filesystem probe cannot establish that the setting works. This agrees with implementation/report.md and implementation/return-1.md's real worktree observations.

Hits: brief done-criterion 1 and binding design install-sharing 1a. A must reconcile the plan/design and the supported install mechanism with the operator. Adding the flag to lifecycle setup alone does not make arbitrary flagless installs satisfy the current criterion. This requires plan/design resolution, so it is not a routine code repair for B. No credential or permission operation was blocked during review.

### F2: The real EmDash unit-suite entry point still installs in the committed fixture

Source: `bun run test:emdash-kit`, which is called by `framework:verify:rest-b` and therefore by the merge gate. `package.json:55` still runs `bun install --frozen-lockfile --cwd ./.claude/skills/dev-build-astro/test/emdash-kit/site` before the unit tests. Converting emdash-kit/e2e.spec.ts does not convert this install. `cache-response.test.ts:62` also imports an explicit site/node_modules path, so removing the command prefix alone would break an existing consumer.

Consequence today: the gate recreates a fixed node_modules directory inside the same converted EmDash fixture and retains it between runs. Those packages remain hardlinked, and parallel runs share the installation. The report's post-fixture cleanliness evidence misses the real gate entry point.

Evidence: the site initially had no node_modules. Running the exact install prefix above returned exit 0, created the committed fixture's node_modules, and produced **55,217 files with link count >1**. Source inspection confirms the command has no disposal and the unit tests do not dispose this install. Review removed the probe-created directory and verified its absence. No test expectation needs weakening.

Hits: brief's fresh-root requirement, done-criteria 2 and 3 for the converted EmDash fixture, and plan D3's single test-install entry point. Convert this actual test command and its dependency consumers to the fresh-root mechanism, retaining the unit suite's existing behavior and cold-install regression proof. Verification must include `test:emdash-kit` and absence of in-tree node_modules after success and failure.

## Verification and scope

- Dependency setup: configured `flock ... sh -c 'bun install --frozen-lockfile'`, exit 0.
- Focused rerun: `bun test --isolate ./.claude/hooks/tests/fixture-install.test.ts`, **4 pass, 0 fail, 16 assertions**. Rerun justified by failure-cleanup and frozen-lockfile concerns. The helper removes its temporary root when installation throws and returns an idempotent disposer on success.
- Existing report evidence accepted for hooks:selftest (3508 pass), parity (23 pass), contracts and the individual converted fixture runs. No unrelated broad rerun or merge_checks command was run.
- Read caller rebinding, cleanup, helper copying/filters, production install flags, seed recording resolution, and the EmDash CSP assertion change. The CSP test change cites the real worker withCsp contract introduced by a7ae4099e and preserves a behavioral assertion.
- Read testing.md, reference-index.md, hooks/README.md, docs/validation.md and csp-spine/recordings/README.md for the affected documented behavior. The live capture still survives under the preserved EVIDENCE/capture.json path even though its copied fixture path is disposed. The two new AREA helper descriptions match its behavior.
- Listed paths named by both changed AREA.md files from the repository root. Every concrete named path exists, including fixture-install/index.mjs, hook entry/rules/validators/preload, the shared libraries/scripts, workflow contracts, and linked area/guide documents. Pattern paths were treated as patterns. No dead-pointer finding.
- Converted callers contain no `existsSync.*node_modules` or `lstatSync.*node_modules` skip blocks. Final `find .claude -name node_modules -prune` returned no paths. Final git status was clean. The unchanged package command in F2 recreates residue when used.

## Test-Change trailers

Listed from `35bd4ce02db82187c70f687f8e65d9fcc378eecf..HEAD`, judged using akrogon's src/test-files.ts path rule:

- df8c08179: `.claude/hooks/tests/csp-spine.test.ts` and `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`: plan U2, fresh-root installation.
- 4c964344d: `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`, `hero-small-h1/run.js`, `action-activation/run.js`, `lead-trigger/run.js`, `version-migration/run.js` (same test prefix), and `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`: plan U4, fresh-root installation.
- 1d3254a97: `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` and `declared-surfaces/e2e.spec.ts`: plan U3, fresh-root installation. `.claude/skills/dev-build-astro/test/declared-surfaces/seed.ts`: plan U3, committed recording location for the copied seed.
- f1a526bfd: `.claude/skills/dev-build-emdash/test/e2e.spec.ts`: existing assertions contradicted the committed withCsp worker contract (a7ae4099e).

All existing changed test files have a source-bearing trailer. 4f102aa3f adds a new test and does not change an existing matched test file. No unsupported deletion or weakening found.

## Nits and operator actions

None. F1 is an unresolved plan/design criterion, rather than an operator-only access finding. No reusable Nit remains to record as a lesson.

## check.repair — 2026-10-11

Input head: `bcecc0977b5f9f9be3e5fa0a41da9a8d3fd8e038` (unchanged from initial review).

Read both initial reviews. Review A contains no Fixes. Both B Fixes require work reserved to A by check-issue's repair rules. No code edits or repair commits were made, and neither Fix is closed.

### Handed to A

- **F1**: plan/design change required. Bun 1.4.2 does not support the binding bunfig backend mechanism, and the flagless done-criterion remains unmet. Resolve the supported mechanism and acceptance criterion with the operator before claiming completion. B must not edit plan.md or design.md.
- **F2**: missing implementation unit. Plan U3 and implementation/brief-3.md own only the Playwright spec conversion. They omit package.json's `test:emdash-kit` install and the unit-suite dependency consumers (`cache-response.test.ts`, `worker-response.test.ts`, and the existing cold-install regression). A must plan and implement the missing command conversion with the shared fresh-root installer, preserving the existing unit assertions and cold-install coverage. Prove command success plus disposal on success/failure and no in-tree node_modules afterward.

### Verification disposition

- F1 remains red by the review's same-filesystem proof: flagless install 134 hardlinked files versus 0 with the backend flag. No supported plan change has occurred that would resolve it.
- F2 remains present in the unchanged package command and dependency imports. The review's exact install-prefix probe created 55,217 hardlinked files in the committed fixture and was cleaned up.
- No code changed during this pass, so existing recorded checks and per-fixture proofs remain applicable. No checks were repeated and no merge_checks command was run. All criteria/checks must be replayed after A's implementation, with criterion 1 assessed against the resolved binding design.
- Final git status is clean, and `find .claude -name node_modules -prune` returns no paths. No operator-only access finding or reusable B Nit is open.

Requested destination: `check.fix` for both handed-off items.

## Re-check — 2026-10-11

Prior reviewed head: `bcecc0977b5f9f9be3e5fa0a41da9a8d3fd8e038`
Repair head: `8db7b52e612beee5e16ef433a7dad2adc3ed455c`
Original base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Verdict: **fix**, with pass stopped for an infrastructure guard red on base.

Inspected only the repair diff: d0e1b6e61 converts the EmDash unit consumers and removes the package-command install prefix; 8db7b52e6 removes the inert bunfig key. Read the amended brief/design and report repair entries. No merge-rejection replay applies to this check.fix pass.

### Earlier findings

- **F1 resolved against the amended contract**: binding design 1a and brief criterion 1 now explicitly require the backend flag, and the registered setup carries `bun install --frozen-lockfile --backend=copyfile`. The inert bunfig install table is gone, and the test preload is unchanged. Replayed flagged setup, exit 0. `find node_modules -type f -links +1 -not -path 'node_modules/bun/*'` returned no paths. The earlier flagless claim is no longer the acceptance criterion.
- **F2 resolved for successful runs**: `test:emdash-kit` now runs the unit suite without an in-tree install prefix. Its two site-dependency consumers use the shared helper and dispose after tests. Replayed `bun run test:emdash-kit`: **116 pass, 0 fail, 626 assertions, 15 files, 8.12 s**, including cold-install.test.ts. Final `find .claude -name node_modules -prune` returned no paths and git status was clean. Failure disposal has the new defect below.

### F3: Worker initialization failure leaks the repair's installed fixture

Introduced by d0e1b6e61 in `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`. `createFixtureRoot` installs the site before the worker bundle is compiled, but the cleanup hook is registered only after bundle.success, Miniflare construction and `await mf.ready`. A worker compilation error throws before any disposer is registered.

Source/scenario: the real `test:emdash-kit` worker-response test loads and bundles site/src/worker.ts. A failed bundle, which this test already explicitly detects with `if (!bundle.success) throw`, now leaves the newly installed fixture root on disk. This is the failure outcome expressly named by brief done-criterion 2. It also affects standalone unit runs outside run-check, where outer TMPDIR cleanup cannot remove the leak.

Proof: copied the exact reviewed worker-response.test.ts and its committed site into a temporary skill layout, linked only the shared library, and introduced a syntax error in the copied site/src/worker.ts. Ran `bun test <copied worker-response.test.ts>` with a dedicated TMPDIR. Terminal result: **exit 1, 0 pass, 1 fail, 1 error**, `Expected "}" but found "error"` and `Unexpected }` from the copied worker source. After the process exited, **one installed fixture root remained**, `run-temp/site-XW1gG2/site/node_modules`. The entire reproduction directory, including the leaked root, was removed by review cleanup. No committed source or expectation was changed.

Consequence today: a failed worker initialization leaks its installed packages, violating criterion 2's success-and-failure disposal requirement. Ensure cleanup covers initialization before the existing hook is reached, and leave a regression proof that confirms root absence after a real compile failure. This is a new repair defect, not a reopening of the initial diff.

### Guard failure and base comparison

The report identifies a newly installed akrogon ancestor guard failure. All configured checks now begin with `akrogon guard ancestors`. Directly replayed that exact gate component from this worktree: **exit 1**, `ancestor /home/ivan/Work/infra/tamdoma/framework holds node_modules or package.json`. No file in the four-file repair diff changes the guard or the registered nested worktree location.

Compared the same command against a detached checkout of the original base, allocated with `base_worktree=$(mktemp -d)` under the registered issues/worktrees parent to preserve the material condition causing the failure: a worktree nested beneath the framework checkout. Installed dependencies there with the current flagged setup under the installation lock, **exit 0**. Ran `akrogon guard ancestors` from that base checkout, **exit 1**, with the identical terminal error. Removed the detached base checkout with `git worktree remove --force`, **exit 0**.

Preserved logs outside the detached worktree:

- Leaf: `/tmp/akrogon-1000/copyfile-install-2258dbe2ef28/tmp.PNIyEOUoIS/leaf-guard.log`
- Base: `/tmp/akrogon-1000/copyfile-install-2258dbe2ef28/tmp.PNIyEOUoIS/base-guard.log`
- Base setup/add: `base-setup.log` and `base-add.log` in the same directory.

Both failing log tails contain `ancestor /home/ivan/Work/infra/tamdoma/framework holds node_modules or package.json`. Both completed with exit 1. The base failure explains the leaf failure: both layouts share the same rejected checkout ancestor, independent of the implementation/repair commits. This is a real conflict between the live akrogon guard and the registered worktree placement, not an incorrect test expectation. Per the red-on-base rule, this pass ends failed rather than handing off to repair or merge. The operator must reconcile the akrogon location guard and registered worktree layout before resuming. F3 remains open.

### Repair trailers and final state

d0e1b6e61 carries Test-Change trailers for cache-response.test.ts and worker-response.test.ts, both citing F2's temporary dependency resolution. Existing behavioral assertions are preserved. 8db7b52e6 changes no test file. No code was changed or committed in re-check. No merge_checks command was run. No reusable B Nit remains.

## Re-check of F3 repair — 2026-10-11

Prior reviewed head: `8db7b52e612beee5e16ef433a7dad2adc3ed455c`
Repair head: `c396a6b6204b2aaf250fa39193883e41c7452ee0`
Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Canonical worktree: `/home/ivan/.akrogon/worktrees/framework/copyfile-install`
Verdict: **fix**, because the required selftest check failed.

Reviewed only the four-file c396a6b62 repair. The helper registers an exit disposer and removes that listener on disposal. Worker setup now disposes the fixture inline when boot fails after an await, and disposes Miniflare when its ready promise fails. Cache setup has the equivalent inline fixture cleanup. Existing response assertions are unchanged.

### Earlier findings and infrastructure

- **F1/F2 remain resolved** under the amended brief/design and converted EmDash command.
- **F3 resolved**: repeated the exact copied-worker syntax-error scenario from the earlier review, using the reviewed test file and fixture in a temporary skill layout with a dedicated TMPDIR. The child exited 1 with the expected worker parser error, and **0 fixture roots remained**. Removed the entire proof directory. The helper regression added by this repair separately covers synchronous caller failure at process exit; the inline cleanup covers Bun's module failure after an await.
- **Ancestor-location blocker resolved**: the operator moved the worktree outside the framework checkout. `akrogon guard ancestors` now exits 0, and both configured checks below passed their ancestor/own-modules gates. The report's older infrastructure note describes the superseded location.

### Verification

- `bun run test:emdash-kit`: **116 pass, 0 fail, 626 assertions, 15 files, 8.35 s**, including the cold-install regression.
- Configured `test_changed` runner, including ancestor guard, locked flagged setup, own-modules guard, required AKROGON_BASE assertion, parity and contracts: **exit 0**, parity **23 pass / 0 fail**, contracts **ok** with the same pre-existing warnings. Log: `implementation/check-test_changed-1791699143888-3785453.log`.
- Configured `selftest` runner with the same guards/setup: **exit 3**, stopped at `.claude/hooks/tests/playback-probe.test.ts` with `BROWSER_UNAVAILABLE`. Log: `implementation/check-selftest-1791699217190-3773050.log`.
- Final git status is clean. `find .claude -name node_modules -prune` returned no paths. The selftest's unchanged batch-scripts.test.ts deletes its tracked temporary worker SKILL.md during cleanup; restored that test-caused deletion to its exact pre-run HEAD content.

### F4: Required selftest check exits with BROWSER_UNAVAILABLE

This is a failed required check, rather than an asserted code defect or a new browser feature request. The configured selftest run completed with exit 3 before reaching the suite summary. Its terminal tail is:

```text
.claude/hooks/tests/playback-probe.test.ts:
page-measure: runtime /tmp/page-measure-Gk8bsx
page-measure: runtime removed /tmp/page-measure-Gk8bsx
BROWSER_UNAVAILABLE
error: script "hooks:selftest" exited with code 3
```

Hits: the required `checks.selftest` gate. The four-file repair diff changes neither playback-probe.test.ts nor its page-measure/browser launcher. No code cause is claimed without evidence, but a failed required check cannot receive ready/nits.

Performed the specific-concern base comparison once. Allocated a detached original-base checkout using `base_worktree=$(mktemp -d)`, installed dependencies with the current flagged setup under flock (exit 0), and ran the **same inner command `bun run hooks:selftest` with its full whole-folder scope**. Reconstructed the run-check environment from its allowed HOME/PATH/XDG_CACHE_HOME/NODE_DISABLE_COMPILE_CACHE fields plus a dedicated TMPDIR and AKROGON_BASE. The detached checkout has no registered leaf mapping, so the outer run-check wrapper was not used there. No browser override was added, no test was narrowed, and no timeout/interruption was applied.

Base terminal result: **exit 0, 3504 pass, 0 fail, 22982 assertions, 233 files, 223.18 s**. Its successful browser scenario therefore does not establish a red-on-base disposition. Follow the repair path and investigate the leaf's required-check failure without weakening browser assertions or calling it a base defect. No automatic leaf rerun was performed.

The detached base checkout was removed with `git worktree remove --force`, exit 0. Evidence copied into the leaf for retention:

- Leaf log: `implementation/check-selftest-1791699217190-3773050.log`.
- Base log: `implementation/review-B-base-selftest-35bd4ce02.log`.
- Base terminal status/command: `implementation/review-B-base-selftest-35bd4ce02.json`.
- Base setup log: `implementation/review-B-base-setup-35bd4ce02.log`.

Base log tail ends with `3504 pass`, `0 fail`, and `Ran 3504 tests across 233 files. [223.18s]`; leaf log ends with the browser error quoted above. Both command exit statuses were retained before output summarization.

### Trailers and disposition

c396a6b62 has Test-Change trailers for fixture-install.test.ts, cache-response.test.ts and worker-response.test.ts, each citing F3's cleanup mechanism. No existing behavioral assertion was weakened or removed. No documented behavior changed beyond the reviewed failure-cleanup guarantee. No new code defect or reusable Nit found in the repair. No code was changed or committed, and no merge_checks command was run.

Requested destination: `check.repair` for the required-check failure F4. F1–F3 are closed.

## check.repair of F4 — 2026-10-11

Input head: `c396a6b6204b2aaf250fa39193883e41c7452ee0`
Final head: `05e58b0b6ac58fbedca182597ba573612981e5a6`
F1–F4 are closed. No handed-to-A items or operator actions remain.

### Root cause and repair

Reproduced playback failure inside `akrogon run-check`, exit 3. Replayed Chrome's exact launch arguments with stderr visible in the same constructed environment. Chrome aborted with exit 134 and:

```text
FATAL:chrome/browser/process_singleton_posix.cc:313
Socket path too long: /home/ivan/.akrogon/scratch/framework/copyfile-install-2258dbe2ef28/run-4a9Lr7/com.google.Chrome.mIsQ4c/SingletonSocket.
```

The launcher already shortened its profile/blepsis runtime path, but Chrome inherited the long check TMPDIR for its own singleton socket. This explains why the earlier base run, with a shorter temporary directory, passed. It is a temporary-directory contract defect, not absent browser installation.

- **0dbb7000f** adds the regression first: the existing real-browser runtime test now includes a 78-character TMPDIR representative of the rejected check path. Before the fix: **2 pass / 1 fail**, long-path child **exit 3, BROWSER_UNAVAILABLE**.
- **9ec6abc5c** fixes the shared launcher once: Chrome's child environment uses the existing isolated runtime directory as TMPDIR. No global browser configuration, caller-specific workaround, retry, or new fallback was added. After the fix: runtime tests **3 pass / 0 fail**, including the long-path case and runtime absence after shutdown.

The exact playback test under run-check then passed: **1 pass / 0 fail, 2 assertions**, exit 0. Diagnostic log: `implementation/check-F4-chrome-stderr-1791699599675-468616.log`; playback proof log: `implementation/check-F4-playback-fixed-1791699659288-501148.log`.

### Stale F2 command expectation exposed by the complete suite

With the browser launch fixed, selftest reached its summary: **3508 pass / 1 fail**, exit 1. The sole failure was verify-aliases.test.ts requiring a `bun install` prefix in `test:emdash-kit`. That expectation directly contradicts F2's accepted removal of the in-tree install and brief criteria 2/3. Its cause is in the leaf's package-command diff, so no unrelated base comparison applies.

**05e58b0b6** changes this command expectation in its own commit. It retains the single-lane and unit-before-e2e assertions, requires a unit command, and now rejects the install prefix. Focused before/after: **16 pass / 1 fail** → **17 pass / 0 fail**. No behavioral browser or response assertion was weakened. The Test-Change trailer cites F2 and the isolation criteria as the source contradicting the old expectation.

### Final verification

Every configured checks command was run in this repair pass, with ancestor guard, locked flagged setup, own-modules guard and the constructed check environment:

- `checks.parity`: exit 0, **23 pass / 0 fail**. Log: `implementation/check-parity-1791699668997-520927.log`.
- `checks.contracts`: exit 0, **contracts: ok**, existing malformed-outputs warnings unchanged. Log: `implementation/check-contracts-1791699669407-522396.log`.
- `checks.test`: exit 0. Log: `implementation/check-test-1791699671010-522722.log`.
- `checks.test_changed`: exit 0, including the required AKROGON_BASE assertion. Log: `implementation/check-test_changed-1791699672597-523987.log`.
- Final `checks.selftest`: exit 0, **3509 pass / 0 fail, 22997 assertions, 234 files, 180.46 s**. This includes playback, the corrected alias contract, fixture-install (5 tests) and csp-spine (18 tests). Log: `implementation/check-selftest-1791700048335-882509.log`.

The four shorter check results remain applicable after 05e58b0b6, which changes only the selftest's alias assertion. The full selftest was rerun because of that change and the preceding failure. No merge_checks command was run.

Done-criteria proof disposition:

1. Flagged repo setup is carried by every configured check. Final link-count scan excluding the documented Bun internal self-links returned no hardlinked files.
2. Fixture-install's success/failure/disposal tests and csp-spine pass in the final full suite. The F3 broken-worker proof from the preceding review remains applicable: this repair changes no fixture-installer/EmDash setup code. Browser runtime tests also prove cleanup after the long-path launch. Existing per-fixture success evidence remains valid for unchanged fixture callers.
3. Final `find .claude -name node_modules -prune` returns no paths. No fixture installation skip block was added. Final git status is clean.
4. The existing per-fixture warm-install timings remain applicable because this repair changes browser launch environment and a stale command assertion, not fixture copying or installation.

Restored only the selftest-caused deletion of tracked test-bsf-scripts-batch/SKILL.md to its exact pre-run HEAD content. No iteration-created helper or fixture was retained in the code worktree. Existing documentation remains accurate for the corrected launcher contract.

Repair trailers: 0dbb7000f cites F4's real configured TMPDIR for page-measure-runtime.test.ts; 05e58b0b6 cites F2 and criteria 2/3 for verify-aliases.test.ts. 9ec6abc5c modifies only the launcher. No co-author trailers, open reusable Nits, or new lessons to record.

Requested destination: `merge`.

## Re-check after merge failure M1 — 2026-10-11

Prior reviewed/repaired head: `05e58b0b6ac58fbedca182597ba573612981e5a6`
Repair head: `a383ab71be30d25fce3623659c3d8a6d067aeb40`
Verdict: **fix**.

Reviewed only a383ab71b's two-file repair, the preceding merge finding M1 and implementation/report.md's round-3 entry. F1–F4 remain closed. No peer initial review was reopened.

### M1 remains open: the copied runner still does not execute real gates

The helper import now resolves through FIXTURE_INSTALL_HELPER, but `mpa-navigation/run.js:19–20` still derives skillDir/scriptsDir from the copied script's sourceDir. The real source is unchanged run-meta.test.mjs's copied-fixture invocation: it copies only mpa-navigation into an OS scratch directory, sets the helper override, corrupts composition maps and analytics config, then runs the copied run.js.

The helper correctly copies/installs that corrupted project into another fresh root, but it does not supply the skill's verifier scripts. For the actual meta-test layout, scriptsDir resolves into the scratch ancestry instead of the committed dev-build-astro/scripts directory. Consequently, every verifier command fails to load its module. The runner labels any nonzero command `gate failed: <name>`, so both required labels appear even though the real gate logic never executes.

Evidence:

- Replayed `node .claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs`: **exit 0**, `[PASS] run-meta: corrupted run.js reports both gate failures`.
- Reproduced that same caller's copy/filter/symlink/corruption/child argv/environment in a temporary directory while retaining the child's output. Child **exit 1**, both required gate labels present, but **all 15 script modules missing**. Representative output:

```text
Error: Cannot find module '/tmp/akrogon-1000/scripts/verify-composition-coverage.js'
Error: Cannot find module '/tmp/akrogon-1000/scripts/verify-analytics-id.js'
Error: Cannot find module '/tmp/akrogon-1000/scripts/verify-mockup-prefix.js'
mpa-navigation: gate failed: mockup-prefix
mpa-navigation: FAILED
```

The same output lists missing verify-astro-architecture.js, verify-404.js, verify-astro-data-granularity.js, verify-markdown-leak.js, verify-h1-meta-content.js, verify-motion-coverage.js, verify-sitemap.js, verify-nonindexable-archetypes.js, verify-nav-closure.js, verify-consent-lifecycle.js, verify-script-execution.js and verify-schema-conformance.js. Removed the entire reproduction directory; no in-tree node_modules or git changes remain.

Consequence today: the required merge gate can accept a false PASS without proving the real composition-coverage/analytics-id failure-reporting contract. This is the unresolved second half of the original M1 finding, which explicitly required retaining the real script root. The repair must bind that root for the copied caller, and verification must establish real gate execution, not merely labels from module-load failures. Do not weaken the existing corruption checks.

### M2: Required merge-rejection replay evidence is missing

This check.fix pass came from a red merge ending. The check-issue re-check rule requires implementation/report.md to carry the exact rejected command and arguments, rejected base/head, rerun base/head, and result. Its round-3 entry records only the focused meta-test and normal fixture run. It contains no full rejected-command replay, its result, or the required SHA pair records. The earlier merge artifact in review-B.md establishes the rejected run but does not substitute for the required report/replay.

Required rejected-run identifiers:

- Attempt `a88b2ac0-b65c-40c5-ad79-eccb666f9019`.
- Tested base `b98039b3297d32b4b8b9b097b529e8ff11814d9c`.
- Tested top `07e5d7e812b79927ae6003bac46bc1bfdd1d6f35`.
- Rejected command: the configured `akrogon run-check --name verify -- sh -c ...` invocation recorded verbatim in the preceding merge-attempt entry, including guards, locked flagged install and `bun run framework:verify`.

Consequence: the merge-gate failure has not been shown repaired by the required replay. This is material verification evidence, expressly a Fix under the re-check rule. A must run the exact rejected command after correcting M1 and record both SHA pairs, command/arguments and terminal result in implementation/report.md. B ran no merge_checks command.

### Trailers and final state

a383ab71b carries Test-Change trailers for run.js and run-meta.test.mjs, both citing M1 and the copied-fixture helper resolution. The existing corruption and gate-label expectations are unchanged. The source justifies the helper binding, but its evidence does not establish execution of the actual verifiers. No additional code defect or reusable Nit is asserted. No documented behavior changed in the two-file repair.

Flagged dependency setup exited 0. Focused reruns were justified by the changed copied-runner behavior and the original M1's script-root concern. Final git status is clean and the committed MPA fixture contains no node_modules. No code was changed or committed during review.

Requested destination: `check.repair` for unresolved M1 and missing replay evidence M2.

## Merge attempt a88b2ac0 — 2026-10-11

Attempt: `a88b2ac0-b65c-40c5-ad79-eccb666f9019`.
Tested base: `b98039b3297d32b4b8b9b097b529e8ff11814d9c`.
Tested top: `07e5d7e812b79927ae6003bac46bc1bfdd1d6f35` (matched prompt and clean HEAD before run).
Carried member: copyfile-install, saved head `05e58b0b6ac58fbedca182597ba573612981e5a6`, applied tip `9c66410eec13773d77a205ee2e8bf94ee1c1fab8`.
Holder saved head: `9d2927f9f75a7a8d77bdc392f9f47d36dee4a742`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/root-influence`.
All leaf checks are named in merge_covers, so only configured merge_checks.verify ran. No fetch, rebase or commit performed by B.

Exact invoked command:

```sh
akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

The configured runner constructs its own check environment and scratch; AKROGON_BASE was refreshed from config to the tested base. Terminal result: exit 1. Fast stage passed; core stage completed in 299.0s, exit 1. Full log: `/tmp/akrogon-1000/root-influence-f17b6bd14bac/root-influence-merge-HZnnx43V/verify.log`. Exit status independently preserved in `verify.exit`.

### M1 — Fix attributed to copyfile-install: copied MPA runner cannot import fixture-install

Real source: required merge command's `test:sb-mpa-meta`, running `.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs`. Its existing contract copies the MPA fixture folder to a test-owned `mpa-meta-*` root, corrupts the composition maps and analytics config, launches copied run.js, and requires both real gate failures.

copyfile-install adds `import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs'` to run.js:8. That relative import resolves from the copied script in OS scratch instead of the checkout. The unchanged run-meta caller copies only the fixture folder, so the helper is absent at the required relative layout. The copied process dies before executing any gate. Changing sourceDir also makes skillDir derive from scratch, so preserving helper resolution alone is insufficient unless the real script root remains bound correctly.

Actual output: `[FAIL] run-meta: output missing "gate failed: composition-coverage"; output missing "gate failed: analytics-id"`, followed by `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/_shared/libraries/fixture-install/index.mjs' imported from /tmp/akr-7zM8U2/mpa-meta-qaMXbF/run.js`, then exit 1. This is the only failing task; other printed negative-case FAIL messages belong to passing selftests. Root-influence's seven previously failed fixture scenarios pass in this run.

Consequence today: framework:verify is red, and the real MPA runner failure-reporting contract no longer reaches its gates. Attributed diff: the carried member's mpa-navigation/run.js conversion (base to applied member tip); the meta-test is unchanged. This trace establishes a direct stack cause, so no detached-base rerun is warranted. Preserve the copied-fixture meta-test's gate checks while making the fixture conversion work for that caller. Record fail-before/pass-after and full replay evidence under copyfile-install.

Before phase handoff, verification-created context-loading-coverage.md was restored from HEAD, and only the generated Python __pycache__ bytecode file/directory was removed. Worktree was clean before the run and clean after cleanup. No code commits or push attempted. Requested check.fix for culprit copyfile-install, not holder root-influence.

Phase result: `ejected copyfile-install`, `moved check.fix`. Confirmed culprit restored head: `05e58b0b6ac58fbedca182597ba573612981e5a6`. Holder remains in merge for command-owned restacking. No completion lines printed and no broadcast required.


## check.repair — 2026-10-11 — copied MPA script binding

Starting reviewed head: `a383ab71be30d25fce3623659c3d8a6d067aeb40`. Base remains `35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Repaired head: `0469778e9eceab76219f14593874d58fda32a986`.

### M1: script-path defect repaired, existing corruption expectation handed to A

Reproduction commit `aeaba2e85` adds two assertions to the existing real merge meta-test: no verifier MODULE_NOT_FOUND, and the removed analytics config must produce ANALYTICS_ID_CONFIG_NOT_FOUND. Existing corruption and gate-label assertions remain unchanged. Before fix, `node .claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs` exited 1:

```text
[FAIL] run-meta: a verifier module failed to load; analytics verifier did not detect the removed config
Error: Cannot find module '/tmp/akrogon-1000/scripts/verify-schema-conformance.js'
```

Fix commit `0469778e9` binds scriptsDir through MPA_SCRIPTS_DIR for the copied caller, retaining the sourceDir-derived path for the normal caller. Both commits carry exact test-file Test-Change trailers citing M1's real required merge meta-test. No existing test expectation was changed.

After fix, that same command exited 1 solely on the old composition expectation. Both new regression assertions passed, and the actual analytics verifier ran:

```text
[FAIL] run-meta: output missing "gate failed: composition-coverage"
mpa-navigation: gates: composition-coverage=pass astro-architecture=pass ... consent-lifecycle=FAIL analytics-id=FAIL ...
CONSENT_CONFIG_NOT_FOUND: <fresh fixture>/analytics-config.yaml
ANALYTICS_ID_CONFIG_NOT_FOUND: <fresh fixture>/analytics-config.yaml
mpa-navigation: gate failed: analytics-id
```

This exposes an existing wrong expectation: verify-composition-coverage.js:112 checks custom maps only when customDir exists, and likewise templatesDir:167; removing the maps yields zero composition sections and no violation in this fixture. The normal fixture also reports zero composition sections. Module-load failures previously made the old meta-test pass falsely. This is directly reached by the required merge meta-test, not a handcrafted new scenario. The remaining correction belongs to A under the skill's explicit test-expectation rule. Do not change the product verifier to make missing maps fail without a current source contract. Preserve the meta-test's real failure-reporting coverage by choosing an actual supported failure condition and citing that source if changing its corruption/expectation.

`bun run test:mpa-navigation` exited 0: 5 browser tests, all 15 main gates, and the existing negative phases passed. Success root `/tmp/akrogon-1000/copyfile-install-2258dbe2ef28/mpa-navigation-lfHUbq` and failing meta root `/tmp/akrogon-1000/copyfile-install-2258dbe2ef28/mpa-meta-3AtcKS-ug7rro` were independently checked absent after completion. No generated reproduction helper was retained.

### Done-criterion evidence

1. Flagged setup in each configured check; current dependency files have zero hardlinks excluding Bun's own internal exe aliases, as previously recorded. Root bunfig remains without an install backend key.
2. Changed MPA caller runs in a fresh external root on both normal and copied-meta routes. Both success and failure roots are absent after the runs. Unchanged helper/callers retain earlier successful per-fixture proof in implementation/report.md; the full configured selftest reruns helper and csp-spine coverage.
3. Recursive scan of `.claude` found zero node_modules directories; changed run.js contains no existsSync/lstatSync node_modules skip. Fixture git paths stayed clean after each run.
4. Helper/install behavior is unchanged. Existing measured per-fixture timings in implementation/report.md remain applicable (9–760 ms, MPA 138 ms, csp-spine 100 ms against 64–66 ms baseline).

### Handed to A

- M1 remainder: correct the copied MPA meta-test's unsupported composition-map-removal expectation with a cited current real source and retain actual verifier failure coverage. B never corrects an existing test expectation.
- M2: replay the exact rejected merge_checks.verify command and record its complete arguments, rejected base `b98039b3297d32b4b8b9b097b529e8ff11814d9c` / top `07e5d7e812b79927ae6003bac46bc1bfdd1d6f35`, rerun base/head, and terminal result in implementation/report.md. Command is verbatim in the preceding merge-attempt entry. B runs no merge_checks; skill assigns this replay exclusively to A's check.fix after a red merge.

No new reusable Nit or documented behavior change. This pass repairs the script-resolution portion of M1, not the full merge failure.

### Configured checks and cleanup

All five configured checks completed with exit 0. Selftest: 3509 pass, 0 fail, 234 files, 174.15 seconds.

- `parity`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/copyfile-install/implementation/check-parity-1791703723238-2280868.log`.
- `contracts`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/copyfile-install/implementation/check-contracts-1791703723633-2281337.log`.
- `test`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/copyfile-install/implementation/check-test-1791703725024-2281458.log`.
- `test_changed`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/copyfile-install/implementation/check-test_changed-1791703726435-2281991.log`.
- `selftest`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/copyfile-install/implementation/check-selftest-1791703900715-2282613.log`.

Restored only the tracked test-bsf-scripts-batch/SKILL.md removed by the existing selftest, using exact HEAD bytes. Final code status is clean. The standalone MPA meta-test remains red on the unsupported old composition expectation described above. Initial phase attempt rejected the test-created deletion before restoration; requested destination after cleanup: check.fix for M1 remainder and M2.

Actual phase result: `moved check.fix`. Next seat: implement-issue A, check.fix, for the two handoff items above.


## check.review — 2026-10-11 — re-check A's M1/M2 repair

Prior reviewed/repaired head: `0469778e9eceab76219f14593874d58fda32a986`. Reviewed head: `b0b99ff199507d1593392a464307b0a4ec454591`. Leaf base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Scope: one-file repair diff in run-meta.test.mjs plus required replay evidence in implementation/report.md. Starting and final git status clean. No code edited or committed during review.

M1 resolved. The existing meta-test now supplies an invalid custom composition map instead of deleting an unused maps directory. verify-composition-coverage.js:126–140 enforces matching data and valid component IDs for custom map sections; BAD ID! violates that actual contract. This catches a real gate failure without changing the product verifier or dropping either gate assertion. The earlier no-MODULE_NOT_FOUND and real ANALYTICS_ID_CONFIG_NOT_FOUND assertions remain. Its Test-Change trailer is accepted:

```text
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs copyfile-install M1: corruption 1 must violate the verifier's component-ID contract, not remove an unused directory
```

Before evidence is the previous repair's exit-1 missing composition-coverage label. After locked configured setup (exit 0), B reran `node .claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs` on current HEAD: exit 0, `[PASS] run-meta: corrupted run.js reports both gate failures`. No in-tree node_modules. The current successful meta run removed its roots. Historical failed meta scratch source copies predated this pass; removed the known B-created mpa-meta-3AtcKS source copy from the preceding repair. No fixture-install root leaked by the current run.

M2 resolved. implementation/report.md records the rejected command's complete guards/install/framework verification arguments, rejected base/top pair, rerun base/head and terminal result. Verified its referenced `implementation/check-verify-1791704512260-2401325.log`: fast exit_code=0 (183.3s), core exit_code=0 (303.3s), and test:sb-mpa-meta PASS (9.92s). Report's rerun head b0b99ff19 is the current single test-correction commit; the log's schema baseline head_ref is the preceding 0469778e9, whose only subsequent diff is this meta corruption. The full replay runs that corrected meta-test successfully, establishing the changed behavior on the reported tree. These records establish the functional replay; no additional full-check rerun is warranted. B ran no merge_checks.

Earlier criteria and configured check evidence remain valid: only the existing meta corruption changed, fixture installer/product behavior is unchanged, and A's full replay covers the changed meta-test. No planned test was skipped, filtered or disabled. No documented behavior changed. No new blocking finding or reusable Nit.

Verdict: ready. Requested destination: merge.

Actual phase result: `moved merge`. Next: merge-issue copyfile-install slot=B phase=merge.


## Merge attempt 9bb0a82d — 2026-10-11

Attempt: `9bb0a82d-5708-4d59-ba66-212fc874db15`. Tested base: `ee8255d11184f58ff7ba9fcd0214b4103454a0eb`. Tested top: `2ac1af1cbbe31ae7cc348e829365d433e6960182`, matched supplied top and clean HEAD. Holder saved reviewed head: `b0b99ff199507d1593392a464307b0a4ec454591`. No carried members. Worktree: `/home/ivan/.akrogon/worktrees/framework/copyfile-install`. No fetch, rebase or commits performed by B.

All configured leaf checks are named in merge_covers, so only merge_checks.verify runs. AKROGON_BASE explicitly refreshed from config for this invocation. Exact command:

```sh
akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Completion ownership inspected: worktree-isolation has check-scratch still in check.fix, while root-influence and recording-consumers are merged. This holder alone cannot complete that parent issue; completion output from the command remains authoritative for any broadcast.

Terminal result: exit 0. Full log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/worktree-isolation/copyfile-install/implementation/check-verify-1791705362579-2864953.log`.

```text
verify-stage framework:verify:fast wall_time=183.8s exit_code=0
framework:verify:rest-b      | test:sb-mpa-meta                      | [PASS] run-meta: corrupted run.js reports both gate failures
verify-stage framework:verify:core wall_time=281.9s exit_code=0
framework:verify:rest-b      | test:sb-mpa-meta                      | Done in 10.19s
```

Restored only verification-generated context-loading-coverage.md to exact HEAD bytes and removed only the generated backlink-portfolio Python bytecode directory. Temporary seo test directory self-cleaned. Final git status clean; HEAD unchanged at recorded top.

`merged --check --attempt 9bb0a82d-5708-4d59-ba66-212fc874db15` returned `ok`. Final `merged` call exited 0 and printed `moved merged`, with no issue complete or epic complete line. Command-owned fast-forward landing completed at tested top `2ac1af1cbbe31ae7cc348e829365d433e6960182`. No broadcast required because the parent remains open.
