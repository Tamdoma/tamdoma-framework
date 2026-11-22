# suite-lanes review B

Date: 2026-11-22  
Base: `e928553897d5435520ad99856508b72f6199f7f8` (`origin/main`)  
Reviewed head: `1db4c3a86b422e941155fce93d06c3b098097f36`  
Verdict: fix

## Fixes

- **F1. The new lane layout makes the merge check fail.** The merge path `framework:verify` → `framework:verify:core` → `hooks:selftest` discovers `skills-typecheck-switch.test.ts`. Its existing test passes in the reference merge log and fails on this head because D5 moves `test:redirect-continuity` from rest-b to rest-d while the test still requires rest-b. The fixture-only check itself remains reachable once. Preserve that guarantee and reconcile the stale fixed-lane expectation with the brief's rebalance, or keep the script in rest-b and update the lane arithmetic. This blocks Q3's green merge check. [Current lane](</home/ivan/.akrogon/worktrees/framework/suite-lanes/package.json:233>), [existing test](</home/ivan/.akrogon/worktrees/framework/suite-lanes/.claude/hooks/tests/skills-typecheck-switch.test.ts:49>), [reproduction log](implementation/check-review-b-redirect-pin-1795309829462-634406.log).
- **F2. The EmDash flag lets two test workers race for the same TCP port.** `bun run test:emdash-kit` now overlaps `local-dev.test.ts` and `local-dev-deadline.test.ts`. The flagged log records 51.62s and 33.30s for two sequential cases in the former file and 67.63s for one case in the latter, within a 98.68s run. Each file calls `listen(0)` and closes its probe before passing the released port to `startLocalEmDash`. The slow fixture can leave the port unbound for another 31s during Astro configuration. If a peer claims it during that gap, the other launch cannot come up on its requested port, and the startup check fails as the child exits or reaches its deadline. The green run establishes the overlap, with no collision observed. Three workers still allow this interleaving. Drop this flag or remove the allocation race and prove the source fix under Q3's no-new-failure requirement. [Regular fixture](</home/ivan/.akrogon/worktrees/framework/suite-lanes/.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:20>), [slow fixture](</home/ivan/.akrogon/worktrees/framework/suite-lanes/.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts:15>), [startup check](</home/ivan/.akrogon/worktrees/framework/suite-lanes/.claude/skills/dev-build-astro/kit/emdash/local-dev.ts:168>), [flagged log](implementation/check-impl-c2-emdash-kit-flagged-1795309486044-351604.log).

## Verification

- `check review-b-redirect-pin: 1` ran `bun test --timeout=30000 --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts` on the reviewed head. Three passed and the rest-b assertion failed. The reference merge log shows the same case passing under `hooks:selftest`. [Head reproduction](implementation/check-review-b-redirect-pin-1795309829462-634406.log).
- The solo audit halves and hero runner passed. The head's configured cheap receipt `40da5fe9-51d6-4a3d-8434-9b98a1ecce7c` is green and shows the new pin passing through `test:wiring-checks`. The plan log shows the pin red with the missing `:fixtures` membership. The pinned test source and package changes carried through refresh. [Red proof](implementation/check-plan-pins-red-1795307436755-3135890.log), [head receipt log](implementation/check-cheap-1795309737350-471961.log).
- Read back the six serial/flagged pairs and matched their named cases and elapsed times. Each flagged solo run was green and faster. The direct unflagged audit-unit invocation ran the same 331 named cases as the package script, consistent with the planned unflagged-body proof. The serial CF deploy baseline logged a shared-browser timeout and 20 failed cases. The same serial command retried green. The flagged deploy run also finished green. [CF deploy serial red](implementation/check-impl-c2-cf-workers-deploy-baseline-1795308217808-3373509.log), [serial retry](implementation/check-impl-c2-cf-workers-deploy-baseline-retry-1795308286586-3622736.log).
- Recomputed criterion 3 through `akrogon log` from the green merge ledger run `fb4aa0b6-37d1-4731-af5e-a8db68c2bc5d`. Its tree contains all five blocking leaves, and the old lane keys match the reviewed base. The old longest was rest-b at 541.65s. The new lane sums in a/b/c/d order are 437.965s, 437.964s, 437.964s and 437.961s. Rest-a is longest and remains about 104s shorter. The outside-stage time is about 3.1s. Refresh the report's arithmetic alongside any lane repair. The raw old rest-b member sum is 541.628s, and the audit fixtures solo receipt is 45.83s. [Implementation report](implementation/report.md).
- Read the reference index, hooks and skills area docs, and the EmDash runtime guide. No documented behavior changed. The test paths and counts match the timing ledger. The leaf has no grant-covered launches. `git diff --check origin/main...HEAD` passed.

## Test-Change trailers

`b414f4edfa9ccfeea2ae22c5fa03aaa225b8befb`

> Test-Change: .claude/hooks/tests/verify-aliases.test.ts suite-lanes plan criterion 1: the new pin case asserts the split halves and test:sb-hero-first-paint hold direct framework:verify:core membership and no rest-lane membership; reason: prove the membership half of done-criterion 1 mechanically inside the cheap stage.

The path matches `src/test-files.ts`. The cited criterion requires the three direct members, and the added case checks them without weakening an existing assertion. The other commit changes only `package.json`.

## 2026-11-22 check.repair

Repaired head `a668fcca4750b74ebb5147479149dc4fe8dbd78d` on base `e928553897d5435520ad99856508b72f6199f7f8`.

- **F1. Fixed in `b443bd39e`.** Rest-b again reaches `test:redirect-continuity`, and rest-d no longer lists it. The existing merge test provided the reproduction on the prior head (3 pass, 1 fail) and passed on the repaired head (4 pass). Recomputed the lane lengths from the same merge log. Rest-b is longest at 442.414s, down 99.236s from 541.65s. [Red log](implementation/check-review-b-redirect-pin-1795309829462-634406.log), [final green log](implementation/check-repair-b-redirect-final-1795310243907-843859.log).
- **F2. Fixed in `a668fcca4`.** Removed `--parallel=3` from `test:emdash-kit`, restoring the original serial command and removing the overlap between its Astro test files. The repaired command ran the same 145 named cases across 18 files in 173.53s, all green. `test:emdash-kit` still runs before its E2E suite. [Flagged log](implementation/check-impl-c2-emdash-kit-flagged-1795309486044-351604.log), [serial repair log](implementation/check-repair-b-emdash-serial-1795310234640-793333.log).
- `akrogon verify` receipt `deea4031-3da4-4240-a7d0-231efc62b3a1` is green on the final head. The cheap log shows the direct-core pin and both reach-exactly-once checks passing. The five retained parallel commands, solo audit halves and hero runner still use their previously verified bodies, fixtures and configuration. [Configured cheap log](implementation/check-cheap-1795310274699-844874.log).

## 2026-11-22 check.repair after merge red

Merge exit `red`. Run `427f0fca-0c3d-496b-8c41-b911ffe0565d`. Rejected top `cf001880290ef4028961ae5b075cf78aba0367a8`. Base `429efe7c9ddb2856ab690b333aca3485d04ec0a6` from the run ledger. Exit metadata left `refusal`, `base` and `base_verdict` unset. The separate completed merge receipt `824ac09d-0acd-4a08-aaff-16e379e3d595` verified the exact base commit and ran both affected suites green.

- **F3. Fixed in `25fa3c64d`.** The first loaded rejection ran the satellite suite at four workers and hit its 5s, 15s and 16s limits in three separate files. The exact base passed those cases at 0.52s, 2.95s and 5.74s with one worker. Repair dropped `--parallel=4` from `test:satellite-network` under brief criterion 5. The serial targeted run passed all three cases (1.27s, 9.27s and 9.91s). The source arithmetic already used the 334.03s serial time for this script, so rest-b remains longest at 442.414s versus 541.65s before the rebalance. [Rejected run](implementation/check-verify-1795311350328-1234104.log), [serial rerun](implementation/check-repair-b-satellite-timeouts-1795311463329-1727932.log).
- EmDash ran serially in the same lane and order on both the exact base and rejected top. The rejection logged all 145 cases passing plus an unnamed 61.03s hook timeout directly after the three cache-response cases. That file uses a 60s fixture disposal hook, matching the failure location and duration. All three cache-response cases and cleanup passed in the narrow rerun at 29.53s. The evidence points to load sensitivity. Removing the satellite workers reduces one source of contention, and the next merge run will test that under load. The earlier EmDash port race involved different files and a flag already removed. [Narrow EmDash rerun](implementation/check-repair-b-emdash-cache-cleanup-1795311493174-1727884.log).
- Repaired head `25fa3c64dc49d5801c8ab312b908e4955bd82daa` has green leaf receipt `66e77a6f-3bb7-4710-b95a-1755b7b986e5`. The configured cheap check still passed its direct-core and reach-exactly-once cases. [Configured cheap log](implementation/check-cheap-1795311541105-1774007.log).

## 2026-11-22 check.repair after merge conflict

Merge exit `conflict`. Requested base `b0014b809f4c52b7f9ab6318b4d98dace1b2b3cb`. Prior base `429efe7c9ddb2856ab690b333aca3485d04ec0a6`, prior head `25fa3c64dc49d5801c8ab312b908e4955bd82daa`, resolved head `5383461ec451df29001b892d0772963fe57b5a22`. Exit metadata fields `run`, `refusal`, `base_verdict` and `top` were unset.

Fetched origin and rebased onto the requested base. The conflict in `package.json` overlapped main’s addition of `test:open-event-items` to the cheap lane and the leaf’s edits immediately below it. The resolution keeps main’s script and its single cheap-lane entry. Comparing parsed manifests confirmed the upstream addition was the only change to the prior leaf’s script map. The retired-lesson helper returned `none`. The existing test trailer carried through at `d5346ad19b`.

`git range-diff --no-patch 429efe7c9..25fa3c64 b0014b809..5383461ec4` paired all five commits:

```text
1:  0ea16ee133 = 1:  d5346ad19b
2:  794b42f4c4 ! 2:  f5337ffb79
3:  95c0490bd9 ! 3:  d4577fc0d3
4:  cf00188029 = 4:  6602652d12
5:  25fa3c64dc = 5:  5383461ec4
```

The full range-diff shows the upstream cheap command as changed patch context for commits 2 and 3. The four remaining parallel flags, the serial repairs, the lane arithmetic and the criterion-1 runners and fixtures remain verified from the existing evidence. `akrogon verify` passed the configured cheap check, including open-event-items, the direct-core membership pin and reach-exactly-once. Receipt `60a48909-19f5-4b09-97a0-4cf5363d0347`. [Rebased check log](implementation/check-cheap-1795312033688-2040605.log).
