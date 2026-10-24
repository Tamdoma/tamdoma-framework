# Review B: body-h1-detector

Date: 2026-10-21. Phase: check.review. Verdict: ready.

Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`.
Reviewed head: `c9cca7442f625eedd8389541ee99ddbc44eb2198`.

## Findings

No Fixes, Nits or operator actions. The diff contains only the new detector and its new criterion test. No debate artifacts are expected on this debate-off leaf.

The exported interface and options match the locked design. The implementation uses markdown-it's heading tokens directly, preserves body-relative lines and inline content, and has no file access or extra imports. The installed parser's ATX and setext rules both populate `heading_open.map` and immediately emit the inline token, validating the non-null assertion and following-token access. The renderer's unchanged `createMarkdown` uses the same options and only changes rendering rules.

Both done-criteria have direct tests with independent expected results: positive ATX, setext, list and blockquote headings with lines and text, negative fenced and indented code, deeper headings and heading-free bodies, plus the import/file-access boundary. No test mocks the detector. New files only, so no existing expectation was changed or removed.

Opened `docs/reference-index.md` and `.claude/skills/dev-render-satellite/SKILL.md`. No documented behavior changed. Neither consumers nor AREA.md files change in this diff.

## Verification evidence

Read the retained logs through `akrogon log`:

- `check body-h1-test-red: 1 implementation/check-body-h1-test-red-1792617780952-2912310.log`: the planned command fails because the detector module is absent before implementation.
- `check body-h1-criteria: 0 implementation/check-body-h1-criteria-1792617865076-2921138.log`: the exact planned `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/body-h1.test.ts` passes all four tests, with eight assertions, on the reviewed head.
- `verify cheap: 0 implementation/check-cheap-1792617897240-2921228.log`: required checks passed on the reviewed head. Existing lint diagnostics are warnings and infos, not a failed check.
- `check review-b-diff: 0 implementation/check-review-b-diff-1792617934805-2979468.log`: inspected the whole diff, renderer documentation, test-file path rule and package scripts. The existing `test:render-satellite` directory command includes the new test and remains in `framework:verify:core`. No runner or configuration changes skip, filter or disable planned tests.
- `check review-b-parser-invariants: 0 implementation/check-review-b-parser-invariants-1792617967869-3025301.log`: inspected the installed markdown-it ATX and setext token creation rules.
- `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1792617962291-3016807.log`: confirmed the two added paths and clean code worktree.

The test was committed before the product implementation and was unchanged afterward. Its green proof runs after the latest product change. No proof-command correction occurred. Reused the current green evidence without rerunning checks because code, inputs and runner configuration have not changed. Early review navigation attempts used nonexistent local paths and were corrected by locating the installed parser bundle. Those were inspection-command failures, not failed configured checks or criterion proofs.

## Test-Change trailers

None in `a66a2ff9ec711419565eec9f9e3231fe7c995a12..HEAD`. Under `src/test-files.ts` in the installed akrogon repository, the new `test/body-h1.test.ts` matches the test-file rule, but it is newly added. No pre-existing test file changed, so no trailer is required.

## Disposition

Ready. Request merge through the phase command. No code edits or commits made during review.

## Merge attempt dc81427f-0478-4b83-9d9c-8ce0544daab9

Applied top and tested head: `c9cca7442f625eedd8389541ee99ddbc44eb2198`. Rebase target: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`. No conflicts or code changes.

The command handed over red run `ec154b80-bfb7-4748-8b7c-a65159a2e034`. Read `implementation/check-verify-1792618476984-3124756.log` through `akrogon log`. The configured failing command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failure: `hooks:selftest` test `print-plan builds the recorded research inputs before planning`, at `.claude/hooks/tests/satellite-live-replay-cases.test.ts:126`. Its scratch consumer's `bun install --frozen-lockfile` failed in `ffmpeg-static` with `Error: invalid block type`, `Z_DATA_ERROR`, HTTP status 200. The named test ran, with 4511 other selftests passing and one failure. The full verification exited 1.

Judgment: no plausible cause in this leaf's two added files. The failing test and installer are unchanged and neither imports the detector. Source trace and diff are retained in `check merge-b-cause: 0 implementation/check-merge-b-cause-1792618518882-3324663.log`, read back through `akrogon log`. The permitted unchanged-head retry is `akrogon verify --attempt dc81427f-0478-4b83-9d9c-8ce0544daab9`, run `0a959d9e-d887-4940-b25c-7e518d568ff6`.

Retry result: exit 0, `verify merge c9cca7442f625eedd8389541ee99ddbc44eb2198: green`. Retained passing log: `implementation/check-verify-1792618779145-3323085.log`, read through `akrogon log`. The original failed merge log is `implementation/check-verify-1792618476984-3124756.log`. Classify the initial download failure as inconsistent. No repair or known-red exception was needed.

`akrogon phase body-h1-detector merged --slot B --check --attempt dc81427f-0478-4b83-9d9c-8ce0544daab9` returned `ok`. HEAD remains the reviewed top and the worktree is clean. Read the completion owner's ISSUE.md and all four leaf briefs, retained in `check merge-b-owner-briefs: 0 implementation/check-merge-b-owner-briefs-1792618525534-3326600.log` and read back through `akrogon log`. No live actions, code edits or repair commits were needed.
