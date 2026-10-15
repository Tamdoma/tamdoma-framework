# Seat B review: recording-on-assert

Date: 2026-10-14. Phase: check.review. Verdict: **fix**.

Base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`.
Reviewed head: `fff3c81ca1bb1e0ec69f66f8545aae559927dc7b`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/recording-on-assert`.
Records: `/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/recording-on-assert`.

Read the requested check-issue skill and ponytail reference, effective akrogon config, brief, design, plan, implementation report, reference index, skills area and testing guide before reviewing the full diff. Debate is disabled, so no B debate artifacts exist. No peer review was read. No code or commits changed during review.

## Fixes

### F1: Diagnostic traces are deleted when the hero/action runner exits

Source: the prescribed diagnostic package commands, `TAMDOMA_DIAGNOSTIC_RERUN=1 bun run test:e2e:action-activation` and `TAMDOMA_DIAGNOSTIC_RERUN=1 bun run test:e2e:hero-small-h1`. Both write Playwright output inside `fx.fixtureDir`. Both dispose that fixture on process exit, and `fixture-install/index.mjs:58-66` recursively removes its root on every exit. The new diagnostic assertions check traces before this cleanup, so they cannot establish retention.

Consequence today: the operator receives trace paths that no longer exist and cannot inspect the diagnostic recording. Action's JSON report is removed with them. The same cleanup runs after the changed nonzero-exit branches, so a failing diagnostic case also loses its recordings. This violates brief criterion 2 (records **and retains**) and plan D1's independent diagnostic output contract. Although fixture cleanup predates the diff, the leaf explicitly owns this outcome, so it cannot be classified as unrelated known-red.

Live evidence: `implementation/check-review-B-diagnostic-retention-1791971114368-841463.log`. Run `c0541b04-22a1-4822-8ef2-a9cfe97c25f3` executed the real action-activation package script with the switch through `akrogon run-check`, after the configured locked setup and module guard. All six specs passed, the lane exited 0 and listed six trace.zip paths. A parent process checked each path immediately after runner exit. All six returned `exists: False`, and the retention proof exited 1. This proves the actual lane's unconditional cleanup, without modifying a fixture or the reviewed head.

Locations: action runner lines 10-12, 100-114 and 127-131; hero runner lines 14-17, 105-121; fixture installer lines 58-66.

Required outcome: keep diagnostic evidence outside the disposable fixture and outside run-check's disposable run root, with distinct output and results for the original failure and its diagnostic rerun. Verify artifact readability after the command exits, including a deliberately failing diagnostic case. Coordinate the existing flaky-test-fixes output ownership boundary rather than retaining the entire installed fixture.

## Verification

- The default trace switches, screenshot removals, package flags and site-nav start/stop gates match D1-D7. The two satellite replay scripts retain their asserted traces. Screenshot paths consumed by page-measure assertions and satellite capture contracts remain.
- Saved `test_changed`, `cheap` and `selftest` logs were inspected. They report successful default runs, including hero/action without traces, site-nav and 3754 passing hook tests. These ran at product commit `116b2563e`; the only later commit is empty and adds citations, so the code/test evidence is current. No planned tests or runner configuration were skipped or disabled by the diff.
- The saved test_changed log contains no direct page-measure test run. B supplied that missing evidence through `akrogon run-check --name review-B-page-measure -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && bun test ./.claude/skills/_shared/libraries/page-measure.test.ts'`. Run `99b660ca-b516-45bc-ba5b-f50564cd1269`, log `implementation/check-review-B-page-measure-1791971172187-900982.log`: exit 0, 5 pass, 0 fail, including both real-browser cases.
- The implementation report's deliberate failure narrative shows trace creation but supplies no post-exit retention check. F1's live proof contradicts the claim that criterion 2 is met.
- The affected unchanged testing guide and updated emdash-runtime-guide were reviewed. The latter correctly describes the switch for the emdash package lane. No AREA.md changed, so no changed-area path listing is required. No additional documented behavior defect was found.
- No merge_checks ran. No API grants, operator actions, reusable Nits or comparison records were needed. All new checks ran through akrogon run-check. The criterion-2 failure has a traced cause and does not qualify for an unrelated-red retry/base comparison.

## Test-Change trailers

The installed akrogon `src/test-files.ts` path rule matches 14 changed files. All 14 have trailers in `38ef05f8d..fff3c81ca`, listed below. Each cites the leaf's actual criteria. The PNG changes remove unasserted outputs, while the existing menu/scrolled/anchor screenshot assertions remain. Moving the hero/action success trace assertions is explicitly required by criterion 3. The citations are justified, but they do not remedy F1's missing retention proof.

From `a29fd18db`:

```text
Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/run.js recording-on-assert criterion 3: trace.zip assertion moves to the diagnostic rerun
Test-Change: .claude/skills/dev-build-astro/test/action-activation/run.js recording-on-assert criterion 3: trace.zip assertion moves to the diagnostic rerun
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts recording-on-assert criterion 1: default run starts no interaction tracing
```

From `116b2563e`:

```text
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts recording-on-assert criterion 1: five unasserted PNG captures become null; the menu/scrolled/anchor PNG asserts keep the screenshot path covered
```

From `fff3c81ca`:

```text
Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1; unread failure screenshot dropped
Test-Change: .claude/skills/dev-build-astro/test/action-activation/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-build-emdash/test/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1; interaction tracing only under the switch
Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts recording-on-assert criteria 1-2: trace off by default, on under TAMDOMA_DIAGNOSTIC_RERUN=1; unread failure screenshot dropped
```

## Phase result

`akrogon phase recording-on-assert check.repair --slot B --verdict fix` returned `recorded` (exit 0). B's verdict is recorded; this is not a move into check.repair. Per the skill, B stops this initial blind review and waits for the other initial verdict. No repair or merge has occurred.

## 2026-10-14 check.repair

Operator resumed B in check.repair and explicitly assigned F1 to B. Read both current reviews; A agrees with F1. No other Fix or operator action exists.

### F1 repair

Reproduction commit: `cae28c80bcc306be2acf2c98de3a4a9e8d5eaf39`.
Product commit: `79bd00cbe5be13101ed6003c585c15971468b158`.

The reproduction is the only new repair test. It runs both real diagnostic package commands and reads the trace ZIP headers and action JSON report after runner exit, requires trace paths outside the private TMPDIR, and cleans up only the evidence holders created by that test. It is reached by the existing `test:sb-runner-reporting` command, with no new suite or runner machinery.

Before: the current reproduction on product head `fff3c81ca` failed with ENOENT opening the hero trace after exit (0 pass, 1 fail). Log `implementation/check-repair-B-F1-red-current-1791971881806-1743837.log`, run `dda516a4-33d3-4ef7-9498-052364992fd3`. The earlier `check-repair-B-F1-red-1791971835240-1675083.log` was superseded by this current run after adding the outside-run-root assertion.

After: both runners allocate a distinct output holder under `~/.local/state/tamdoma/test-evidence/{hero,action}-e2e-*`, send Playwright output there, and inspect that holder for traces. Action writes its existing report there. Fixture installation and cleanup remain intact. The regression passed (1 pass, 0 fail, 24 assertions). Log `implementation/check-repair-B-F1-green-1791971920261-1814004.log`, run `6db8b99a-7058-4bf7-a1fb-b63f68aef2df`.

### Output ownership boundary

Read flaky-test-fixes' plan D4, implementation report and the live hero/action runners at its head `165f80f921ab542064349873e83b10a5adb3b7a0`. That branch allocates the same `outputDir` outside the fixture with `hero-e2e-`/`action-e2e-` prefixes and points `findTraces`/the report at it, but anchors it under `os.tmpdir()`. Akrogon replaces TMPDIR with a disposable run root, so that anchor cannot satisfy this leaf's retention outcome. This repair preserves the same allocation and consumer shape while anchoring evidence in user state. Whichever branch lands second must retain the state anchor and the diagnostic switches when reconciling these runner hunks, then rerun the hero/action proofs. No files in the other worktree were changed.

### Criteria 1, 2 and 3

Log `implementation/check-repair-B-criteria-1-2-3-1791972015194-1902038.log`, run `dbaba3be-c655-466d-8ed6-75bc1b24c34c`, exit 0. Executed through `akrogon run-check` with configured locked setup and module guard:

- `bun run test:e2e:hero-small-h1` and `bun run test:e2e:action-activation`: exit 0, no default traces. Action's successful default report remains readable.
- `TAMDOMA_DIAGNOSTIC_RERUN=1 bun run test:e2e:action-activation`: exit 0, six readable trace archives and a readable pass report.
- Deliberate hero defect: changed `hero.spec.ts:34` from H1 count 1 to 2. Default command exited 1 without tracing; diagnostic command separately exited 1, with three readable trace archives including the failing case. The original bytes were restored in finally and checked after restoration.
- Deliberate action defect: changed `actions.spec.ts:40` from expected title `Contact` to `Deliberate failure`. Default command exited 1 without tracing; diagnostic command separately exited 1, with six readable trace archives and a fail report. The original failure report remained readable with status fail at a different path. The original spec bytes were restored in finally and checked after restoration.

Each trace archive passed ZIP integrity validation and contained `test.trace`. The real default and diagnostic failures remained separately reported and nonzero.

After the outer run-check exited and its `/var/tmp/akr-1000/6855/88ee2d27/run-IDxWWT` root was removed, another admitted read-back verified all 19 retained ZIP/JSON files. Log `implementation/check-repair-B-after-run-root-exit-current-1791972078396-2032694.log`, run `2c0647f0-4987-40a5-838d-1ecac1636ecc`, exit 0. The prior empty-stdin attempt `check-repair-B-after-run-root-exit-1791972062702-1998528.log` is not proof and was superseded by this executed read-back.

Retained evidence includes the failing hero holder `~/.local/state/tamdoma/test-evidence/hero-e2e-iLlKqF`, failing action diagnostic holder `action-e2e-Hud0wQ`, original action failure holder `action-e2e-hP23qv`, successful action diagnostic holder `action-e2e-iqBjAn`, and successful default action report holder `action-e2e-XsnVvB`. These are intentionally retained proof artifacts. The regression test's own successful holders were removed by its finally block. No temporary script or planted defect remains.

### Current checks

All remaining criterion proofs passed on product head `79bd00cbe`. Run `dce51b85-01ae-467e-9b81-284d0edf020b`, log `implementation/check-repair-B-remaining-criteria-1791972440295-1956762.log`, exit 0. Commands, after configured locked setup and module guard: `bun test --timeout=800000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` (1 pass, 154 assertions), `bun run test:e2e:emdash-kit` (15 pass), `test -z "$(find .claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence -name trace.zip -print)"` (success, no traces), and `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` (5 pass, including both real-browser cases).

Configured `cheap` passed, run `fa870732-aaf7-43ba-b8ba-d5b5fd670426`, log `implementation/check-cheap-1791972103065-1956764.log`, exit 0. It ran the exact configured locked setup, module guard and `bun run framework:verify:cheap` command.

Configured `selftest` first run `2397367d-5538-4786-9609-d2c594e67a03` exited 1 after completing all 3754 tests (3751 pass, 3 fail). Log `implementation/check-selftest-1791972462365-1956763.log`. Failing units: git-ops `gitCommitOnly: commits only the listed files, returns sha` (stale index.lock after the existing killer test), batch-size-fit `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` (git init exceeded the unchanged 30s floor), and capture-failure-mode `capture-review.ts --case record keeps named failure evidence at the caller holder` (the concurrent existing emdash-kit output writer appeared in ignored checkout status). The full base..HEAD diff does not touch their machinery, and removing the emdash trace flag does not change its output root or explain these failures.

Before retry, saved `comparison-B-selftest.json` with the first result, complete failing-unit identities, command, scope and material conditions. The single allowed retry ran the identical configured command, arguments, cwd and entire hook folder, run `d0917c45-d4d3-43f6-9a44-500982e9ae1a`. It passed: exit 0, 3754 pass, 0 fail, 24377 assertions. Log `implementation/check-selftest-1791972800471-3014195.log`. Marked the check inconsistent in the comparison record, retaining per-unit first/retry outcomes and log references in its material field. No unit remains red, and none is classified known-red. No base run occurred, as required after a green retry.

Configured `test_changed` passed all 114 selected lanes. Run `61682ff4-75ef-43a1-802e-42e78276a962`, log `implementation/check-test_changed-1791973408034-1956765.log`, exit 0. It ran the exact configured locked setup, module guard and `bun run test:changed` command. The new retention regression also passed in its owning `test:sb-runner-reporting` suite (7347 ms), and default hero/action emitted no traces. No tests or runner configuration were skipped, filtered or disabled.

### Final repair disposition

F1 is repaired and every planned criterion proof and configured check has passed on `79bd00cbe5be13101ed6003c585c15971468b158`. Worktree clean. No merge_checks ran. No operator action, Handed to A item or reusable Nit remains. No push occurred and neither commit has a co-author trailer. The only repair commits are the reproduction and F1 fix listed above. Requesting merge as slot B with `comparison-B-selftest.json` attached for the inconsistent first selftest result.

`akrogon phase recording-on-assert merge --slot B --compare /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/recording-on-assert/comparison-B-selftest.json` returned `moved merge`, exit 0. Chart A starts the stopped leaf so akrogon runs merge.

## 2026-10-14 merge

Attempt: `781b4d9c-b5a5-4a22-afd8-6ad91218aeb5`. Applied holder-only stack. Tested HEAD: `79bd00cbe5be13101ed6003c585c15971468b158`. Refreshed AKROGON_BASE from config: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`. No fetch, rebase, code changes or commits performed.

Configured merge command:

```sh
AKROGON_BASE=38ef05f8d24f2aca0efaa7661d8ab31e266b1cba akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Passed, exit 0, run `a68c1e8f-0a35-4d02-86b5-1a32df253db0`, duration 467657 ms. Complete log: `implementation/check-verify-1791973965999-504451.log`. Configured merge_covers excludes separate test_changed, selftest and cheap runs. The full verification executed cheap, hook selftests and the core suites, including the diagnostic retention regression and default hero/action browser lanes. Worktree clean after completion. No advisory check configured. No red retry or base comparison required.

Nit: existing lint output reports 2012 warnings and 13611 infos, with exit 0. No lint repair belongs to this merge pass.

`akrogon phase recording-on-assert merged --slot B --check --attempt 781b4d9c-b5a5-4a22-afd8-6ad91218aeb5` returned `ok`, exit 0. The tested top and Test-Change trailers were accepted. The enclosing browser-cost issue and test-cost epic still have other open leaves, so this holder-only batch cannot complete either owner.
