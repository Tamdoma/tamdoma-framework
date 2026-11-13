# Review B: library-tests-wired

Date: 2026-11-13
Phase: check.review, initial blind review
Base: `d610227a895d9900062924e6b5207483e187cf5f`
Reviewed head: `171c6733aa10be3c27f9fdb56a074cf6a66bddf7`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed the whole three-file diff against the brief, design, plan and implementation report. No code changed or committed during this review. The peer's review was not read.

## Criteria and evidence

All log paths below are relative to this leaf's `implementation/`. Each cited log was read through `akrogon log`; exits were cross-checked against this leaf's `issues/timings.jsonl` entries.

| Criterion | Evidence | Judgment |
| --- | --- | --- |
| C1: wire all 11 files and propagate an assertion failure | `check c1-green: 0 check-c1-green-1794526856397-136590.log`: 271 pass, 0 fail, 23 files. Output names all 11 added library files and the 12 audit test files. `check c1-red: 1 check-c1-red-1794527143188-389705.log`: the planted assertion in `build-record.test.ts` fails, 270 pass/1 fail, script exits 1. | Pass. Named `./` operands enter the existing isolated Bun invocation; the fixture runner and its `&&` remain first. No existing operand or flag was removed. |
| C2: exactly one script per library file; coverage guard green | `check guard-c2-red-before: 1 check-guard-c2-red-before-1794526491378-110637.log`: new case identifies exactly the 11 unwired files. `check c2-guard-newbase: 0 check-c2-guard-newbase-1794527227785-583700.log`: 30 pass/0 fail with the refreshed base. | Pass. The new case reuses `expandScriptFiles` over every package script and derives its file list from the live directory. Existing orphan/unwired and duplicate-run checks remain intact. The five already-wired files keep their existing scripts. |
| C3: foreign churn does not fail owned-runtime cleanup checks | `check churn-red-before2: 1 check-churn-red-before2-1794526459037-103130.log`: old test fails solely on six foreign churn paths. `check runtime-churn-green: 0 check-runtime-churn-green-1794526524840-110636.log`: all five runtime tests pass beside the recorded churn setup. | Pass. The three machine-wide snapshots are removed. Attribution uses the child's returned paths, isolated TMPDIR, and isolated runtime registry. |
| C3: own leaks and wrong mint location still fail | `check break-close-leak: 1 check-break-close-leak-1794526538791-134236.log`; `check break-refuse-leak: 1 check-break-refuse-leak-1794526545736-134928.log`; `check break-throw-leak: 1 check-break-throw-leak-1794526552924-135135.log`; `check break-tmp-mint: 1 check-break-tmp-mint-1794526559388-135759.log`. | Pass. Deliberate breaks fail respectively on the surviving close link, two own-TMPDIR directories after refusal, the surviving post-throw link, and `real dir escaped TMPDIR`. The real-directory assertions remain present as well. |

The initial `churn-red-before` missing-dependency run is not fail-before evidence. Its next run passed without reproducing the race. The later `churn-red-before2` run supplies the actual failure, and the report records the longer-lived concurrent churn setup. These earlier attempts do not replace any green criterion proof.

## Verification and proof currency

`akrogon verify` receipt `fa3addf0-8aa3-4883-85d7-c826d7c6e3d5` records the reviewed head and base, completed status 0, and `verify leaf 171c6733aa10be3c27f9fdb56a074cf6a66bddf7: green`. Its configured cheap check is `check-cheap-1794527254611-584745.log`, exit 0, read back through `akrogon log`.

No required check is red, skipped or disabled. No known-red disposition is needed. Full merge verification has not been run by this review seat.

The implementation's proof commands exercise the planned boundaries. Increasing the churn's concurrency/hold time preserves the same test cases and observable result, with both the old-file red and edited-file green recorded. It does not substitute a smaller case set for the planned full-file green run.

Verified that the three changed files are byte-identical between prior head `49955e480b` and reviewed head. The refresh delta `b0af639281..d610227a89` changes redirect documents, scripts, schemas and fixtures, not the audit/library proof inputs, helpers, runner configuration or lockfile. Carrying C1/C3 evidence across that refresh is justified. C2 was rerun with the new base. The stored red outputs show the current changed assertions and line numbers, and the subsequent full script green run exercises the edited runtime file. No added case relies on a run from before its addition.

No new verification run was needed in review: existing evidence covers the unchanged reviewed implementation and no specific concern required a rerun.

## Test-Change trailers

Inspected `git log d610227a895d9900062924e6b5207483e187cf5f..HEAD` both as complete messages and with Git's parsed `Test-Change` trailers. Both modified test files match `src/test-files.ts` in akrogon.

| Commit | Parsed trailer | Source judgment |
| --- | --- | --- |
| `90ace7eabc0f26bbb05cc48f865ad9a672f57ef7` | `.claude/hooks/tests/verify-aliases.test.ts library-tests-wired criterion 2: add the case counting covering package.json scripts per top-level shared-libraries test file; intentionally red until test:audit-satellite-network names the 11 unwired files.` | Valid. Criterion 2 requires exactly one script per file. This adds a case without changing an existing expectation. |
| `171c6733aa10be3c27f9fdb56a074cf6a66bddf7` | `.claude/skills/_shared/libraries/page-measure-runtime.test.ts library-tests-wired criterion 3: replace the three machine-wide /tmp reads with own-child surfaces — the child's reported link/real paths after close, the child's own TMPDIR after an XDG refusal, and the tamdoma-browser-dirs registry the child's launches append.` | Valid. Criterion 3 explicitly requires this replacement; the recorded old-file churn failure demonstrates the false expectation. |
| `171c6733aa10be3c27f9fdb56a074cf6a66bddf7` | `.claude/hooks/tests/verify-aliases.test.ts library-tests-wired criterion 2: add the case counting covering package.json scripts per top-level shared-libraries test file; intentionally red until test:audit-satellite-network names the 11 unwired files.` | Valid, same criterion-2 source. |

The earlier commit message also contains the runtime citation above, separated from its final trailer block by a blank line. Git does not parse it as a trailer there. The later commit supplies both parsed citations after the test changes, which satisfies the existing citation contract. No test is deleted, filtered or disabled.

## Live contracts, docs and scope

Traced `mintBrowserRuntime`, `browserEnvTags`/runtime registration, the post-mint throw path, and `closeBrowser`. The child's TMPDIR is unique, so its registry cannot collect another test's runtimes. The refused-launch mint remains after the XDG validation in production. The successful-launch test retains its explicit TMPDIR, socket-path and link/real cleanup assertions.

Read `docs/reference-index.md`, the hooks and skills area entry points, `.claude/guides/testing.md`, and the audit skill's validation checklist. No documented behavior changed. The audit checklist still names the same script; its existing checks remain included. No `AREA.md` is changed or deleted. The plan records the suite cost using the available Bun test durations because this direct invocation emits no per-script `Done in` lines.

The guard addition is the smallest existing boundary proving criterion 2, as recorded in plan D4. The diff leaves production code, other library test wiring, and the design's excluded concurrency checks untouched.

`grants: []`, no covered operation launched, no paid activity, and no abandoned capture pair found. Existing check-log entries match the recorded completed runs. No reusable Nit remains to record as a lesson.

## Merge attempt 81b6b6da-fd7a-424d-8cde-f57bc5e22cfe (2026-11-13)

The command applied the rebase onto `0345a2e6e9ca1f363397906106c60405b23dcc4b`; prior reviewed head was `171c6733aa10be3c27f9fdb56a074cf6a66bddf7`, and applied/tested top is `204fa70b68a87442aad5eba7feebf0bd8c0c0f83`. Worktree is clean. `git range-diff d610227a895d9900062924e6b5207483e187cf5f..171c6733aa10be3c27f9fdb56a074cf6a66bddf7 0345a2e6e9ca1f363397906106c60405b23dcc4b..204fa70b68a87442aad5eba7feebf0bd8c0c0f83` marks both commits unchanged (`=`). No conflict resolution or code repair was needed.

Automatic verify run `f456487b-c293-437b-8ebd-b77794a10f9f` failed on this top. Configured failing command, exactly invoked: `bun run framework:verify`. Kept result: `verify verify: 1 implementation/check-verify-1794533793214-3691597.log`, read through `akrogon log`.

Failing output: `hooks:selftest | (fail) handoff-schema-write-destination > (unnamed) [33543.25ms]`, followed by `a beforeEach/afterEach hook timed out for this test.` The runner completed its own summary: 5108 pass, 2 skip, 1 fail across 337 files; core exited 1. The wired audit/library suite passed. Other printed fixture failures were expected negative cases with passing parent self-tests.

The diff changes only the library operands, runtime leak assertions and exactly-one guard case. It changes neither the failed handoff test nor its setup/callers; no functional causal path from those changes to this setup timeout was found. This is a completed runner verdict, not a killed or incomplete check. Taking the required single unchanged-head retry through `akrogon verify --attempt 81b6b6da-fd7a-424d-8cde-f57bc5e22cfe` before a known-red judgment or repair handoff.

Retry run `42266bf7-66e3-480f-a961-a2429ed872af` completed green on the identical top and tree (`30940e6bc3f990b8a93fee2009cae89fc20101d4`): `verify verify: 0 implementation/check-verify-1794534418095-4010417.log`; `verify merge 204fa70b68a87442aad5eba7feebf0bd8c0c0f83: green`. Read the kept log through `akrogon log`. The hook suite completed 5117 tests with zero failures, including the formerly timed-out handoff group. The audit/library suite completed 298 tests across 24 files with zero failures, including the runtime checks. Disposition: **inconsistent**, with the original red and this green as the two logs. No known-red cover, repair, or test expectation change is needed.

Merge-cost duty: the retry's slowest scripts/lanes were rest-b 515.50 s, audit-satellite-network 349.22 s, factory-update 348.45 s, rest-c 334.01 s, satellite-network 308.58 s, rest-d 295.45 s, rest-a 242.32 s, emdash-kit 180.28 s, cf-workers-deploy 155.62 s, hooks:selftest 133.03 s (same kept retry log). The newly enlarged audit lane costs 349.22 s under the full parallel run; its direct Bun test segment is 195.73 s. These are different scopes from the plan's standalone run and are not attributed solely to this leaf. `akrogon flaky` now records `handoff-schema-write-destination > (unnamed)` at count 2, latest `2026-11-13T01:46:58.493Z`; it was already present at count 1 before this retry. No runtime-library flip appeared.

Read the completion owner's `issues/open/library-tests/ISSUE.md` and its sole leaf brief. Completion covers the 11 shared library files entering merge verification and own-child runtime leak checks tolerating foreign `/tmp` activity.

The first `merged --check --attempt 81b6b6da-fd7a-424d-8cde-f57bc5e22cfe` refused the frozen `package.json` path for a missing citation. The rebase retained main's addition of `purchase-domains.test.ts` to its separate domain-purchase script, changing the package blob since the frozen record. Added empty commit `d7927a6b0fcf4c8316ee32dfaa1774d398ce7d1c` with a final `Test-Change: package.json` trailer citing criterion 1 and retention of main's script additions. Its tree is still `30940e6bc3f990b8a93fee2009cae89fc20101d4`; no product or test content changed. Rerunning verify and the gate on this metadata-only head.

Verification reused receipt `42266bf7-66e3-480f-a961-a2429ed872af` for the identical tree. The subsequent `akrogon phase library-tests-wired merged --slot B --check --attempt 81b6b6da-fd7a-424d-8cde-f57bc5e22cfe` returned `ok`, recording the tested head `d7927a6b0fcf4c8316ee32dfaa1774d398ce7d1c`. Proceeding to the command-owned fast-forward push and completion move.
