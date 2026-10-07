# Slot B review

Date: 2026-10-07. Phase: check.review. Verdict: **fix**.

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`.
Reviewed head: `33d502234a7eb4aed6252e22abbd6bdb27052091`.
Initial blind review. Debate is off, so no positions or rebuttal artifacts are expected. No peer review was read. Code was not changed or committed.

## Fixes

### F1 — Unreadable release identity has no regression test

Location: `.claude/hooks/tests/default-browser-policy.test.ts:245-259`.

Brief done-criterion 2 and plan verification criterion 2 require a missing **or unreadable** consumer release identity to produce a named error. The committed test covers only an absent marker and readable non-SHA text. Neither reaches the `readFileSync` error handler at `run-factory-update.ts:255-259`. No other committed test exercises `loadReleaseTrees` or this error handler, as confirmed by the test-path search.

Consequence today: the suite does not establish the explicitly required unreadable-identity outcome. Removing its named-error conversion would leave both existing cases passing while a consumer with an unreadable marker receives a generic filesystem error. This is a missing-test Fix tied to the named criterion, not a claim that current error handling is broken.

Review proof through the real scan entry point: a scratch git repo with a directory at `.claude/installed-release` raises `ReleaseIdentityMissing` with an unreadable-marker message and `EISDIR`. The current implementation behaves correctly, but that probe is not a committed regression test.

Repair: add the smallest fixture case that makes the marker unreadable and asserts `ReleaseIdentityMissing` through `scanDefaultBrowserPolicy(root, { identity: 'consumer' })`. A directory marker reliably exercises the read failure without depending on user permissions. Show that bypassing the named-error conversion makes the new case fail, then restore the implementation and record passing output. No production-code change is indicated by this finding.

## Verification

- Read the brief, plan, design, implementation report, updater skill, affected area indexes, browser-default documentation, and getting-started update contract. Inspected all four changed files and callers of the new exports.
- `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts`: exit 0, 11 pass, 0 fail, 44 assertions. Live source scan: 0 violations across 3111 files, 0 migration findings. Consumer partition and existing snapshot assertions pass.
- Scratch-repo boundary probes: no marker/remote resolves to source; `tamdomasource` remote without marker resolves to consumer and the scan throws `ReleaseIdentityMissing`; existing unreadable marker resolves to consumer and throws `ReleaseIdentityMissing`. Scratch repo removed in `finally`.
- Compared the extracted owned-set block to the base: unchanged computation, with both `planUpdate` and the consumer scan calling `ownedPaths`. The scan supplies empty incoming and the loader's shared-root exclusions. MCP hits partition with the same rule. Existing scanning, allowlist, and classification logic are unchanged. No `browser-policy.ts` change.
- Reviewed implementation evidence for hooks parity, contracts, hooks/skills typechecks, and full selftest. Inspected the referenced updater log: terminal result is `all 46 fixture files passed`, including retirement and untouched fixtures. No code changed during review, so these completed checks were not repeated. The focused rerun addresses the specific missing-test concern.
- No AREA.md files changed. The browser-default documentation accurately describes the new ownership partition. Updater command and ownership documentation remain consistent with the unchanged update behavior.

## Test-Change trailers

Commit `33d502234a7eb4aed6252e22abbd6bdb27052091`:

```text
Test-Change: .claude/hooks/tests/default-browser-policy.test.ts plan wave-3 added consumer fixture cases and identity option; no existing expectation changed
```

This is the only changed existing test path under `src/test-files.ts`'s path rule. The trailer cites plan wave 3, which requires the explicit identity argument and consumer fixtures. Existing assertions, fixture expectations, and recorded outputs are preserved. The trailer is justified.

## Nits and operator actions

None. No live consumer run is required or authorized by this leaf's design. No reusable Nit remains to record in learnings.

## Phase result

`akrogon phase release-owned-scan check.repair --slot B --verdict fix` returned `recorded`. Slot B's verdict is saved. The command is waiting for the other initial review before aggregating verdicts and moving the leaf.

## 2026-10-07 check.repair

Read both initial reviews at `33d502234a7eb4aed6252e22abbd6bdb27052091`. A has no Fixes. B's F1 is repaired by commit `80c31d6906e86a6f1b104f000b94743f0f66d0fb` (`test: cover unreadable consumer release marker`).

Added one boundary test using the existing scratch-repo helper. A directory at `.claude/installed-release` forces an actual filesystem read error. The scan must throw `ReleaseIdentityMissing`. Existing expectations are unchanged. This is a test-only Fix, so one commit completes it. No production fix commit is needed because the existing implementation already has the required behavior.

Failing proof: temporarily replaced only the unreadable-marker named-error conversion with `throw error`, ran `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts -t 'consumer scan with an unreadable marker'`, and restored the original source in `finally`. Exit 1, 1 fail: expected constructor `ReleaseIdentityMissing`, received constructor `Error`, with `EISDIR`. Log: `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/release-owned-F1-red-8i3nhdzi.log`. This deliberate break proves the new test detects the gap identified in F1.

Passing proof after restoration: `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts` exited 0, 12 pass, 0 fail, 45 assertions. The new unreadable-marker case passes. Final repair diff is seven added test lines only, with no updater or scanner change. `git diff --check` passes and the worktree is clean.

### Done-criteria and checks

1. Consumer-owned unchanged and changed relay docs are migration findings with paths and connector replacements, while the shipped relay doc remains blocking: the existing consumer boundary test passes in both focused and full suites.
2. Missing, malformed, and now unreadable marker cases throw the named error: all three pass in both suites. The new unreadable case has deliberate-break evidence above.
3. Updater plans remain unchanged: `bun run test:factory-update` exited 0, all 46 fixture files passed, including retirement, adoption, and untouched cases. Wrapper log: `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/release-owned-repair-LifZYr.log`. Runner log: `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/factory-update-tests/2026-10-07T11-18-28.431Z.log`.
4. Full source scan and selftest: `bun run hooks:selftest` exited 0, 2209 pass, 0 fail across 146 files, 17898 assertions. Source scan remains 0 violations across 3111 files. Log: `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/release-owned-repair-kYWn9M.log`.
5. Shared pure ownership computation: no repair change to `ownedPaths` or its callers; `rg -n 'ls-tree|ls-files' .claude/hooks/infrastructure/default-browser-policy.ts` has no matches. `bun run hooks:typecheck` and `bun run skills:typecheck` both exit 0.

Configured parity and contracts checks pass: `bun run hooks:parity` exits 0 with 17 pass, 0 fail; `bun run contracts:verify` exits 0 with `contracts: ok` and the same pre-existing unrelated backlink-portfolio warnings. These commands also constitute the configured `test` and `test_changed` pair; the `AKROGON_BASE` guard was separately checked with the recorded base and exited 0. Contracts log: `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/release-owned-repair-NG3lmQ.log`. Configured `selftest` is the full run above. Merge checks are reserved for merge.

The repair commit contains the required `Test-Change` trailer citing brief done-criterion 2 and review-B F1. No Fixes, operator actions, handoffs to A, or reusable Nits remain.

Phase result: `akrogon phase release-owned-scan merge --slot B` returned `moved merge`.

## 2026-10-07 merge

Applied attempt: `89017188-e258-4664-95d7-9a0426135f14`. Configured base and batch target: `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Tested top: `80c31d6906e86a6f1b104f000b94743f0f66d0fb`. No carried members. HEAD matches the supplied top, the worktree is clean, and `git diff --check` passes. No fetch, rebase, or code commit was made during this applied-top pass.

Refreshed base from `akrogon config`. Ran every configured check in order, followed by the configured merge check, using that base. All commands exited 0:

| Check | Command | Log under `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/` |
| --- | --- | --- |
| parity | `bun run hooks:parity` | `release-owned-merge-parity-mfcpte_m.log` |
| contracts | `bun run contracts:verify` | `release-owned-merge-contracts-zoy798wf.log` |
| test | `bun run hooks:parity && bun run contracts:verify` | `release-owned-merge-test-71684vd0.log` |
| test_changed | `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | `release-owned-merge-test_changed-86omowag.log` |
| selftest | `bun run hooks:selftest` | `release-owned-merge-selftest-spe3dh96.log` |
| merge verify | `bun run framework:verify` | `release-owned-merge-merge_verify-jvtca6ig.log` |

Parity: 17 pass, 0 fail. Selftest: 2209 pass, 0 fail across 146 files, including the unreadable-marker regression. Contracts reports `contracts: ok` with the previously recorded unrelated backlink-portfolio warnings. Full framework verification completes successfully; core terminal result is `Done in 1847.91s`. It includes the updater fixtures and browser rendering, variant-review, and invariant checks. No advisory commands are configured.

Completion context gathered: `consumer-repo-health/ISSUE.md` and this leaf's `brief.md`. This is the owner's only open leaf. Its shipped outcome is consumer browser-policy checks that block on release-owned files, report other references as migration findings, and fail with a named error when release identity is unavailable. Updater ownership and retirement behavior remain unchanged. No consumer-side live run was added.

The first `merged --check` call refused because framework verification generated an untracked `scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` in the backlink-portfolio skill. Removed only that generated cache directory. The worktree is now clean and the same tested HEAD is unchanged. Repeating `akrogon phase release-owned-scan merged --slot B --check --attempt 89017188-e258-4664-95d7-9a0426135f14` returned `ok`, confirming the tested top and Test-Change trailers.
