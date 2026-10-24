# Review B: selftest-in-core

Date: 2026-10-20. Phase: check.review. Verdict: **ready**.

Base: `e35f6169820f6421b188a07445d618750d15fcce`.
Reviewed head: `c45cdf6d02b6240f566c032684e1afb86ba1e1c4`.
Reviewed tree: `0d1be00de5c8942f05af033a7c5d470b9ffeb493`.

## Findings

No Fixes or Nits. No operator actions.

Read brief, design, plan, implementation report, skill and ponytail reference before reviewing the complete diff. Debate is off, so there are no B position/rebuttal artifacts. No peer review was read. The authoritative open tree contains one matching leaf. Worktree is clean.

## Criteria and live contracts

1. Selftest is one direct core member. The public wrapper runs cheap then core. Cheap's body, four rest lanes, selftest body and both guards are unchanged. Stage fixtures prove red cheap prevents core, reports core not_run, and red core preserves nonzero exit while the other members run.
2. Script membership changes only by moving selftest and deleting the composition alias. The closure-preservation and lane tests pass. Fixture repairs retain the old coverage assertions while moving generated files outside the checkout. Script-execution self-test retains its cases and stub checks. Timeout changes retain the tests and assertions, accommodating measured contention rather than removing checks or adding retries.
3. Read back the three base and nine head measurement logs through `akrogon log`. Base stage sums are 225.8, 219.4 and 222.4 seconds. Final-tree head sums are 207.1, 200.1 and 204.8 seconds. Medians are 222.4 versus 204.8 seconds, a 7.9% reduction. All three final-tree head runs are green. Recorded starting loads overlap and head includes the higher-load samples. Per-member tables are separate replica measurements, as planned, rather than timings extracted from each full run.
4. Head-only failures have traced sources: committed fixture report writes, transient coverage .tmp directories racing real checkout copies, and timeout bounds under parallel load. The retained reds and subsequent greens support the repairs. The emdash red occurs immediately after cache-response's three passing tests, before the next file. Its recorded error calls this a beforeEach/afterEach timeout, but cache-response has only an afterAll hook, which disposes its installed fixture. The repair changes that hook's bound. The source-based regression is a configuration pin, not an independent measurement of teardown duration. I additionally ran the current regression against pre-repair source files and repaired files, obtaining red then green with the same regression implementation.

The measured head `ef84ee1f2` and reviewed head have identical trees. The intervening commit only supplies a Test-Change trailer, so its presence does not invalidate the measurements or tests.

Grounding: opened docs/reference-index.md, hooks and skills AREA files, hooks README, testing guide, architecture verification section and both coverage INDEX pages. No documented behavior claim requires an edit. No AREA.md changed and no lesson was removed. No proof-command replacement or filtered planned test was found.

## Verification evidence

Paths below are relative to this leaf's implementation directory. Cited logs were read back using `akrogon log`.

- `check review-B-inventory: 0 implementation/check-review-B-inventory-1792490092205-3029274.log`: complete changed-file list and commit messages/trailers.
- `check review-B-log-summary: 0 implementation/check-review-B-log-summary-1792490145012-3032723.log`: read-back of base/head stage exits and diagnostic failures.
- `check review-B-log-tail: 0 implementation/check-review-B-log-tail-1792490145579-3033664.log`: fixture red/green reproduction logs, teardown regression iterations and configured cheap log.
- `check review-B-emdash-context: 0 implementation/check-review-B-emdash-context-1792490174092-3035472.log`: failing hook's file context.
- `check review-B-stage-shape: 0 implementation/check-review-B-stage-shape-1792490202018-3036875.log`: exact planned three-file stage proof after locked setup, 58 pass, 0 fail, 315 assertions.
- `check review-B-teardown-fail-first: 0 implementation/check-review-B-teardown-fail-first-1792490211914-3037792.log`: current regression against two pre-repair sources from 010807f07 yields two failures, against repaired sources yields two passes. Temporary copies were removed. This also resolves ambiguity from earlier parser revisions in A's diagnostic logs.
- `check review-B-final-tree: 0 implementation/check-review-B-final-tree-1792490223986-3038362.log`: clean checkout, unique leaf and identical measured/reviewed trees.
- `akrogon verify`: exit 0, reused receipt `3a2720b3-e0ab-406f-8aea-17a7458173a2`, tree `0d1be00de5c8942f05af033a7c5d470b9ffeb493`. Existing configured result: `check cheap: 0 implementation/check-cheap-1792489954860-3017929.log`.

Review-only inventory commands are not product checks. One docs lookup returned 2 because I guessed nonexistent README/fixtures paths. I located and read the actual INDEX pages and fixture-install helper afterward. One stdin-based log audit printed nothing because the runner does not forward script stdin, so I replaced it with an argument-based audit. Neither is used as passing test evidence.

## Test-Change trailers in base..HEAD

Judged using the installed akrogon src/test-files.ts rule. Every changed existing matched test file has a trailer. New test files require no trailer, although the final commit supplies one for teardown-timeout.test.ts. Sources and reasons are supported by the locked stage change or retained real parallel-run failures.

- e08797f32: `Test-Change: .claude/hooks/tests/verify-aliases.test.ts replaces the fast-alias pin with a selftest-direct-core-member/once-in-closure test, retargets stagedVerifyBody and lane closures to framework:verify:cheap, renames fixture stage fast->cheap, and drops framework:verify:fast from the pinned namespace`
- e08797f32: `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts retargets the public wrapper and destructive fixture to framework:verify:cheap, replaces the fast-body pin with a cheap-runner pin, and drops framework:verify:fast from the names-exist list`
- e08797f32: `Test-Change: .claude/hooks/tests/playback-lane.test.ts swaps framework:verify:fast for framework:verify:cheap in the lanes the playback proof must stay out of`
- 010807f07: `Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts adds a runtime case proving the script-execution gate self-test leaves no .script-execution-report.json files under the committed fixture tree; reproduces the head-1 checkout-guard red (real source: verify-script-execution.js --self-test writes reportPath under __dirname fixtures)`
- c1db7b3c9: `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts gains an explicit 60_000 afterAll timeout on fixture dispose`
- c1db7b3c9: `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts gains an explicit 60_000 afterAll timeout on mf/siteFx dispose`
- 8b1249b15: `Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts adds a runtime case copying .claude/skills/_shared/libraries while the two coverage fixture drivers run; reproduces the head-6 ENOENT in client-voice-spine's landing-chain cpSync (real source: both drivers create/delete .tmp under committed fixture dirs)`
- ef84ee1f2: `Test-Change: .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts runs every fixture assertion on a temp copy; writes unchanged in shape`
- ef84ee1f2: `Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts raises the print-plan timeout to 300_000 for core-parallel load; no expectation changed`
- c45cdf6d0: `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts new fail-first repro file for the unnamed hook timeout; pins explicit afterAll timeouts on emdash-kit fixture disposers (real source: bun default ~5s hook timeout fired on copyfile fixture teardown under parallel core load)`

The line beginning “New teardown-timeout.test.ts” after 010807f07's scratch-root trailer is ordinary commit-body text, not a separate trailer. No existing test expectation was removed without the stage decision or observed failure as its source.

## Limits

Three green runs establish the requested measurements, not a general flake-rate guarantee. Post-landing observation of the next three merges remains the door's responsibility under the design.
