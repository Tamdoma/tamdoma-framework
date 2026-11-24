# Slot B review

2026-11-22 · `check.review` · verdict `fix`

Base `79ddb36cf274e794dc52a7617dc735103143c688`  
Reviewed head `fd67d4912a80d31ec5c83afd7b74c05453db6f7e`

## Fix

**F1. The skill's retry instruction lacks a stop for a route with zero gates.**
`.claude/skills/dev-build-astro/SKILL.md:467` tells the worker to run the
`--handoff` command and “repeat until it reports the complete set.” The
`apply-change` dispatch from #812 reaches this exact instruction. No enabled
blocking gate in the checked-in registry binds `apply-change`. With that
registry and an isolated dispatch, two calls to the documented command each
exited 0 and printed `no gate binds route apply-change for dev-build-astro; nothing verified by this run`.
Following the retry instruction cannot produce a report of recorded gates for
this dispatch. This leaves the caller's retry contract inconsistent with C1's
intentional exit-0 outcome. Make the existing instruction recognize the
no-applicable-gate outcome as terminal. The same instruction appears in six
other skills, so check where those skills can receive a no-gate outcome. The
finding concerns the no-gate case and leaves the failed-gate decision to
`one-gate-path`.

Trace: [review-live-registries log](implementation/check-review-live-registries-1795355381334-2750665.log).
Grounding: `docs/reference-index.md` → `.claude/hooks/AREA.md`,
`.claude/workflow/orchestrator/verification.md`, and the skill's Final
Verification instructions. No `AREA.md` changed.

## Verification

- C1: Read the plan's kept red logs for t10a, t10b and t10c. All three ran
  the old runner and failed on the false success line. The test-only commit
  `429e064b4` has the same tree as `2a7ba24ec` in this review. The
  [implementation t10 run](implementation/check-unbound-route-1795355178529-2487819.log)
  passed all four cases. B ran the exact planned
  [t10a command](implementation/check-unbound-route-1795355318989-2534448.log)
  successfully on the reviewed head. The real-registry probe also confirmed
  the phase line on a `dev-build-emdash` direct handoff with a null phase and
  the no-registry line for `test-verify`, each with exit 0. The test's explicit
  `build` phase differs from the planned `direct-mode` fixture. The probe
  covers the planned direct shape.
- C2: B ran the exact planned
  [t2-runner and t10d command](implementation/check-bound-route-1795355319275-2534449.log)
  successfully on the reviewed head. Fresh gates executed and appeared in the
  success line. Current records kept the success line and skipped execution.
- C3: Read the [full runner suite](implementation/check-suite-1795355186057-2488087.log),
  27 pass and 0 fail on the reviewed head. Read the configured
  [cheap check](implementation/check-cheap-1795355218093-2490827.log), exit 0
  on the reviewed head. The report's broader t10 filter and unfiltered suite
  included both planned focused selections; B's exact commands close the
  focused evidence gap. No test configuration, selection or fixture changed
  after the reported green runs.
- The first B probe refused a dispatch because its scratch record key retained
  the leading slash. Correcting the key to the normalized relative path made
  the probe pass. The isolated workspace was removed on both runs.
  [Initial probe](implementation/check-review-live-registries-1795355353554-2607104.log).
- No live or paid operations. `grants: []`. The kept checks and timing entries
  show local setup, tests and probes.

## Test-Change

`2a7ba24ec` has one trailer. The existing test path matches the rule in
`src/test-files.ts`.

> Test-Change: .claude/hooks/tests/gate-runs-outside-hooks.test.ts t10a an apply-change dispatch on a route-bound registry must print the unbound-route line, t10b an unmatched phase-bound registry the phase line, t10c a registry-less skill the no-registry line, t10d a bound route with current records keeps 'gates recorded'; t2 pins the recorded/executed lines; writeSkill gains a routes map, writeHandoff an extra-field spread

The #812 dispatch and brief C1 support t10a–c. Brief C2 supports the two
existing-output checks. The fixture changes enable the new inputs while the
existing calls keep their defaults. No old assertion or fixture behavior was
removed.

## 2026-11-22 check.repair

Both initial reviews cover `fd67d4912a`. F1 is the only Fix. The saved
`--handoff` probe still establishes the retry conflict on this head.
The worktree is clean at the reviewed head, so the existing criterion evidence
still applies.

### Handed to A

- **F1** — Resolve the no-gate stop in the worker's final-verification instruction. The instruction lives in the worker's `SKILL.md`, so changing it changes model-facing input. The design explicitly says “No model-facing input changes” and limits this leaf to the runner's printed line. This meets the locked-design exception for Slot B. The concrete case is `dev-build-astro` on `apply-change`; preserve its locked message and exit 0.

## 2026-11-22 check.review after check.fix

Verdict `ready`. Reviewed `fd67d4912a80d31ec5c83afd7b74c05453db6f7e`
through `7f7661bfc2d8ddc4ac74510b6ab3e0556361edd8` on base
`79ddb36cf274e794dc52a7617dc735103143c688`. Range-diff confirms one
added commit, `7f7661bfc2`, and no changes to the two original commits.

**F1 resolved.** The `dev-build-astro` instruction now explicitly
ends the retry when the runner reports `nothing verified`, which is
the outcome observed on `apply-change`. All seven copies of the same
instruction now have that stop. Each retains the command and the
gate-recorded completion condition. The repair changes only the
worker instructions and introduces no matching on model output.

I treated the leaf design's statement about model-facing inputs as
a lock at handoff. On re-check, that statement describes the original
proof scope under “How the lines apply here.” The repair corrects
the worker's use of the new result and preserves all of the binding
decisions, including the runner messages, exit status, and gate
bindings. A recorded the scope adjustment in the plan and report. The
verification reads the worker instructions and checks the runner at
the CLI boundary. It does not make a claim about a new worker run.

Read the [runner suite](implementation/check-suite-1795355578169-2997706.log)
on the repaired head, 27 passed and 0 failed, and the
[configured cheap check](implementation/check-cheap-1795355563946-2871474.log),
exit 0 in the check.fix timing record. No grants were used. No test or
`AREA.md` changed in the repair and no new Test-Change trailer is needed.
`git diff --check` passed. No remaining Fix or reusable Nit.

## 2026-11-22 check.repair after merge red

Merge run `869c7863-75c3-4f5b-aad7-6ecf9ab9720a`, attempt
`bf9588c1-f2f2-43d1-bf7f-34b6a0aa4bd8`. Rejected top and current head
`7f7661bfc2d8ddc4ac74510b6ab3e0556361edd8`. The merge receipt records base
`79ddb36cf274e794dc52a7617dc735103143c688`. The exit supplies no separate
refusal or base verdict. The recorded command `bun run framework:verify`
exited 1 after completing. All five runner criterion tests passed within it.
[Merge output](implementation/check-verify-1795356425885-3195259.log).

The earlier completed merge-scope run
`1f854bee-85ac-4aee-a087-0ab305a73de3` was fully green on that exact base.
Its kept output shows the factory fixture and history-free case passed,
and the hook, render, and both EmDash suites reported zero failures.
Read the archived output with `akrogon log` using the receipt's recorded path
`/home/ivan/Work/infra/tamdoma/framework/issues/open/template-files-are-stems/template-files-are-stems/implementation/check-verify-1795352108564-1518593.log`.

Narrow retries through `akrogon run-check` on the rejected head:

- Factory update's `wrangler-removed.fixtures.ts` reported a missing
  `removed=dep.wrangler` line during merge. Running the fixture by itself
  exited 0 and printed `wrangler-removed-ok`.
  [Factory log](implementation/check-merge-factory-1795356544357-45514.log).
- The unnamed hook timeouts in `ia-spine.test.ts` and the
  `pretool-skill-write-destination` and `scan-kind-warning` groups of
  `pretool-skill.test.ts` cleared. Both files passed, 230 tests total.
  [Hook log](implementation/check-merge-hooks-timeouts-1795356580561-50329.log).
- The unnamed render and EmDash cache hook timeouts cleared.
  `favicon-e2e.test.ts` and `run-render-sites.test.ts` passed 36 tests,
  and `cache-response.test.ts` passed 3.
  [Render log](implementation/check-merge-render-timeouts-1795356646067-70354.log)
  [Cache log](implementation/check-merge-emdash-kit-1795356648908-102898.log).
- The named history-free `test:satellite-content exits 0` case took
  302 seconds in land and passed in 60 seconds by itself.
  [History-free log](implementation/check-merge-history-free-1795356780146-311291.log).
- `served-rest-routes.test.ts` passed all nine assertions and repeated an
  unnamed five-second hook timeout afterward. Its `afterAll` calls
  `server.stop()`, which runs Astro's stop command synchronously. The
  installed Astro CLI can spend five seconds waiting for server shutdown
  before its forced stop, the entire Bun hook budget before command startup
  and scratch removal. This teardown path, its test, and its dependencies
  are outside the leaf diff. The same test then passed nine with no hook
  failure on the exact base in a detached checkout, and passed nine again
  on the rejected head. Both comparison runs used
  `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts`
  with fresh scratch directories and the original timeout.
  [First head retry](implementation/check-merge-emdash-routes-1795356719834-103570.log)
  [Base retry](implementation/check-merge-base-emdash-routes-1795356819818-485162.log)
  [Second head retry](implementation/check-merge-head-emdash-routes-1795356876817-502382.log).

The observed failures were inconsistent and all cleared in narrow retries.
The leaf diff has no change to the failing test files, runtime teardown, factory
updater, or the package manifest and lockfile. The exact-base evidence and
the same-head retries clear the leaf on this first merge exit, with no
uncovered main red observed. No code was edited and the worktree is clean.
Return the rejected top unchanged to merge for the full check. No grants
used.

## 2026-11-22 check.repair after second merge red

Merge run `d560c60d-d838-4afd-b70c-4f879207f0a2`, attempt
`3d9075a8-1a72-4c4e-afb0-0f7fedda69e7`, base
`79ddb36cf274e794dc52a7617dc735103143c688`, rejected top and current
head `7f7661bfc2d8ddc4ac74510b6ab3e0556361edd8`. The exit state holds
no refusal or base verdict. Recorded command `bun run framework:verify`
completed with exit 1. All five runner criterion tests passed.
[Second merge log](implementation/check-verify-1795357799672-523787.log).

The prior merge run `869c7863-75c3-4f5b-aad7-6ecf9ab9720a` and this run
failed in the same two EmDash files after their assertions passed. The
completed green merge receipt `1f854bee-85ac-4aee-a087-0ab305a73de3`
covers the exact base. Its archived log, cited in the preceding entry,
shows both EmDash suites ending with zero failures and includes the
specific cases. This is the first and second red at the same leaf head.
The diff leaves the failing fixtures, runtime helpers, package manifest
and lockfile untouched. The repeated-red rule sends the two units to
Slot A even though the first pass's isolated retries passed.

- Cache teardown repeated at 70.8 and 65.3 seconds. The
  `cache-response.test.ts` hook is a synchronous fixture dispose with a
  60-second limit. All three tests preceding it passed. The first
  [isolated retry](implementation/check-merge-emdash-kit-1795356648908-102898.log)
  exited 0.
- Served-route teardown repeated at 5.0 seconds. All nine tests in
  `served-rest-routes.test.ts` passed. The cleanup path after the tests
  calls Astro's stop command and then deletes the scratch tree. Astro
  can use the full five-second Bun hook budget for graceful shutdown.
  The first head retry also caught the timeout, then the exact base
  and the head passed with the same command.
  [Red head](implementation/check-merge-emdash-routes-1795356719834-103570.log)
  [Green base](implementation/check-merge-base-emdash-routes-1795356819818-485162.log)
  [Green head](implementation/check-merge-head-emdash-routes-1795356876817-502382.log).

The additional named failure in `add-offer-sitemap.test.ts` was new to this
leaf's merge run. The local hub did not answer after restart. The case
passed in the first merge run and on the exact base, and the narrow retry
`bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts`
exited 0 on the rejected head in 103 seconds. It did not reproduce.
[Offer retry](implementation/check-merge2-later-offer-1795357952251-1313398.log).

### Handed to A

- **F2** — Second merge red in the EmDash cache teardown on the same head. Diagnose and address the fixture-disposal timeout at the real test boundary. Narrow command: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts`.
- **F3** — Second merge red in the EmDash served-route teardown on the same head. Diagnose and address the five-second timeout in server shutdown and scratch cleanup. Narrow command: `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts`.

F1 stays resolved. No new code or commits in Slot B's pass, no grants
used, and no full verify run. The offer restart failure is recorded as
intermittent. F2 and F3 go to `check.fix` under the repeated-red rule.

## 2026-11-22 check.review after second check.fix

Verdict `ready`. Rejected and previously reviewed head
`7f7661bfc2d8ddc4ac74510b6ab3e0556361edd8`, repaired head
`95cfceb3cd0a6b6128af77ccce7a1e50cf56a866`, base for both
`79ddb36cf274e794dc52a7617dc735103143c688`. The
[range-diff](implementation/check-review-emdash-range-1795358375704-1725928.log)
shows just the two timeout commits. F1 remains resolved.

The rejected `bun run framework:verify` completed with exit 1. The kept
log prints “a beforeEach/afterEach hook timed out for this test” for both
EmDash files, at 65.3 s and 5.0 s respectively, after their assertions
passed. The earlier merge log shows the same hooks and a 70.8 s cache
timeout. [Rejected merge log](implementation/check-verify-1795357799672-523787.log).

- **F2 resolved for review.** `95cfceb3cd` raises the cache file's
  synchronous fixture-dispose hook budget from 60 to 180 seconds.
  The removal still runs and the budget covers both observed merge
  failures with margin. The
  [isolated run at the rejected head](implementation/check-emdash-cache-1795358096667-1528663.log)
  was green, so the red evidence is the two actual merge runs. The same
  `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts`
  on the repaired head passed all three in the
  [current log](implementation/check-emdash-cache-1795358192983-1615948.log).
- **F3 resolved for review.** `c834d36321` gives the served-route
  `afterAll` 480 seconds, matching the fixture's setup deadline. The
  previous five-second default could be spent by Astro's graceful stop
  before scratch removal. Both cleanup calls still run.
  `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts`
  failed after all nine assertions in the earlier
  [rejected-head retry](implementation/check-merge-emdash-routes-1795356719834-103570.log)
  and passed all nine in the
  [repaired-head run](implementation/check-emdash-routes-1795358242294-1617764.log).

The two commits each carry a `Test-Change:` trailer naming the exact
existing test file and both observed merge failures. Each path matches
`src/test-files.ts`. The trailers support the changed teardown budgets.
No test assertion, cleanup operation, product path, or proof command
changed. These are test-hook budget repairs. A full parallel merge run
will test the repaired hooks in the conditions where they failed.

The configured [cheap check](implementation/check-cheap-1795358288408-1650804.log)
completed green on the repaired head, receipt
`668b84e7-c7b4-4b90-894c-c71d45edb3ca`. The
[runner suite](implementation/check-suite-1795358250944-1645938.log)
passed 27 tests. The implementation report's shorthand incorrectly
lists the EmDash suites under `cheap` and repeats the older initial
review head in its last line. The focused logs provide EmDash coverage,
and the range-diff and rejected receipt establish the correct prior head.
No documented behavior changed, no grants were used, and no blocking
finding or reusable Nit remains.

## 2026-11-22 check.repair after third merge red

Merge run `8efa5051-461d-4f44-b3d1-f8e1c0d2efa7`, attempt
`dc738e78-6314-4471-bb99-a6e363e25134`. Rejected top and current head
`95cfceb3cd0a6b6128af77ccce7a1e50cf56a866`. Exact base
`79ddb36cf274e794dc52a7617dc735103143c688` comes from the run receipt.
The exit state supplies the run and top only. The recorded
`bun run framework:verify` completed with exit 1.
[Merge output](implementation/check-verify-1795360978666-4115195.log).

F2 and F3 passed under full load. `test:emdash-kit` passed 145 tests
and `test:emdash-routes` passed 15, including the later-offer case.
All five gate-runner criterion tests also passed.

**F4 — Uncovered main test race.** The only failure is the
`hooks:selftest` setup in `.claude/hooks/tests/failure-path-close.test.ts:93`.
Its recursive copy attempted to stat
`.claude/skills/dev-render-satellite/renderers/1.99.9` and got `ENOENT`.
The full verify's parallel stage runs `test:homepage-design` alongside
`hooks:selftest`. On that same checkout
`.claude/skills/_shared/scripts/check-site-design.test.ts:960` creates
the exact untracked renderer directory at line 964 and removes it in
`finally` at line 976. The land log reports that scenario passing just
before the copy throws on the missing directory. The audit of the
base-to-head diff confirms both test files, the renderers tree and
`package.json` are identical on the leaf and main. The earlier green
receipt `1f854bee-85ac-4aee-a087-0ab305a73de3` is compatible with this
timing-dependent race. Land has no matching main-red cover for the
unnamed setup failure.

Stop on the main failure. Main needs to isolate the pinned-renderer
test's stub from the checked-out skills tree before this leaf retries.
Running the failing file alone would omit the concurrent writer, so
the land log and exact-path trace establish the cause. The leaf head
and worktree are unchanged.

## 2026-11-22 check.review after main-race recovery

Verdict `ready`. Compared the previously approved head
`95cfceb3cd0a6b6128af77ccce7a1e50cf56a866` on base
`79ddb36cf274e794dc52a7617dc735103143c688` with the recovered head
`0571a3f7f1b5ba800a24fd4b2af1b31e142ece98` on base
`01569d27e7c221be005f4dea80df7bfb3678646c`. The
[range-diff](implementation/check-review-recovery-range-1795364145874-3884439.log)
matches all five leaf patches, including the `Test-Change` commits. The
implementation report mentions the initial review head in its refresh
summary. The last approved and merge-rejected head above is the comparison
point. F1–F3 remain resolved.

**F4 resolved on main.** Rejected merge run `8efa5051-461d-4f44-b3d1-f8e1c0d2efa7`
ran `bun run framework:verify` and exited 1 after `failure-path-close.test.ts`
hit `ENOENT` copying the temporary `renderers/1.99.9` directory.
[Rejected output](implementation/check-verify-1795360978666-4115195.log).
Main commit `2b53b7fb3c` constructs the stub in a private temporary
skill directory and passes that directory into the renderer check.
This removes the create/delete operation from the checkout that the
other test copies. The recovered head contains this commit and main's
verify parallelism reduction. The full-verify receipt
`e3149d41-fc63-4601-ad0a-55dad25aeb80` is green on the new base. The
receipt's consult log path is unavailable, so this review uses the receipt
for the base and the preserved leaf logs for test-level results.

`bun run hooks:selftest` on `0571a3f7f1` passed all 31
`failure-path-close.test.ts` tests on both runs. The first run had
15 timeouts elsewhere, and the same command and scope passed on retry
with 5,608 pass, 8 skip, and 0 fail. The matching command headers, the
timeout diagnostics, and the unchanged leaf patches support the
inconsistent-run classification.
[First run](implementation/check-hooks-selftest-1795363762831-2212766.log)
[Retry](implementation/check-hooks-selftest-retry-1795364026169-3295657.log).

The [runner suite](implementation/check-suite-1795364091611-3709384.log)
passed 27 tests. The configured
[cheap check](implementation/check-cheap-1795364076486-3534688.log)
is green on the recovered head, receipt
`0c6550aa-1fc9-4190-88c3-0c1a73133e80`.
The worktree is clean and there are no additional leaf changes or
remaining findings. Land owns the full merge verification.

## 2026-11-22 check.repair after merge conflict

Merge exit `conflict`, requested base `b9c7bef498deb85a31b466c386bd13a986a584ae`.
The exit record specifies only the base. Fetched `origin` and rebased from
`01569d27e7c221be005f4dea80df7bfb3678646c`. Prior head
`0571a3f7f1b5ba800a24fd4b2af1b31e142ece98`, resolved head
`553711325490b60100065ec6c9608772e5bdcab5`.

Both conflicts were in teardown hook budgets. Main commit `3082fabc72`
sets both budgets to 300 seconds and records a 163-second cache disposal
in land. Main commit `293206dd0e` also makes served-route scratch removal
run in `finally`, including when server stop fails. I retained those
versions and skipped the two superseded one-line timeout commits
`9b561c7a12` and `0571a3f7f1`. The new 300-second served-route budget
still addresses the former five-second default and retains main's cleanup
guarantee. Both test files match the requested base byte for byte.
There was no test assertion or fixture expectation to change.

The gate-runner test, implementation, and skill-instruction patches
replayed unchanged. The surviving `Test-Change` trailer remains on the
runner test commit `5787e4aa06`. The retired-lesson re-removal helper
returned `none`. Worktree clean and `git diff --check` passed.
The [range-diff](implementation/check-conflict-range-1795376259732-4092140.log)
confirms the three unchanged patches and the two superseded commits.
The planned CLI proofs passed on `5537113254`.
[Unbound route](implementation/check-conflict-unbound-route-1795376260448-4116679.log)
passed one case, [bound route](implementation/check-conflict-bound-route-1795376261319-812233.log)
passed two, and the [full runner suite](implementation/check-conflict-runner-suite-1795376273347-813350.log)
passed 27.

The rebased [EmDash cache](implementation/check-conflict-emdash-cache-1795376889315-831486.log)
and [served-route](implementation/check-conflict-emdash-routes-1795377716700-1901830.log)
files passed three and nine tests, respectively. The first configured
[cheap run](implementation/check-cheap-1795377704893-1902198.log) exited
137 after a backlink test timed out and the satellite fixture job received
SIGKILL. Both failing suites match the requested base. The
[same-command retry](implementation/check-conflict-cheap-retry-1795378364134-4022270.log)
also exited 137 with the satellite fixture job receiving SIGKILL. Its
package script runs the fixture with a hard 75-second timeout that sends
SIGKILL. The retry cleared the backlink failure. Akrogon's
`verify --known-red` returned fail for the leaf. Its
[exact-base comparison](implementation/check-cheap-1795379107639-957951.log)
passed on `b9c7bef498`, receipt `9b887a23-dc2a-4d8c-a187-2544e9437b0c`.
The satellite fixture completed in 38.85 seconds in that run. Both
earlier red checks overlapped a full merge run. After the queue cleared,
a fresh [configured cheap check](implementation/check-cheap-1795379835967-2105689.log)
passed on `5537113254`, receipt `3e7a9e52-0c7f-43de-ab49-d0572c29d913`.
The satellite fixture completed in 42.18 seconds. The head's green
receipt supports the merge move. Newer main commits touch files
outside the leaf patch. No further fix or operator action is open.

## 2026-11-22 check.repair after merge red on the rebased runner

Merge run `7e776788-b302-452b-9656-b14d9d07744a`, attempt
`0acd5e8a-2755-43fe-939d-cd4d2874d873`, test base
`bbc90fb60ac1fb422974f52a3daa6c6c33ea3875`, rejected and current head
`4a20ccbbed23b5e91269f4c1e602f3edb335f93c`. The exit state gives run
and top only. `bun run framework:verify` completed with exit 1.
All five gate-runner criterion cases and both EmDash suites passed.
The range-diff matches all three previously reviewed leaf patches.
[Rejected merge output](implementation/check-verify-1795384179468-1393865.log).

The recorded-pass deadline failure came from the exact old base.
Main commit `793f363567` had raised the replay limit to 34 seconds
while the probe still used a 15-second limit and stalled the replay
for 17 seconds. The nested replay finished successfully, leaving the
probe's nonzero-exit assertion red. Main commit `f0c8cf52de` puts the
limit in one shared constant. Subsequent merge run
`543d4c83-9386-4997-89f9-f84adf4dac59` on `a24e9774ef`, based on
`f0c8cf52de` and identical to it for the relevant test files, passed
the exact recorded-pass deadline case under full parallel verification
in 36.5 seconds. Its unrelated failures are outside this judgment.
Read the evidence with `akrogon log` at the recorded path
`/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-finds-fonts-and-outputs/csp-finds-fonts-and-outputs/implementation/check-verify-1795384822009-3029059.log`.
This completed evidence superseded the separate main probe, which
was still queued and had not started. Its scratch worktree was removed.

Both failed cases in `chain-evidence.test.ts` and the history-free
consumer case passed on the unchanged rejected head with their
original test deadlines. The focused capture cases took 39 ms and
5.9 s. The nested consumer suite completed in 67.1 s.
[Focused retry](implementation/check-merge4-leaf-timeouts-1795384904916-3134969.log).
The capture timeouts were inconsistent. Current main also includes
`b6c3d733e1`, which raised the consumer test's outer and nested
deadlines to 831 seconds using measured land durations.

The main deadline-probe defect is already repaired, the other failures
cleared in focused runs, and no uncovered main red remains for this
leaf. Return `4a20ccbbed` unchanged to merge. Land will rebase it onto
the newer main for full verification. The worktree is clean.
