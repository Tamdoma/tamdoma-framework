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
