# Review B: playback-to-core

Date: 2026-10-11
Phase: check.review (initial, blind)
Base: `349c15739585da00e78163c615d080cc279e940f`
Reviewed head: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions.

Reviewed the whole base-to-head diff against the brief, design, plan D1–D9, and implementation report. Debate is off, so there are no positions-B/rebuttal-B artifacts. No peer review was read and no code was changed.

## Criteria and verification

1. **Selftest launches no browser.** The real playback test is outside the hooks test folder. The fixture reference resolves back to the existing shared mockup-video assets. The lane guard passes, and the implementation's complete selftest retry reports 3670 pass / 0 fail (`implementation/selftest-retry.log`). The only later source change removes an unused import from the core-only launch-failure test. The final bytecode-removal commit has no net artifact change relative to base.
2. **One independent core member, passing on the reviewed head.** `test:playback-probe` appears once in core and is absent from fast/rest-a/rest-b. Core retains parallel execution and `--no-exit-on-error`. The existing verify-aliases traversal confirms no overlapping core test coverage and tests continuation after a red lane. B's `bun test --isolate ./.claude/hooks/tests/playback-lane.test.ts ./.claude/hooks/tests/verify-aliases.test.ts` passed 20/20 (`implementation/review-B-wiring.log`). B's `bun run test:playback-probe` passed 5/5, exit 0, in 30.94 s (`implementation/review-B-playback.log`).
3. **Unavailable binary reports failure and cleans up.** Both test launch sites are inside their server/scratch cleanup scope. The library removes its runtime before throwing `BrowserUnavailableError`; configured binary misses name the requested path, PATH misses name the probes, and spawned-browser failures retain the launch diagnostic. The real missing-binary child run passed its nonzero/non-3 exit, named reason, and scratch/runtime absence assertions. Its private TMPDIR separates the cleanup evidence from sibling core lanes. The completed initial core run shows other lanes finishing after this test's earlier shared-TMPDIR assertion failed; A's subsequent change removes that attribution error. CLI consumers still require nonzero exit plus `BROWSER_UNAVAILABLE`, preserved by the uncaught typed error. B's `bun test --isolate ./.claude/skills/_shared/libraries/page-measure.test.ts` also passed 5/5, exit 0 (`implementation/review-B-page-measure.log`).
4. **Cheap typecheck home.** Both test paths are explicit inputs to `skills:typecheck`, reached by `framework:verify:cheap`. The declarations supply the imported page-measure and playback surfaces without enabling allowJs or broadening the compiler target. B's `bun run skills:typecheck` exited 0 (`implementation/review-B-typecheck.log`).

B ran the configured frozen-lockfile setup under the git-path installation lock before dependency-using verification. B's recorded commands ran from the leaf worktree on the reviewed head. `git diff --check <base>...HEAD` passed, and the worktree remained clean.

The implementation report records parity, contracts, test, test_changed, cheap, and complete green selftest evidence. Relevant retained logs were inspected, including the selftest terminal result and cheap/compiler/lint output. The earlier full verify run failed on the launch-failure test's shared scratch scan, then the exact affected proof passed after the private-TMPDIR correction. Full core was not repeated after that correction, as the report explicitly states. The observed failure is repaired and the current boundary proof and wiring are green, so no unresolved check failure remains. B did not run merge_checks or repeat unrelated green checks. The selftest comparison record has no remaining known-red disposition requiring a base-run or a phase `--compare` argument.

## Documentation and scope

Opened `docs/reference-index.md`, the skills/hooks area entry points, `.claude/guides/testing.md`, and the design audit's SKILL, quickref, and rendered-variant-review page. No separate documented behavior changed. Source launch-contract comments were updated; review-variants already documents nonzero exit. No AREA.md changes, lesson removals, dependency changes, or planned-test exclusions occur in this diff.

## Test-Change trailers

Reviewed the trailers in `<base>..HEAD` against the installed akrogon `src/test-files.ts` path rule:

| Commit | Path | Cited source and judgment |
|---|---|---|
| `21f690925` | `.claude/hooks/tests/playback-probe.test.ts` | Move beside the library per plan D1. Valid deletion-by-move, with existing assertions retained. |
| `21f690925` | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` | Fixed imports/fixture path and launch-inside-cleanup scope. Matches D1/D4 and criterion 3; no old expectation changed. |
| `c90254962` | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` | Actual strict typecheck TS18048/TS2345 errors require the const capture. Valid compiler repair, with assertions unchanged. |
| `78040bd45` | `.claude/hooks/tests/verify-aliases.test.ts` | Brief criterion 2 requires the additional independent core member. Updating the old six-lane expectation is justified; traversal and uniqueness assertions remain. |
| `16dd3c421` | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` | The real parallel core run mixed sibling runtime directories and the preload sandbox into the shared scratch scan. A private child TMPDIR and proof-owned prefixes restore attributable absence checking. Valid source-backed expectation correction. |
| `ca7be56ca` | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` | Remove the unused fs import reported by lint. Valid lint repair, with behavior and expectations unchanged. |

The two planned tests are new and need no existing-expectation source. The plan records their initial red results. No old assertion or regression fixture was removed beyond the cited test relocation and core-member expectation update.

## Merge attempt 2026-10-11

Attempt: `52004f75-2962-48b4-bd60-838cc78a2aae`
Batch base: `349c15739585da00e78163c615d080cc279e940f`
Applied top: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`
Carried members: none.

HEAD matches the command's applied top and the worktree started clean. No fetch, rebase, or commit was performed. Refreshed the configured base, read review-A, and retained the already-read plan/report/review-B context. Every configured check is named in merge_covers, so the only required run is merge_checks.verify:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Captured command output: `implementation/merge-52004f75-verify.log`. Terminal result: exit 0. Complete selftest reports 3670 pass / 0 fail; playback reports 5 pass / 0 fail and finishes in 37.00 s as its independent core lane. All core lanes complete successfully (rest-a finishes in 242.93 s). No comparison or retry was needed.

HEAD remains the applied top. The verification produced one untracked Python bytecode cache directory under the backlink scripts; it was absent at pass start and is removed before stamping the tested head.

Completion-owner inventory: `merge-flow/ISSUE.md` identifies the owner and seven other open leaves. This single-member batch cannot complete that owner, so no completion broadcast is expected unless the final command reports one.

`akrogon phase playback-to-core merged --slot B --check --attempt 52004f75-2962-48b4-bd60-838cc78a2aae` returned `ok`, accepting the tested top and Test-Change trailer validation. The generated bytecode cache was removed and `git status --short` was empty.

Final `merged` call with the same attempt exited 0 and printed `moved merged` and `deployed 349c15739585..1a9e863f6d84`. No restack was required. No issue/epic completion line was printed, so no broadcast was run.
