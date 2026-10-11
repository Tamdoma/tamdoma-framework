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
