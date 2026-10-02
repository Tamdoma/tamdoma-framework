# Review B: launch-commit-removals

Date: 2026-10-02
Phase: check.review
Base: `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af`
Reviewed head: `85cb650e28123e9d99de24158f009a2fcedc1fab`
Verdict: `ready`

## Findings

No Fixes, Nits, or operator actions.

The two-file diff implements D1–D5. The real HEAD query intersects its result with receipt entries, retaining receipt order. Absent and empty removals skip the query. Malformed removals halt before the commit callback. The existing exact-file commit helper remains unchanged, including the explicitly accepted staged-deletion limit in D6.

Traced the actual conversion source: `write-profile.ts` records the deleted about page and moved dist files through `writeRemovedPaths`; `export.ts` includes that persisted list in the receipt consumed by `runLaunch`. The real-repository test verifies that the scoped commit removes the tracked about page, includes the new written page, leaves dist output untracked, and leaves unrelated tracked changes uncommitted. The implementation report records the same case failing against the base and passing after the change.

Read `SKILL.md` and `subroutines/launch/launch.md`, and checked the reference index. No documented behavior changed. Neither page defines the commit file set. No AREA.md appears in the diff.

## Verification

Reran because the leaf changes executable code and the report lacked the configured self-test evidence.

| Command | Result |
|---|---|
| `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | Exit 0, 30 pass, 0 fail, 103 assertions. Covers criteria 1–3, including unchanged recorded call order. |
| `bun run hooks:parity && bun run contracts:verify` | Exit 0, parity 17 pass, contracts ok. Contracts emitted warnings in untouched test-audit-backlink-portfolio documents. |
| `bun run hooks:selftest` | Exit 0, 2059 pass, 0 fail across 131 files. |
| `git diff --check ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af...HEAD` | Exit 0. |

These runs cover all configured checks: parity, contracts, test, test_changed (same parity/contracts sequence, with the configured base present), and selftest. No merge checks run. The worktree is clean and the reviewed head is unchanged after verification.

## Merge verification: 2026-10-02

Fetched origin and rebased cleanly onto `origin/main` at `87fd5dbf137b1bd72b8de237816e30b21c0d1c52`. Prior reviewed head: `85cb650e28123e9d99de24158f009a2fcedc1fab`. Rebased head: `dbfe377e6d2e4327823be94b743fcb7d0c23391e`. Refreshed AKROGON_BASE from config to the rebase target.

Range-diff confirms both patches are unchanged:

```text
1: c2931caee = 1: a9c967305 launch-core: commit tracked removed_paths with written_paths
2: 85cb650e2 = 2: dbfe377e6 launch-tests: real-git removed_paths commit proof and receipt guards
```

Ran every configured check separately after rebase: `parity`, `contracts`, `test`, `test_changed` with the refreshed base exported, and `selftest`. All exited 0. Selftest: 2059 pass, 0 fail. Also reran the launch test file: 30 pass, 0 fail, 103 assertions. Configured merge check `bun run framework:verify` exited 0, including browser renderer tests and shutdown proof. The successful framework run emitted Lighthouse warnings in network audit fixtures. There are no configured advisory commands.

Logs: `/tmp/akrogon-1000/launch-commit-remova-66fbd3c4b8c3/tmp.X4H10xgI8B/` contains `parity.log`, `contracts.log`, `test.log`, `test_changed.log`, `selftest.log`, and `framework-verify.log`. Final worktree status and diff whitespace check are clean.

### Competing merge and retry

The first push was rejected as non-fast-forward after fleet-backup work reached main. Fetched origin and rebased cleanly onto `f8668fbccf057d8eedbd9147899ced04150b92ab`. Refreshed AKROGON_BASE from config to that target. Final head: `a3d08d1e34d12959cb76b29cdda47a388fb4ca2f`. Range-diff again shows unchanged patches:

```text
1: a9c967305 = 1: a25ea8fc3 launch-core: commit tracked removed_paths with written_paths
2: dbfe377e6 = 2: a3d08d1e3 launch-tests: real-git removed_paths commit proof and receipt guards
```

Repeated every configured check separately and then `bun run framework:verify` on this final integration. All exited 0. Selftest: 2059 pass, 0 fail, 13136 assertions. Full verification completed through shutdown proof. Network audit fixtures emitted Lighthouse warnings but passed. Final worktree status and diff whitespace check are clean.

Retry logs: `/tmp/akrogon-1000/launch-commit-remova-66fbd3c4b8c3/tmp.XorbP39JzM/`, with the same six log names as the first run.

Push confirmed: `git push origin HEAD:main` exited 0 and advanced main from `f8668fbcc` to `a3d08d1e3` by fast-forward.
