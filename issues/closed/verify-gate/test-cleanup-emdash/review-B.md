# Slot B review: test-cleanup-emdash

Date: 2026-10-03
Phase: check.review (initial, blind)
Base: 23fe386316be7f45e4d79e3eb171c936653a109c
Reviewed head: 06865b93dd7ffefca685826cffc05f4177af497c
Verdict: fix

## Review scope

Read brief, locked design, plan including implementation notes, implementation/report.md, ponytail guidance, the complete 24-file diff, and the available conversion-b and launch-a verdict/mapping reports. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No source changes or commits were made.

The changed production behavior is described by dev-build-emdash/SKILL.md and subroutines/launch/{first-boot,acceptance}.md: errors must never print tokens. The registerSecret and acceptance redaction changes align with that contract for the exercised cases. Spine preserves its documented stage dependency. No AREA.md is changed. No documented behavior changed.

## Fixes

### F1. Missing outcome inventory and seeded-break evidence prevents verification of the migration

Source: this leaf's real test migration, including health-checks.test.ts, register.test.ts, schedule-install.test.ts, content-update.test.ts and upgrade.test.ts. The brief requires an assertion/scenario verdict inventory and old-to-new proof mapping, and done-criterion 2 requires a failing-then-passing seeded behavior proof for each removed/replaced/advisory check. Plan D9-D10 place that evidence in the implementation report.

Trace: `rg --files <leaf>/implementation/evidence` shows verdict/mapping reports only for conversion-b (u5-temp) and launch-a (u6-temp). u4-temp has logs but no verdict/mapping report. `ls -d <leaf>/implementation/evidence/u{1,2,3,4,7,8,9}-temp` confirms u1, u2, u3, u7, u8 and u9 directories do not exist. There are no other unit verdict reports under implementation/. The report's own pointers to u7-seeded-breaks.md, u8/run-gates-test.log and u9 logs are dead. Its unit totals and selected examples do not establish verdicts or seeded proofs for these units.

Consequence today: reviewers cannot establish that every assertion/scenario was judged or that the removed/replaced checks in seven units retain proven coverage. For example, the six health-checks replacements and register/schedule-install removals have no recoverable per-outcome seeded red/green evidence. Green suite runs establish current behavior, not whether surviving tests catch the removed checks' failure modes. This is a material verification gap, not a requested formatting preference.

Required repair: recover or complete the missing inventory and mappings for fleet-core, fleet-ops, fleet-install, conversion-a, routes-content, gates-spine and upgrade-misc, and record the actual seeded break, failing result and passing result for their migrations. Cite the retained proof for each removed check. Correct the evidence pointers. If the evidence was never captured, run the missing proof. No test should be invented for a nonexistent guarantee merely to fill a table.

### F2. route-fidelity now shares mutable browser runtime state across parallel worktrees

Location: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts:96.

Realistic source: two ordinary `bun run test:emdash-conversion` runs in separate leaf worktrees on this machine. The prior browserEnv(scratchRoot) gave each run a runtime under its unique scratch root. The changed function always sends BROWSER_CORE_RUNTIME_DIR=/tmp/bc-rf while retaining a different CDP_PROFILE_DIR for each run.

Trace: browserEnv is passed into the real documented conversion run-gates command at lines 219-221 and the script-execution proof at line 241. .claude/browser-core/scripts/cdp-core.mjs:67-74 resolves the shared runtime and pages cache; getWsUrl at lines 330-364 reads its browser-pin.json and checks that the profile and adapter match the caller. pinBrowserPort at lines 453-462 writes the same DevToolsActivePort and browser-pin.json. Two worktrees therefore write different browser/profile identities into the same files during their real browser gates. This is a traced integration source, not a handcrafted race fixture. The existing caller comment at lines 218-219 identifies concurrent repinning as a launch failure source.

Consequence today: concurrent gates overwrite each other's browser discovery state and can fail or attach through the other run's runtime. The diff removes the isolation intended to prevent this failure, and the retries do not restore it. It also puts fixture state outside leaf TMPDIR and leaves a fixed shared directory behind. This violates the retained suite's isolation contract and the skill's temporary-file rule. The report acknowledges collisions but incorrectly describes this path as under TMPDIR and as an existing constraint.

Required repair: allocate a short, unique runtime for each route-fidelity execution and clean it up. Keep runtime and profile ownership consistent. Preserve the socket-length constraint without a fixed global runtime. Prove distinct concurrent executions use distinct state paths and that the route-fidelity scenario passes.

## Verification

- hooks:parity: 17 pass, 0 fail, exit 0.
- contracts:verify: contracts: ok, exit 0. Warnings concern unchanged test-audit-backlink-portfolio documents.
- hooks:selftest: 2059 pass, 0 fail across 131 files, exit 0.
- Fleet directory plus changed import validators, redirect split, copy-fixture and upgrade tests: 295 pass, 0 fail across 20 files, exit 0.
- first-boot.test.ts filtered to `never echo`: all three new redaction tests pass, exit 0.
- gates/run-gates.test.ts: 3 pass, 0 fail, exit 0, including the new two-independent-failures case.
- Existing lane proof logs inspected: conversion final run 347 pass / 0 fail / EXIT=0, and Playwright 3 passed / EXIT=0. The other area-script outcomes are recorded in A's report. No redundant full conversion rerun was needed to establish F1 or F2.
- git diff --check reports one extra blank line at upgrade.test.ts EOF. It is cosmetic and is not a configured check or a blocking finding.

The configured parity/contracts/test/test_changed entries share the same parity and contract commands. Those commands were exercised once, with AKROGON_BASE as configured. The separately configured selftest was also exercised. No merge_checks were run.

## Test-Change trailers

All trailers below are in the metadata-only commit 06865b93d in origin/main..HEAD (target origin/main: 14cd7b66785a20b544edcb165ea3a39759c2f8e1 at review completion). The path rule from /home/ivan/Work/infra/akrogon/src/test-files.ts matches all listed files because they are under test/. The citation commit covers all 20 changed existing test files. New import-validators.test.ts is exempt from the existing-file rule.

Judgment: the actual conversion-b and launch-a reports support their cited surviving behaviors and seeded breaks. The direct diff also supports the validator move, the duplicate schedule sequence survivor, register idempotency assertions, the new gate/copy-fixture tests, and named upgrade halt codes. The other migration citations refer to absent unit evidence or summaries rather than recoverable per-outcome proof, accounted for by F1. The route-fidelity wiring citation describes an isolation repair that the diff does not preserve, accounted for by F2. Existing behavior tests support removing stub-only assertions and expected answers computed from the tested export helper. Red-on-base alone is not accepted as justification for deleting overlap-deploy-core; the report additionally identifies its unused source hash pin, with no named consumer.

- Test-Change: .claude/skills/admin-emdash-fleet/test/backup-site.test.ts verdict-replace: space-form forbidden-command greps could never match argv spawns; strict whitelist + quote-form tripwires (implementation/report.md fleet-ops)
- Test-Change: .claude/skills/admin-emdash-fleet/test/health-checks.test.ts verdict-replace: verbatim observed toEqual replaced by parsed-field asserts; toHaveLength(9) runner-audit proof (fleet-core)
- Test-Change: .claude/skills/admin-emdash-fleet/test/register.test.ts verdict-replace: byte-identical file compare replaced by parsed-entries + write-count (fleet-install)
- Test-Change: .claude/skills/admin-emdash-fleet/test/restore-drill.test.ts verdict-replace: dead space-form greps replaced by quote-form tripwires + strict whitelists (fleet-ops)
- Test-Change: .claude/skills/admin-emdash-fleet/test/schedule-install.test.ts verdict-merge+delete: duplicate writes test merged into sequence test; source-grep deleted (fleet-install)
- Test-Change: .claude/skills/dev-build-emdash/test/content-update.test.ts verdict-delete: echo-check, header source-grep, forbidden-key grep removed (routes-content)
- Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts verdict-replace: source-greps replaced by argv-level read-only asserts (conversion-b)
- Test-Change: .claude/skills/dev-build-emdash/test/export.test.ts verdict-merge: tautology toEqual(computeWrittenPaths()) removed; snapshot-diff survives (conversion-b)
- Test-Change: .claude/skills/dev-build-emdash/test/first-boot.test.ts verdict-replace+delete: token lint replaced by 3 behavioral redaction tests; 2 stub self-tests deleted (launch-a)
- Test-Change: .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts verdict-keep+add: D6 two-failure aggregation case added (gates-spine)
- Test-Change: .claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts verdict-keep+add: git-scratch guard proof added (upgrade-misc)
- Test-Change: .claude/skills/dev-build-emdash/test/import.test.ts verdict-split: validator test moved to import-validators.test.ts (conversion-a)
- Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts verdict-replace: sleeps literal replaced by positive-wait proof (launch-a)
- Test-Change: .claude/skills/dev-build-emdash/test/overlap-deploy-core.test.ts verdict-delete: hash-pin change-detector red on base, no named consumer (routes-content)
- Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts verdict-keep-repair: short BROWSER_CORE_RUNTIME_DIR + daemon_start_failed retry (routes-content)
- Test-Change: .claude/skills/dev-build-emdash/test/simple-banner.test.ts verdict-replace+repair: gates summary parsed from verification-gates.json; socket-path wiring fix (conversion-a)
- Test-Change: .claude/skills/dev-build-emdash/test/spine.test.ts verdict-keep+repair: short runtime dir, daemon retry, result.out on failure (gates-spine)
- Test-Change: .claude/skills/dev-build-emdash/test/unit/redirect-split.test.ts verdict-merge: regex source pin replaced by behavior asserts (conversion-b)
- Test-Change: .claude/skills/dev-build-emdash/test/upgrade.test.ts verdict-replace: any-code asserts replaced by named halt codes; time-travel lint replaced by no-exec argv proof (upgrade-misc)
- Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts verdict-merge: label pin and banner test merged into stronger survivors (conversion-a)

## Phase result

`akrogon phase test-cleanup-emdash check.repair --slot B --verdict fix` returned `moved check.repair` (exit 0).

## check.repair — 2026-10-03

### Handed to A

- F1: Missing planned audit units and seeded-break runs for seven units require completing the original implementation inventory. This is too large for B's repair pass and includes missing planned units/required runs, which check-issue reserves for A. Recover the original worker evidence or complete those units, including verdicts, mappings and red/green proofs, and correct implementation/report.md. B inspected the authoritative evidence and available worktree report paths but found no recoverable missing-unit reports.

### F2 repair

- Test commit: 2256c258d. `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts -t 'concurrent browser runs'` failed before the fix: 0 pass / 1 fail; expected distinct runtime paths but both were /tmp/bc-rf.
- Fix: browserEnv allocates a private, short directory under TMPDIR with exclusive mkdir and records it for afterAll cleanup. The conversion scenario allocates once and reuses that runtime for both browser commands. Each run keeps its own profile. Five random base64url characters keep the real Chrome socket path within 107 characters under this leaf's 50-character TMPDIR. No fixed global path or collision fallback remains.
- Same command after fix: 1 pass / 0 fail, 9 assertions, exit 0. It exercises concurrent allocation, distinct directories, TMPDIR placement, existing state directories, socket length, and the separate profile paths. afterAll removes all allocated directories.
- Full area-script and configured-check results pending below. Criterion 2 remains incomplete for F1's missing units and is handed to A rather than reported green.

F2 fix commit: 35c0004da. The full suite's real `documented convert and import routes forward gate inputs and land evidence in the resolved dir` scenario passed in 96.16 s. The isolation test passed in the same run. During the route scenario, three private runtime directories were observed under leaf TMPDIR: wIQXw, yPCV5 and i77nE. Filesystem read-back after route completion found none of them present, proving afterAll cleanup rather than relying on a delete result.

### Final verification

Repaired head: 35c0004da9c6be34940c818e99e1f810b0b65877

| command | exit | seconds | evidence |
|---|---|---|---|
| bun run test:emdash-fleet | 0 | 4.96 | implementation/evidence/check-repair-B/test-emdash-fleet.log |
| bun run test:emdash-upgrade | 0 | 0.22 | implementation/evidence/check-repair-B/test-emdash-upgrade.log |
| bun run test:emdash-launch | 0 | 172.35 | implementation/evidence/check-repair-B/test-emdash-launch.log |
| bun run test:emdash-content-fixes | 0 | 166.3 | implementation/evidence/check-repair-B/test-emdash-content-fixes.log |
| bun run test:emdash-conversion | 0 | 997.12 | implementation/evidence/check-repair-B/test-emdash-conversion.log |
| bun run test:e2e:emdash-conversion --output=/tmp/akrogon-1000/test-cleanup-emdash-5bfccd8aebc5/b-proof-wzdhvr6v/playwright | 0 | 55.77 | implementation/evidence/check-repair-B/test-e2e-emdash-conversion.log |
| bun run hooks:parity | 0 | 1.42 | implementation/evidence/check-repair-B/hooks-parity.log |
| bun run contracts:verify | 0 | 0.24 | implementation/evidence/check-repair-B/contracts-verify.log |
| bun run hooks:selftest | 0 | 105.34 | implementation/evidence/check-repair-B/hooks-selftest.log |

Area results: fleet 253/0, upgrade 25/0, launch 133/0, content fixes 22/0 plus receipt selftest ok, conversion 348/0 across 40 files, Playwright 3/3. Parity 17/0, contracts ok with the unchanged backlink warnings, hook selftests 2059/0. The configured parity/contracts/test/test_changed entries share the executed commands; AKROGON_BASE was exported as 23fe386316be7f45e4d79e3eb171c936653a109c.

Criterion 1: all six scripts exit 0 alone. Criterion 3: the full conversion log includes the passing two-independent-gate-failures case. Criterion 4 and configured checks: green. Criterion 2: F2 has fail-before/pass-after proof, but the original seven-unit evidence gap F1 remains open and is handed to A. No merge_checks were run.

No source or design work was done for F1. No operator actions are open. A's initial review has no Fixes. F2 is resolved by 2256c258d and 35c0004da; F1 is the sole Handed to A item.

### Repair phase result

`akrogon phase test-cleanup-emdash check.fix --slot B` returned `moved check.fix` (exit 0). A owns F1. Worktree status is clean and the repair diff passes git diff --check. Temporary proof directories were removed after their logs were copied into the leaf.

## Re-check after check.fix — 2026-10-03

Reviewed head: 35c0004da9c6be34940c818e99e1f810b0b65877. Previous source-proof head: the same commit. A's repair changes only leaf artifacts; `git diff --stat 35c0004da...HEAD` is empty and worktree status is clean. B's repair diff from initial review head 06865b93d consists of 2256c258d and 35c0004da, already verified during check.repair. Both Test-Change trailers cite F2's concurrent-worktree source and cover the changed existing route-fidelity.test.ts. No new source commits or test migrations were added by A.

Verdict: fix. F2 remains resolved. F1 is partially resolved, with conversion-a still outstanding. No new blocking finding is added.

### F1 confirmation

A recovered u1, u2, u3, u7, u8 and u9 reports. Each contains the outcome inventory, mappings and seeded-break results. A read-only comparison against the original worker session's assistant messages confirmed every recovered report is present verbatim in the recorded output. The specific seeds, failing assertions and green results substantiate those six units without requiring recovery of the deleted raw logs.

The seventh unit, conversion-a/u4, remains missing. The repaired evidence/README.md claims u4-temp contains report-*.md and verdict-table.md, but `ls -la <leaf>/implementation/evidence/u4-temp` lists only 14 .log files, and a live `*.md` listing is empty. No u4-report.md or equivalent inventory exists elsewhere under implementation/. This confirms the same F1 gap identified initially, not a new concern.

Realistic source and consequence: conversion-a's actual migration merges/removes checks in write-profile.test.ts and import.test.ts and replaces the gates-summary assertion in simple-banner.test.ts. Its owned build-seed and fixture-structure scenarios also require judgment under the brief. Available logs show selected red/green cases, but do not supply the missing per-outcome decisions and old-to-new mapping for this unit. Reviewers still cannot establish complete judgment or which retained proof covers each migration, as required by the brief and plan D9-D10 and material to criterion 2.

Required remaining repair: recover the conversion-a worker report from its recorded session, as done for the other six units, or complete that unit's inventory/mapping with evidence. Index the actual artifact. Preserve the existing red/green logs, and run additional seeded proof only where recovered evidence is genuinely missing.

### Verification disposition

No source changed after B's green post-repair runs. All six area scripts, the three-case Playwright run, the two-failure gate proof, parity/contracts and hook selftests remain evidenced under implementation/evidence/check-repair-B/. A also reports parity 17/0 and contracts ok after its artifact repair. No redundant suite rerun can resolve the remaining inventory gap. No merge_checks were run. The recovered six reports close their original evidence gaps, and F2's live route and runtime-cleanup proof remains valid.

Requested next phase: check.repair, verdict fix, solely for the remaining portion of F1.

Re-check phase result: `akrogon phase test-cleanup-emdash check.repair --slot B --verdict fix` returned `moved check.repair` (exit 0).

## check.repair — remaining F1, 2026-10-03

Head unchanged: 35c0004da9c6be34940c818e99e1f810b0b65877. No source files, tests, plan or design were edited. This pass repairs issue artifacts in the authoritative leaf folder, so it creates no worktree source commit.

### F1 repaired

Before: u4-temp contained only 14 .log files and no verdict/mapping report, while evidence/README.md pointed to missing report-*.md and verdict-table.md files.

After: implementation/evidence/u4-report.md contains the original conversion-a worker's final report verbatim. It records the five-file outcome inventory, the label-pin and banner-check survivors, the validator split, the parsed-summary replacement, and breaks A–C. implementation/evidence/README.md now points to that actual report and names the exact source session. implementation/report.md now includes u4 in the recovered-report list and records this repair.

Recovery source: /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-test-cleanup-emdash-u4--/2026-10-03T10-23-26-378Z_01a1014a-42aa-7380-816d-bcc5a6d6f976.jsonl. The report was extracted directly, without rewriting its judgments or inventing proof.

Evidence checked:
- Break A: surviving red-breakA-debug.log contains `COMPARE_MISMATCH` for missing cookie-consent prose after the banner extractor was disabled; red-breakA-simple-banner.log is 0 pass / 1 fail.
- Break B: red-breakB5.log fails the replacement summary assertion, expected 16 / received 3; green-simple-banner.log is 1 pass / 0 fail after revert.
- Break C: original session tool output contains the label-resolution test's expected exit 0 / received 1 failure. green-write-profile.log is 11 pass / 0 fail, including that test, with EXIT=0.
- The validator move preserves the assertions verbatim, as established during the initial diff review; its green result is recorded in the recovered report and the full post-F2 suite.

### Final verification and disposition

Fresh `bun run hooks:parity && bun run contracts:verify`: 17 pass / 0 fail, contracts: ok, exit 0. The unchanged backlink-document warnings remain advisory output.

The source head is identical to B's already-verified repair head. Reuse its recorded proof rather than repeat unchanged suites: fleet 253/0, upgrade 25/0, launch 133/0, content fixes 22/0 plus receipt selftest, conversion 348/0, Playwright 3/3, hook selftests 2059/0. Configured test/test_changed share the parity/contracts commands and AKROGON_BASE remains exported.

Criterion 1: six area scripts green. Criterion 2: every unit's inventory and migration mapping is now present, with its recorded seeded proof; the last missing conversion-a evidence was recovered and checked against raw logs/session output. Criterion 3: two-independent-gate-failures test green in the recorded full suite. Criterion 4: fresh parity/contracts green. No merge_checks were run.

F1 is resolved. F2 remains resolved with its fail-before/pass-after and runtime-cleanup proof. No Handed to A items or operator actions remain. Worktree status is clean. Requested next phase: merge.

Repair phase result: `akrogon phase test-cleanup-emdash merge --slot B` returned `moved merge` (exit 0).

## Merge pass — 2026-10-03

Prior reviewed head: 35c0004da9c6be34940c818e99e1f810b0b65877
Old base: 23fe386316be7f45e4d79e3eb171c936653a109c
Rebase target and refreshed AKROGON_BASE: f4a41391407873c6aceb12dd8ac25b1a71c9cc93
Resolved head: ad9d6799bc0634c0e78187913b55b1956bb3ed0d

Conflicts: simple-banner retains main's unique short runtime; route-fidelity retains the reviewed private TMPDIR allocation and main's single reused environment; spine retains main's equivalent typed listHeadFiles replay dependency. All assertion migrations and new proofs remain. Main already deleted overlap-deploy-core.

```text
 1:  5716b3e92 =  1:  8ab19be49 test(admin-emdash-fleet): replace verbatim observed assertions with parsed fields
 2:  1f347ca04 =  2:  eec369138 test(admin-emdash-fleet): name call-array elements in forbidden-command tripwires
 3:  3fc2f0ef0 =  3:  c23be8c66 fleet-install: drop byte/source-text checks for behavior proofs
 4:  1e06bbb5b !  4:  4293d01c3 test(dev-build-emdash): conversion-a verdict pass on conversion entry tests
    @@ .claude/skills/dev-build-emdash/test/simple-banner.test.ts: import { copyFixture
      
      const scratchRoots: string[] = [];
      
    -@@ .claude/skills/dev-build-emdash/test/simple-banner.test.ts: process.env["TEST_EMDASH_FOOTER_LABEL"] ??= FOOTER_VALUE;
    - process.env["TEST_EMDASH_SENDER_DOMAIN"] ??= "mail.banner-test.invalid";
    - // Peer worktrees share the default browser-core runtime profile; an
    - // isolated runtime dir keeps the script-execution gate's browser launch
    --// free of profile-lock collisions when suites run concurrently.
    --process.env["BROWSER_CORE_RUNTIME_DIR"] ??= path.join(os.tmpdir(), "browser-core-emdash-fixture-simple-banner");
    -+// free of profile-lock collisions when suites run concurrently. The name
    -+// stays short: per-tab daemon sockets live under this dir and a long
    -+// sandbox TMPDIR plus a long name overflows the 107-char unix socket
    -+// path limit (daemon_start_failed).
    -+process.env["BROWSER_CORE_RUNTIME_DIR"] ??= path.join(os.tmpdir(), "bc-sb");
    - 
    - interface RunResult {
    -   exitCode: number | null;
     @@ .claude/skills/dev-build-emdash/test/simple-banner.test.ts: test("simple_banner fixture converts with banner preserved and all gates green",
          ["build-seed.ts", ["--project", projectDir, "--composition-maps", inputs("composition-maps"), "--redirect-map", inputs("approved-redirect-map.json")]],
          ["fill-local.ts", ["--project", projectDir]],
 5:  84e1c6d0a =  5:  e9211775b test(dev-build-emdash): conversion-b verdict pass — replace source-grep and pin checks with behavioral proofs
 6:  455f7f042 =  6:  636b710e2 test(dev-build-emdash): replace lint and exact checks with behavior proofs
 7:  394071278 !  7:  bf55beafb test(dev-build-emdash): routes-content verdict pass — delete change-detector pin and source-greps, fix daemon retry
    @@ .claude/skills/dev-build-emdash/test/content-update.test.ts: test("stale rev yie
        clearRequestLog();
        const plan = await withToken(() =>
     
    - ## .claude/skills/dev-build-emdash/test/overlap-deploy-core.test.ts (deleted) ##
    -@@
    --import { expect, test } from "bun:test";
    --import { readFileSync } from "fs";
    --import { createHash } from "crypto";
    --import path from "path";
    --
    --// One-line overlap: deploy-core.ts differs from HEAD only by the export
    --// keyword on the loadAnalyticsHeaders declaration. Strip that token, hash
    --// the rest, and compare to the committed hash of the HEAD file.
    --const EXPECTED_HASH = "dc80b3b42bea9989381ee1784e5aee3928b496a285e61a3ff6746d63fc5c66d4";
    --const EXPORT_TOKEN = "export const loadAnalyticsHeaders";
    --const STRIPPED_TOKEN = "const loadAnalyticsHeaders";
    --
    --test("deploy-core overlap is the one export line only", () => {
    --  const target = path.join(
    --    import.meta.dir,
    --    "..",
    --    "..",
    --    "dev-cf-workers-deploy",
    --    "scripts",
    --    "deploy-core.ts"
    --  );
    --  const content: string = readFileSync(target, "utf8");
    --  const occurrences: number = content.split(EXPORT_TOKEN).length - 1;
    --  expect(occurrences).toBe(1);
    --  const stripped: string = content.replace(EXPORT_TOKEN, STRIPPED_TOKEN);
    --  const hash: string = createHash("sha256").update(stripped).digest("hex");
    --  expect(hash).toBe(EXPECTED_HASH);
    --});
    -
      ## .claude/skills/dev-build-emdash/test/route-fidelity.test.ts ##
    -@@ .claude/skills/dev-build-emdash/test/route-fidelity.test.ts: function sleep(ms: number): Promise<void> {
    - 
    - /**
    -  * Browser env for browser-backed steps: dedicated runtime and profile dirs
    -- * under the scratch root so concurrent workers repinning the shared
    -- * browser-core runtime cannot collide with this run's Chrome launch.
    -+ * so concurrent workers repinning the shared browser-core runtime cannot
    -+ * collide with this run's Chrome launch. The runtime dir must stay short:
    -+ * per-tab daemon sockets live under it and a long sandbox TMPDIR plus a
    -+ * long dir name overflows the 107-char unix socket path limit
    -+ * (daemon_start_failed).
    -  */
    - function browserEnv(scratchRoot: string): Record<string, string> {
    -   return {
    --    BROWSER_CORE_RUNTIME_DIR: path.join(scratchRoot, "bc-runtime"),
    -+    BROWSER_CORE_RUNTIME_DIR: "/tmp/bc-rf",
    -     CDP_PROFILE_DIR: path.join(scratchRoot, "chrome-profile"),
    +@@ .claude/skills/dev-build-emdash/test/route-fidelity.test.ts: function browserEnv(scratchRoot: string): Record<string, string> {
        };
      }
      
 8:  f78de3ab2 !  8:  2696e5a8d test(dev-build-emdash): gates verdict pass, run-gates two-failure proof, spine replay and tail fixes
    @@ .claude/skills/dev-build-emdash/scripts/spine.ts: function runStep(name: string,
        }
        console.log("spine: " + name + " ok");
      }
    -@@ .claude/skills/dev-build-emdash/scripts/spine.ts: function buildLaunchReplay(workerName: string, clientEnvPath: string): LaunchRep
    -     },
    -     createCfRestClient: () => client,
    -     commitExactFiles: async () => "spine-replay-no-commit",
    -+    // The scratch project is no git repo, so the real git ls-tree fails;
    -+    // the recorded launch commits the written paths with every removal
    -+    // tracked, same shape launch-sequence.test.ts injects.
    -+    listHeadFiles: async (input) => input.files,
    -     sleep: (milliseconds: number) => Bun.sleep(Math.min(milliseconds, SLEEP_CAP_MS)),
    -     runSiteImport: async (input: RunSiteImportInput) => {
    -       receipt = await runSiteImport(input);
     
      ## .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts ##
     @@ .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts: test(
 9:  cf85ebd10 =  9:  1e669bcc4 test(dev-build-emdash): upgrade verdict pass, named halt codes and a real no-exec proof
10:  06865b93d = 10:  45920fbe3 test(test-cleanup-emdash): verdict citations for changed test files
11:  2256c258d = 11:  a09046b80 test(emdash): reproduce shared route browser runtime
12:  35c0004da <  -:  --------- test(emdash): isolate route browser runtime per execution
 -:  --------- > 12:  ad9d6799b test(emdash): isolate route browser runtime per execution
```

Rebase conflict verification: `bun test ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` passed 3/0 with 69 assertions in 151.59 s (exit 0), including the real banner chain, concurrent runtime allocation, and documented convert/import chain. Evidence: implementation/evidence/merge-B/browser-conflicts.log. No existing expectation was altered during conflict resolution.

Merge verification completed on `ad9d6799bc0634c0e78187913b55b1956bb3ed0d` against `f4a41391407873c6aceb12dd8ac25b1a71c9cc93`. All configured checks and merge checks passed.

- `parity`: `bun run hooks:parity`, exit 0, 1.12 s. Evidence: implementation/evidence/merge-B/parity.log.
- `contracts`: `bun run contracts:verify`, exit 0, 0.21 s. Evidence: implementation/evidence/merge-B/contracts.log.
- `test`: `bun run hooks:parity && bun run contracts:verify`, exit 0, 1.32 s. Evidence: implementation/evidence/merge-B/test.log.
- `test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0, 1.35 s. Evidence: implementation/evidence/merge-B/test_changed.log.
- `selftest`: `bun run hooks:selftest`, exit 0, 101.26 s. Evidence: implementation/evidence/merge-B/selftest.log.
- `verify`: `bun run framework:verify`, exit 0, 1055.23 s. Evidence: implementation/evidence/merge-B/verify.log.

The full framework check completed successfully, including its Lighthouse warning paths. Worktree status remained clean.

The first push was rejected as non-fast-forward. Fetched origin and rebased without conflicts from `ad9d6799bc0634c0e78187913b55b1956bb3ed0d` onto `a591cccb6ad01482ac9d0336bb8e24077576d568`; resolved head is `ffa543d6c59daa2beea4d33664149817b6eddc2e`. The remote added EmDash join-prep refusal coverage and handling. All configured checks are being repeated against the refreshed base. First-pass green evidence remains in implementation/evidence/merge-B/.

Second merge verification passed every configured check on `ffa543d6c59daa2beea4d33664149817b6eddc2e` against `a591cccb6ad01482ac9d0336bb8e24077576d568`.

- `parity`: exit 0, 1.02 s. Evidence: implementation/evidence/merge-B-retry/parity.log.
- `contracts`: exit 0, 0.2 s. Evidence: implementation/evidence/merge-B-retry/contracts.log.
- `test`: exit 0, 1.26 s. Evidence: implementation/evidence/merge-B-retry/test.log.
- `test_changed`: exit 0, 1.31 s. Evidence: implementation/evidence/merge-B-retry/test_changed.log.
- `selftest`: exit 0, 100.41 s. Evidence: implementation/evidence/merge-B-retry/selftest.log.
- `verify`: exit 0, 1141.75 s. Evidence: implementation/evidence/merge-B-retry/verify.log.

The second push was rejected as non-fast-forward. Fetched and rebased without conflicts from `ffa543d6c59daa2beea4d33664149817b6eddc2e` onto `6984cc6a5b8fd4be3a8236be5cb7e732e094af1a`; resolved head is `d29b21e02d6dc94d35c01006fbc7294481557308`. The remote added test:changed area selection and ownership fixes. All configured checks are repeated against this integration.

Third merge verification passed every configured check on `d29b21e02d6dc94d35c01006fbc7294481557308` against `6984cc6a5b8fd4be3a8236be5cb7e732e094af1a`.

- `parity`: exit 0, 0.97 s. Evidence: implementation/evidence/merge-B-retry2/parity.log.
- `contracts`: exit 0, 0.17 s. Evidence: implementation/evidence/merge-B-retry2/contracts.log.
- `test`: exit 0, 1.15 s. Evidence: implementation/evidence/merge-B-retry2/test.log.
- `test_changed`: exit 0, 1.17 s. Evidence: implementation/evidence/merge-B-retry2/test_changed.log.
- `selftest`: exit 0, 96.41 s. Evidence: implementation/evidence/merge-B-retry2/selftest.log.
- `verify`: exit 0, 1133.49 s. Evidence: implementation/evidence/merge-B-retry2/verify.log.

The third push was rejected as non-fast-forward. Fetched and rebased without conflicts from `d29b21e02d6dc94d35c01006fbc7294481557308` onto `ae2648643de46a2ccf2c9db287ee54469bb92b7d`; resolved head is `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. The remote added contact-pair profiles and planning/render coverage, including an updated navigation fixture. All configured checks are repeated against this integration.

Fourth merge verification passed every configured check on `76f1d4cb31a187ccf5b63f38305f88771e9a142b` against `ae2648643de46a2ccf2c9db287ee54469bb92b7d`.

- `parity`: exit 0, 1.0 s. Evidence: implementation/evidence/merge-B-retry3/parity.log.
- `contracts`: exit 0, 0.18 s. Evidence: implementation/evidence/merge-B-retry3/contracts.log.
- `test`: exit 0, 1.2 s. Evidence: implementation/evidence/merge-B-retry3/test.log.
- `test_changed`: exit 0, 1.19 s. Evidence: implementation/evidence/merge-B-retry3/test_changed.log.
- `selftest`: exit 0, 96.05 s. Evidence: implementation/evidence/merge-B-retry3/selftest.log.
- `verify`: exit 0, 1130.38 s. Evidence: implementation/evidence/merge-B-retry3/verify.log.

Merge precheck passed on `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. Fast-forward push succeeded: origin/main advanced from `ae2648643de46a2ccf2c9db287ee54469bb92b7d` to `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. Remote read-back confirmed this head. All completion-owner briefs were gathered before the phase transition.
