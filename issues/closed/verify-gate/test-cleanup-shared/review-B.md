# Review B: test-cleanup-shared

Date: 2026-10-03
Phase: check.review (initial, blind)
Base: `23fe386316be7f45e4d79e3eb171c936653a109c`
Reviewed head: `7288560cd87028949485f2a259e6762afca05094`
Verdict: **fix**

Read brief, design, plan with implementation notes, report and verdict fragments. Debate is disabled, so no positions/rebuttal artifacts are expected. Reviewed all 26 changed files. No peer review was read. Worktree was clean before and after verification.

## F1 — Cleanup erases the halt-path log assertion

Fix: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts:105-106` removes `.tmp` in the body’s `finally` before the caller at lines 50-57 checks `!existsSync(logPath)`. Every expected halt now passes that absence assertion regardless of whether the coverage runner wrote the forbidden file.

Real source: `bun run validators:verify-render-coverage-fixtures`, retained in the full verify chain, invokes the existing `halt-missing-page-map` and `halt-missing-src-data` fixtures through the real `runCoverage` boundary. Missing page maps and missing source data are documented HALT inputs. The library’s unchanged `INDEX.md:13` says the runner never writes `outputs.log_path`, which belongs to the skill run. The old fixture checked that guarantee before removing its output directory.

Consequence today: this retained test no longer checks the forbidden-write contract on either halt path. A regression overwriting the skill-owned log before throwing the expected halt is accepted by the merge gate. This contradicts the keep verdict and the plan’s preservation of real guarantees. The new collect-all proof does not catch this because it asserts only failing case names and non-zero exit.

Evidence: isolated copies of the base and head fixture runners used the SAME existing `halt-missing-page-map` fixture and real coverage implementation. A seeded wrapper wrote `logPath` when the real coverage call threw, then rethrew the same exception. No repository implementation or fixture was edited.

- Base runner: exit 1, `FAIL .../halt-missing-page-map - halt MISSING_PAGE_MAP: .../.page-map.json is absent or unreadable`.
- Head runner: exit 0, `PASS .../halt-missing-page-map`.
- Unmodified head: `bun run validators:verify-render-coverage-fixtures` exits 0, all nine cases pass.

Logs: `/tmp/akrogon-1000/test-cleanup-shared-5412f8736a6a/review-B-render-rjc56406/base.log` and `head.log`. Temporary runner copies and fixture copies were removed. This is a deliberate regression probe, not a red-on-base baseline check.

Repair: check halt output invariants before cleanup, with cleanup in an outer `finally` that still runs on every result. Add a regression proof that the retained halt case rejects a forbidden log write.

## N1 — Replacement still couples to prose and checks little meaning

Nit: `integrations/tests/lens-verify-closures.test.ts:196-198` requires the literal prefix `Resolved in Lens` plus five characters. It would accept swapped explanations while rejecting a harmless alternative such as “Lens reports this annotation resolved”. `integrations/lens/README.md:195` describes four different meanings, and the report calls this a semantics check. The key inventory proof is valid, but the regex establishes neither the four distinctions nor wording independence.

Deferred because current output is correct, no actual consumer requiring alternative wording was found, and the seeded key deletion does turn the replacement red. Promote to Fix if an intended wording change fails this check or a real incorrect audit explanation escapes all retained proof. Prefer assertions on contract meaning when revisiting it.

## Verification

- `bun test ./.claude/skills/_shared/libraries/*/scripts/collect-all.test.ts ./integrations/tests/verify.test.ts ./integrations/tests/lens-verify-closures.test.ts`: exit 0, 17 pass, 0 fail, 63 assertions. Covers all ten changed runners’ two-failure proofs and the Lens replacement.
- `node --test .claude/browser-core/tests/unit/stop-command.test.mjs .claude/browser-core/tests/unit/cdp-core-cli.test.mjs`: exit 0, eight pass, zero fail.
- `bun run validators:verify-render-coverage-fixtures`: exit 0, nine pass. F1’s seeded break escapes it.
- Accepted implementation evidence for the standalone owned-script sweep, full browser-core suite, contracts/parity/selftest and unchanged checks aliases. The final citation-only commit changes no executable files, so these runs remain applicable. No merge_checks run during review.
- No changed AREA.md files, so no changed-area pointer listing is required. Opened the unchanged integration contract, add-integration guide, browser test README and render coverage INDEX. Test invocation documentation matches the widened integrations glob. No documented production behavior changed.
- No operator action or credentials are required. No live external mutation performed.

## Test-Change trailers

`23fe386316be7f45e4d79e3eb171c936653a109c..HEAD` contains four trailers, all in `7288560cd87028949485f2a259e6762afca05094`:

1. `Test-Change: .claude/browser-core/tests/integration/wheel-scroll.test.mjs U4: long-TMPDIR socket EINVAL — fake daemon runtime dir shortened via BROWSER_CORE_RUNTIME_DIR`
2. `Test-Change: .claude/browser-core/tests/unit/cdp-core-cli.test.mjs U4: same socket-path brittleness fix`
3. `Test-Change: .claude/browser-core/tests/unit/stop-command.test.mjs U4: same socket-path brittleness fix`
4. `Test-Change: integrations/tests/lens-verify-closures.test.ts U3: merge-replace byte-exact PARTITION_MEANING pin with semantics check (no byte-exact consumer)`

Compared with `/home/ivan/Work/infra/akrogon/src/test-files.ts`: these are the four changed existing matched test files. The socket changes preserve assertions and exercise the documented runtime-directory override. The U3/U4 report traces long akrogon TMPDIR to the Unix socket length limit, and the changed unit tests pass here. The wheel trailer loosely says “fake daemon”, while this file launches real Chromium, but its path-length source and repair remain accurate. The Lens citation refers to brief Q2 and the documented human-facing audit meaning, with seeded key-deletion failure and restored pass. N1 qualifies its semantics claim. No old fixture or assertion elsewhere was removed without a source.


## check.repair — 2026-10-03

Reviewed both seats' findings for `7288560cd87028949485f2a259e6762afca05094`. A recorded no Fixes. Repaired B F1. No Handed to A items or operator actions remain. Nits remain deferred.

Commits:

- `8a659a94e` adds `render-paragraph-coverage/scripts/halt-log.test.ts`. The test invokes the real fixture runner in a subprocess with the existing `halt-missing-page-map` fixture. It wraps the real coverage dependency to write the forbidden log immediately before rethrowing the real typed halt. The runner itself is not mocked. Before the repair: exit 1, `0 pass / 1 fail`, because `expect(result.exitCode).not.toBe(0)` received 0.
- `18a34504b` moves cleanup to the outer fixture `finally`, after both normal-result and halt-result output checks. It removes the redundant inner cleanups, preserving cleanup for success, expected halt, unexpected exception and page-map-writer failure. After repair: the new regression and the existing collect-all test pass (`2 pass / 0 fail`, six assertions).

Required verification completed on repaired head `18a34504b`:

- Criterion 1: all 24 standalone script commands from the implementation's owned-script sweep exited 0. Scripts: contracts:verify, skills:scan, sections:scan, validators:rule-consistency, validators:verify-fixtures, validators:verify-mockup-coverage-fixtures, validators:verify-render-coverage-fixtures, validators:verify-image-slot-coverage-fixtures, validators:verify-repo-paths-fixtures, validators:verify-motion-vocabulary-fixtures, validators:verify-secret-env, validators:verify-secret-env-index, test:font-inputs, test:sanctions-register, test:satellite-network-blueprint, test:ahrefs-client, test:redirect-continuity, integrations:verify, test:integrations, test:migrate-deploy-workers:typecheck, ahrefs:typecheck, fingerprint:typecheck, lint, skills:typecheck. `(cd .claude/browser-core && npm test)` exited 0: 187 pass, zero fail, two fixture-dependent skips.
- Criterion 2: temporarily renamed the real `PARTITION_MEANING.resolvedWithoutSuppliedProof` key and ran `bun test ./integrations/tests/lens-verify-closures.test.ts`: exit 1, six pass and one fail at the replacement key inventory assertion. Restored the exact original bytes in `finally`, then reran: exit 0, seven pass. This repeats the actual replacement's seeded-break proof. Existing advisory classifications do not change execution or remove checks in this leaf.
- Criterion 3 plus F1: `bun test ./.claude/skills/_shared/libraries/*/scripts/collect-all.test.ts ./integrations/tests/verify.test.ts ./.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/halt-log.test.ts` exited 0: 11 pass, zero fail, 35 assertions across nine files.
- Criterion 4 and every configured checks command: parity, contracts, test, test_changed and selftest each exited 0. `test_changed` ran with `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`. No merge_checks were run.

Sweep/check logs: `/tmp/akrogon-1000/test-cleanup-shared-5412f8736a6a/repair-B-checks-v24mxzm9/` (one log per named script/check, plus `browser-core.log` and `criterion-3.log`). Seeded Lens output: missing original key and unexpected `seededRemovedMeaning`, then restored seven-pass result. No repository fixture, seeded source mutation or generated preload helper remains. Worktree is clean. Neither repair commit changes an existing file matched by `src/test-files.ts`, so no Test-Change trailer is required.


## merge — 2026-10-03

Prior reviewed/repaired head: `18a34504baf5cfdefca51a7071815abb6cfe396a`.
Fetched `origin` and rebased onto `origin/main` at `bd0189e1badeeace153d2836f6d8c5687e0c25eb` with no conflicts.
Rebased head: `85ffb8cc32f7d49bd76f1a3049e81ee24e813023`.
Post-rebase `akrogon config` reports `AKROGON_BASE=bd0189e1badeeace153d2836f6d8c5687e0c25eb`.
All configured checks followed by `bun run framework:verify` are running on that head. Logs: `/tmp/akrogon-1000/test-cleanup-shared-5412f8736a6a/merge-B-checks-50yhts12/`.

B N1's reusable mechanism was appended to the registered checkout's `learnings/LESSONS.md` with history `learnings/history/2026-10-03-prefix-regex-does-not-prove-meaning.md`. Those two files are left for the operator to commit, outside this worktree's merge commits.


Merge verification result: all five configured checks (`parity`, `contracts`, `test`, `test_changed`, `selftest`) exited 0 on `85ffb8cc32f7d49bd76f1a3049e81ee24e813023`. `bun run framework:verify` also exited 0, with `framework:verify:core` completing in 890.21 seconds. Navigation e2e passed in 354.89 seconds. The satellite audit's Lighthouse warning output did not cause a test or command failure. Root-state guard remained satisfied, and the worktree is clean. No advisory commands are configured.


Pre-push `akrogon phase test-cleanup-shared merged --slot B --check`: exit 0, `ok`.
`git push origin HEAD:main`: exit 0, confirmed fast-forward `bd0189e1b..85ffb8cc3 HEAD -> main`.
Completion-owner context gathered before the phase command: all nine leaf briefs under `issues/open/verify-gate/`.
