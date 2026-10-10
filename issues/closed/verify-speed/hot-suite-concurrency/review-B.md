# Slot B review

Date: 2026-10-08. Phase: check.review. Verdict: ready.
Base: `4f8e57992de51dfca6532ed41b09c3e21c4a988a`.
Reviewed head: `f0b33c78c3d23c22f44b46a2c2674ccf00c60f26`.

Read brief, design, plan, implementation report and proof artifacts before the diff. Debate is off, so positions-B/rebuttal-B are absent as expected. This review did not read the peer's review.

## Findings

No blocking defects or deferred Nits.

## Verification

- C1: the async worker loop claims each index synchronously before awaiting, bounds workers at four, stores results by original index and awaits all workers before its summary. Plans/output paths are case-specific. Existing expected-failure token checks and missing-browser empty-output checks are preserved. The recorded whole-run log shows all 15 cases passing, including missing-browser, and slowest two-variants at 67.2 s. The plan's 16-case count is stale, not a dropped case: base and head both contain 14 ordinary cases plus missing-browser.
- C1/C2 independent deliberate-break probe: ran the reviewed runner from a temporary copy, with imports/root adjusted to the actual worktree and output isolated under TMPDIR. Selected the existing console-error and no-motion cases plus missing-browser. Changed only console-error's check to a deliberate failure and no-motion's deadline to 15 s. Output: `FAIL console-error (33.4s): deliberate review failure`, `FAIL no-motion (15.0s): timed out after 15s`, `PASS missing-browser (0.0s)`, `self-test failures: 2`; exit 1. Thus a timed-out child and a failed check are both awaited and named.
- C2: before the deadline, process groups 3950649/3950650 contained the case Bun processes, actual Chrome grandchildren, and their renderers. Owned server ports were 41657/43653, Chrome debugging ports 42387/39199. After the self-test exited, no live process remained in either group and none of those listening sockets remained. Evidence: `implementation/review-B-probe/run.log`, `processes-before.txt`, `processes-after.txt`, `sockets-before.txt`, `sockets-after.txt`. The first temporary probe failed to resolve a relative import before executing the runner; that harness issue was corrected for this completed proof. Temporary scripts, output fixtures and the killed case's remaining runtime directory were deleted. Repository code was never mutated. Production deadlines remain 120000/60000 ms. `page-measure.mjs` spawns Chrome without detaching it, so it inherits the case process group; `close` is awaited before setup-directory cleanup.
- C3: package command has explicit `--parallel=4`; recorded log confirms `4x PARALLEL` and 145 passing tests. Checked the three fixed-root writers at render-frozen-tight-list.test.ts:26, run-render-sites.test.ts:24 and variant-geometry.test.ts:331 against roots.md. Roots differ. record-expectations.ts's default is guarded by its CLI entry, not invoked by its imported test helpers.
- C4: compared base rest tokens with head rest-a/rest-b. Counts are 123 = 81 + 42, concatenated ordered lists are identical, and each script occurs once. Emdash install/unit/e2e remain in rest-b in their original order. Reviewed split-overlap.md, the alias assertions and the recorded passing alias tests. The decision log places rest longest at 485.05 s, so the conditional split is justified.
- C5: recorded full-run sidecar is exit 0; epoch sidecars give 616 s. Raw log and sorted ranking support the six lane times and comparison. Recorded revision 71b670527 differs from reviewed head only in two learnings documents, so the executed code and package commands are identical. The report records the outer `/usr/bin/bun` 1.4.2 launcher; the raw log identifies the project-pinned test runtime as 1.4.3-canary.1 (bd599f5af), including the render parallel workers. Both runtime identities are retained here to avoid confusing launcher and actual test execution.
- Checks: reused the recorded passing parity, contracts and hooks:selftest runs on identical code, including 2615 pass / 6 todo / 0 fail and the alias cases. No unrelated whole-run rerun or merge_checks run. Dependency setup completed with `bun install --frozen-lockfile`, under the configured install lock. Worktree remains clean.
- Docs: opened rendered-variant-review.md, the testing guide and reference index. No documented behavior changed. No AREA.md is changed by this diff. The new manifest-determinism lesson is supported by the generator invocation and unconditional checksum write in the cited live source.

## Test-Change trailers

`71b670527`: `Test-Change: .claude/hooks/tests/verify-aliases.test.ts C4 split shape: lane-union and emdash assertions extended from five lanes to six (rest-a/rest-b)`.

Accepted: design/brief C4 and plan D8 require the six-lane shape after a measured split. This is the only changed existing file matched by akrogon's src/test-files.ts path rule. The changed assertions preserve each-once coverage and same-lane/ordered emdash coverage.

## Operator actions

None.

## Merge attempt 81378930-2588-4a7f-af8d-1b82ec3edeed (2026-10-08)

Solo rebase target: `0892ca8e2e395504a1bafdbf727d74a50714faa8` (origin/main). Prior reviewed head: `f0b33c78c3d23c22f44b46a2c2674ccf00c60f26`. Resolved/tested head: `2b13ed493013faf375b1cab5626f4adb8fbb9b09`. Rebase completed without conflicts. `git range-diff 4f8e57992..f0b33c78c origin/main..HEAD` shows all four commits equal (b198731a3→2046a5484, 741ce20cd→3e5529a46, 71b670527→66ae07161, f0b33c78c→2b13ed493).

All configured checks ran with the refreshed AKROGON_BASE: parity, contracts, test, test_changed and selftest exited 0. Selftest: 2671 pass, 6 todo, 0 fail. Logs and immediate exit-status sidecars: `implementation/merge-{parity,contracts,test,test_changed,selftest}.{log,status}`.

Configured merge check verify exited 1. Log: `implementation/merge-verify.log`; status: `implementation/merge-verify.status`. Failed audit fixture output:

```text
framework:verify:core | test:audit-satellite-network | FAIL parseReviewEnvelope rejects malformed domain keys
framework:verify:core | test:audit-satellite-network | FAIL open cycle scopes prep to the affected site and covers every pair
framework:verify:core | test:audit-satellite-network | error: fixture failures: parseReviewEnvelope rejects malformed domain keys, open cycle scopes prep to the affected site and covers every pair
framework:verify:core | test:audit-satellite-network | Exited with code 1
```

Other core lanes passed: variant-review 135.11 s (15 passing cases, slowest two-variants 67.0 s), rest-a 238.93 s, rest-b 238.85 s, render-satellite 371.81 s, cf-workers-deploy 439.46 s. No base-defect claim is made. Merge skill requires routing a red merge check to check.fix. Nothing was pushed and no broadcast ran.

Selftests regenerated checksums.json. The initially clean tree and the inspected diff establish these as this pass's generated changes only. Restored that file from HEAD after verification, retaining the committed alias checksum.

First check.fix call was refused because the merge run also created an untracked Python __pycache__ directory under the backlink audit scripts. Removed that generated cache and repeated the phase call with the same attempt ID.

## Re-check after check.fix (2026-10-08)

Verdict: ready. Prior reviewed/rebased head and current head are both `2b13ed493013faf375b1cab5626f4adb8fbb9b09`. Base remains `0892ca8e2e395504a1bafdbf727d74a50714faa8`. Repair diff is empty and the worktree is clean. No new commits or Test-Change trailers were introduced. The prior accepted trailer remains in rebased commit `66ae07161`.

Read the appended check.fix report and its actual proof artifacts. `implementation/fix-verify2.status` is 0. Its epoch sidecars are 1791488211 and 1791488807, yielding 596 seconds. The full-run log explicitly shows PASS for both `parseReviewEnvelope rejects malformed domain keys` and `open cycle scopes prep to the affected site and covers every pair`; audit finishes in 140.62 s and the whole core finishes successfully. The same head's configured checks already passed in the preceding merge pass, and this fresh full run also executes its parity, selftest and contracts checks. No additional rerun is justified by an empty repair diff.

The detached-base log completed, with successful child verification followed by root-state-guard failure because the initially absent activation sentinel was materialized. That unrelated base failure does not explain the leaf's earlier audit failures, so it is not evidence of a base audit defect. The report correctly avoids that claim. The detached worktree is no longer registered.

The previous audit failure was not reproduced by the fresh whole run. Its cause is unestablished, and this review does not claim a code repair or a proven flake mechanism. No defect introduced by check.fix exists to open repair. Initial acceptance review and independent timeout/failure proof remain applicable to unchanged code. No outstanding operator actions or newly held reusable Nits.

## Merge attempt ff35a146-2d94-4a00-aeab-72396bec2d0a

Rebase target: a6613994603093c363b9dbaea19298d147ce9101. Prior reviewed head: 2b13ed493013faf375b1cab5626f4adb8fbb9b09. Resolved head: 41e7a1ce7cc01d944fa2140e161702a3141c4be1. Only conflict was the verify-aliases checksum. Kept the automatically combined test and computed its SHA-256, retaining main's other manifest entries. Range-diff:

```text
1:  2046a5484 = 1:  4fc68709e feat(variant-review): run self-test cases with bounded concurrency
2:  3e5529a46 = 2:  f6713dfd6 feat(verify): run render-satellite tests in parallel workers
3:  66ae07161 ! 3:  21f512e2b feat(verify): split framework:verify:rest into measured halves
    @@ .claude/hooks/checksums.json
          "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
          "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
          "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
    --    "tests/verify-aliases.test.ts": "8ab1662508cf1fcd09b8abc8c0ed2e2de527f35d92d73d28d9657ffcc3dd6858",
    -+    "tests/verify-aliases.test.ts": "fdf8e9a4a436caf9bfa9310eda1b936490089e0e9576cda4da7c7cbd9969d54d",
    +-    "tests/verify-aliases.test.ts": "098ab0b6930898fd989b222ad2f378d8e6e5d6f085acb064c78910885c776264",
    ++    "tests/verify-aliases.test.ts": "1fb7727b13428093458d3ab1ba4983a5af0264fb7096340c014796f7076a7d75",
          "tests/walk-receipt.test.ts": "26b80f067eb1d8ba8513cd3a193e20a98b780c7e91b780f3739d3163190ee3af",
          "tests/workflow-forbidden-phrases.test.ts": "83f7524c9463240b5a060f435e141c2725e4b73afa5725abb6981a4c2cdf2ee8",
    -     "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
    +     "tests/write-lane-reachability.test.ts": "cc03a754604dca02872400b20b3ccea2ab086400b5b9e7414ffd540dcb9bbb1d",
     
      ## .claude/hooks/tests/verify-aliases.test.ts ##
     @@ .claude/hooks/tests/verify-aliases.test.ts: test('framework:verify stays wrapped by the root-state guard over fast plus core
4:  2b13ed493 = 4:  41e7a1ce7 docs(learnings): manifest-determinism selftest rewrites checksums each run
```

All configured checks and merge_checks passed on 41e7a1ce7cc01d944fa2140e161702a3141c4be1 with base a6613994603093c363b9dbaea19298d147ce9101. Immediate exit sidecars for parity/contracts/test/test_changed/selftest/verify are all 0, under implementation/merge2-*.status, with matching logs. Hook selftest: 2699 pass, 13 todo, 0 fail. Full verify: variant 134.28 s, audit 138.28 s, rest-a 231.96 s, rest-b 229.87 s, render 368.99 s, deployment/core 425.70 s. No advisory commands configured. Removed only the generated untracked Python cache from the initially clean worktree. No checksum dirt remained.
