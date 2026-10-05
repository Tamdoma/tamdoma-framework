# Review B: spec-mutation-anchors

Verdict: ready

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`
Reviewed head: `a6fc2ea15d888a84f621ebe69956982ec703d01e`

## Scope and decisions

Reviewed the plan, locked design, implementation report, B's prior position/rebuttal and the whole base-to-head diff. The worktree is clean. The diff changes only `.claude/skills/test-verify/test/spec-contracts.test.ts`, adding the allowed file-local helper and changing exactly the two owned mutation call sites.

The helper counts literal occurrences, asserts the count with the anchor in its diagnostic, asserts that replacement changed the text, and returns it before either original checker runs. Both calls retain expected count one, their replacement strings and the original checker assertions. This satisfies D1-D5. Both anchors remain protected as required by D6. No spec, checker, registration or unrelated mutation changed.

No documented behavior changed. The existing skills area documentation describes adjacent skill tests, and `package.json` still routes the test-verify directory through `test:meta-content-coverage`. No AREA.md is in the diff.

## Independent verification

The report's scratch commands abbreviate the test names, so I independently reran the actual old/candidate test source instead of relying on those summaries. A `python -` review probe used `tempfile.TemporaryDirectory` (honors TMPDIR), saved base source with `git show <base>:.claude/skills/test-verify/test/spec-contracts.test.ts`, and copied candidate source. It redirected only the checker import to its absolute worktree path and `readSpec` to scratch specs. Cwd stayed at the worktree. The temporary directory was removed on exit.

For each wording test, the probe invoked `bun test <scratch>/<old|new>.test.ts -t <test-name>` with these exact names:

- `an equivalent wording change passes the check`
- `equivalent unsupported-recipe failure wording preserves the contract`

It tested missing, duplicated and valid anchors separately. Missing-anchor copies used the named counterexamples `sections 3 and 4 each carry` and `must stop with failure`, and setup asserted each real input had one anchor and each counterexample had none.

Results for both anchors: old test on missing anchor exited 0 with one passing test. Candidate on missing anchor exited 1 with its named anchor diagnostic, expected 1 and received 0. Candidate on duplicated anchor exited 1 with the named diagnostic, expected 1 and received 2. Candidate on valid scratch text exited 0 with one passing test. Rejection was checked against the anchor diagnostic and numeric count, excluding unrelated setup/import failures.

Source counts: 17 tests remain; assertions increase from 19 to 21. The implementation report records 23 executed assertions for the candidate file, consistent with both tests calling the two-assertion helper.

Independent `bun test ./.claude/skills/test-verify/test/`: 22 pass, 0 fail, 36 executed assertions across four files. This proves valid real text still passes. Both done-criteria and the locked four-part proof are covered.

Accepted existing report evidence for configured checks: `bun run hooks:parity` passed 17 tests; `bun run contracts:verify` reported `contracts: ok`. No changed code or specific concern justified repeating those checks. No merge checks run in this review.

## Test-Change trailers

Commit `a6fc2ea15d888a84f621ebe69956982ec703d01e` contains:

```text
Test-Change: .claude/skills/test-verify/test/spec-contracts.test.ts leaf spec-mutation-anchors design 4a: anchor-count + changed-text assertions added so a missing or duplicated anchor fails instead of passing falsely; no existing expectation changed
```

The path matches the installed akrogon `src/test-files.ts` rule by both the `test` segment and `.test.ts` basename. Its cited design 4a authorizes this effectiveness repair. The diff adds preconditions and preserves the original verdict assertions, so the trailer accurately explains the change.

## Findings

No Fixes, Nits or operator actions. The known prose dependency is intentional locked scope, not a defect introduced here.

Merge check `parity`: `bun run hooks:parity` exited 0. Evidence: `merge-evidence/parity.log`.

Merge check `contracts`: `bun run contracts:verify` exited 0. Evidence: `merge-evidence/contracts.log`.

Merge check `test`: `bun run hooks:parity && bun run contracts:verify` exited 0. Evidence: `merge-evidence/test.log`.

Merge check `test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` exited 0. Evidence: `merge-evidence/test_changed.log`.

Merge check `selftest`: `bun run hooks:selftest` exited 0. Evidence: `merge-evidence/selftest.log`.

Merge check `verify`: `bun run framework:verify` exited -15. Evidence: `merge-evidence/verify.log`.

## Merge attempt: 2026-10-05

Rebase target: `origin/main` at `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`.
Prior reviewed and post-rebase head: `a6fc2ea15d888a84f621ebe69956982ec703d01e`.
`git fetch origin` succeeded; `git rebase origin/main` reported the branch already up to date. Refreshed `akrogon config` retained the same AKROGON_BASE. No conflict or code change occurred.

All five configured checks completed successfully, with commands and log paths recorded above. The required merge check `bun run framework:verify` did not complete: the subprocess returned `-15` (SIGTERM). The log ends:

```text
framework:verify:core | test:cf-workers-deploy | (pass) gate wiring: 15-offer-privacy-route verdict loads declared additions through the join reader [6322.55ms]
error: script "framework:verify" was terminated by signal SIGTERM (Polite quit request)
```

Full output: `merge-evidence/verify.log`. This is incomplete verification, not evidence of a specific code defect or a red baseline. The termination's origin is not established. No push or merged phase was attempted. Routing to check.fix under the merge skill's unsuccessful-check rule. The next pass must obtain a completed successful merge check before proceeding.

## Re-check after check.fix: 2026-10-05

Verdict: ready.
Prior reviewed head and current head: `a6fc2ea15d888a84f621ebe69956982ec703d01e`.
Base remains `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`.

`git diff <prior-head>..HEAD` is empty and `git status --short` is empty. No repair commit, new test change or introduced code defect exists. Earlier acceptance proof, counts, scope and Test-Change trailer remain valid.

Reviewed the new check.fix report and `implementation/merge-evidence/framework-verify-lane.log`. The report records a successful invocation of `bun run framework:verify` at the unchanged head with the short scratch TMPDIR. The log confirms `framework:verify:fast` completed in 126.17 seconds and `framework:verify:core` completed in 1806.79 seconds, including the final spec-contract and invariant-adherence checks. No failing command exit or root-state guard violation is recorded. Accepted the reported exit 0 with that completed log as the missing merge-check evidence. No rerun is needed for this unchanged re-check.

The report's concurrent-process observations support contention as a possible explanation for the earlier SIGTERM, but do not establish who sent the signal. This uncertainty does not affect the completed successful verification. The interrupted base attempt establishes no red-baseline result and is not used as proof.

No Fixes, Nits or operator actions remain. Return to merge. Reuse successful check evidence only if code and integration remain unchanged; a new remote rebase requires the merge skill's checks.

## Resumed merge: 2026-10-05

Fetched and rebased without conflict onto `e79e424daec082fc27a9aa2ea42dae0e704064d5`; prior reviewed head `a6fc2ea15d888a84f621ebe69956982ec703d01e`, rebased head `7e1e3cda41e35f5d9f29db1b3de423c48b517769`. Range-diff shows the leaf commit is unchanged. Refreshed AKROGON_BASE matches the new target. Running all configured checks and merge checks again. A detached runner keeps the long verification independent of a tool-call timeout. Scratch uses a unique short TMPDIR for Chromium sockets and is removed on normal completion. Evidence: `merge-evidence/rebased-7e1e3cda4/`.

All rebased checks completed successfully. Exact command/exit records:

```json
{"check": "parity", "command": "bun run hooks:parity", "exit": 0}
{"check": "contracts", "command": "bun run contracts:verify", "exit": 0}
{"check": "test", "command": "bun run hooks:parity && bun run contracts:verify", "exit": 0}
{"check": "test_changed", "command": ": \"${AKROGON_BASE:?AKROGON_BASE is required}\" && bun run hooks:parity && bun run contracts:verify", "exit": 0}
{"check": "selftest", "command": "bun run hooks:selftest", "exit": 0}
{"check": "verify", "command": "bun run framework:verify", "exit": 0}
```

Each full output is in `merge-evidence/rebased-7e1e3cda4/<check>.log`. Framework verification completed both stages, including core in 1834.14 seconds. Runner scratch was removed on successful completion.

Trailer gate passed after removing the check-created Python bytecode cache. Push of `7e1e3cda4` was rejected non-fast-forward. Fetched/rebased without conflict onto `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce`; current head `db7cf0fd95301c822a3221ef23bb2081a9659af5`. AKROGON_BASE refreshed. Repeating all checks; the runner will apply the trailer gate and attempt the fast-forward push immediately after successful checks. Evidence: `merge-evidence/rebased-db7cf0fd9/`.

All checks and the trailer gate on `db7cf0fd9` exited 0, including framework core in 1846.73 seconds; records and logs are in `merge-evidence/rebased-db7cf0fd9/`. Push again rejected non-fast-forward after render-ready-loud landed. Rebased without conflict onto `84c8c7be4928e11665545f9fa03e5a471e362ca1`; current head `1e53697b4b5a4f607eed57bd2df37c3af11aeae0`. AKROGON_BASE refreshed. Repeating all checks and immediate gated push. Evidence: `merge-evidence/rebased-1e53697b4/`.

All checks and trailer gate on `1e53697b4` exited 0, including framework core in 1815.03 seconds; records and logs are in `merge-evidence/rebased-1e53697b4/`. Push rejected non-fast-forward after size-fixture-boundary landed. Rebased without conflict onto `ff2a33bd4600c42f48c5ee1fe7308efd1d9abafe`; current head `fee844f580f2b87b5fddb46e7ab565042dae2cee`. AKROGON_BASE refreshed. Repeating all checks and immediate gated push. Evidence: `merge-evidence/rebased-fee844f58/`.

All configured checks and trailer gate on `fee844f58` exited 0; framework core completed in 1843.01 seconds. Final push was rejected because `866127cd7` adds only issue lifecycle records. Rebased without conflict to head `2897ade6af4ac29a6375d7dd1c08ff362fb75b11` on that target. Refreshed AKROGON_BASE is `866127cd73c595d53e6d96c12527095ea601cea7`. `git diff fee844f58..HEAD -- . ":(exclude)issues"` is empty, and range-diff marks the leaf commit unchanged. Neither code nor integration changed, so the merge skill permits reusing the completed checks. Exact final-run records:

```json
{"check": "parity", "command": "bun run hooks:parity", "exit": 0}
{"check": "contracts", "command": "bun run contracts:verify", "exit": 0}
{"check": "test", "command": "bun run hooks:parity && bun run contracts:verify", "exit": 0}
{"check": "test_changed", "command": ": \"${AKROGON_BASE:?AKROGON_BASE is required}\" && bun run hooks:parity && bun run contracts:verify", "exit": 0}
{"check": "selftest", "command": "bun run hooks:selftest", "exit": 0}
{"check": "verify", "command": "bun run framework:verify", "exit": 0}
{"check": "trailer-gate", "command": "akrogon phase spec-mutation-anchors merged --slot B --check", "exit": 0}
{"check": "push", "command": "git push origin HEAD:main", "exit": 1}
```

Final trailer gate returned `ok`. `git push origin HEAD:main` succeeded fast-forward, advancing main from `866127cd7` to `2897ade6af4ac29a6375d7dd1c08ff362fb75b11`. All required checks are green, with unchanged-code reuse justified above. No code edits were needed during merge. Completion-owner briefs were gathered before closing the leaf. No reusable Nit was identified.
