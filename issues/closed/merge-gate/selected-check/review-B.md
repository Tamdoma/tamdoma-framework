# Review B: selected-check

Date: 2026-10-10
Phase: check.review, initial blind review
Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188`
Reviewed head: `581ebe6172af541bf0764c5adecc26e70c0b5227`
Verdict: `fix`

## Findings

### F1 — Required selector failure-proof evidence is missing

Source and requirement: design.md's Standing design requires a bug fix to show its test red before and green after, and new behavior to show one deliberate break turning its test red. The real changed behavior is the `bun run test:changed` CLI's empty/excluded selection, cause output and core-alias dispatch. These are the leaf's brief criteria 1–3 and plan D2–D5.

The implementation report records only the selector suite's passing result. It records fail-first evidence for the separate video repair, but none for the selector. The implementation evidence directory contains selftest, core-run and related investigation logs, with no recorded selector red-before or deliberate-break run. Both selector tests and implementation landed together in `44298cb28`, which alone establishes no failing run.

Consequence today: the promised verification that the new tests reject the old selector behavior and broken alias dispatch cannot be reviewed. A passing suite alone does not supply the design's required proof. This is a material verification gap, not a request for extra coverage or a code-defect claim.

Required repair: record the existing failure-proof evidence if it was captured. Otherwise demonstrate the empty/excluded regression against the pre-fix selector and one deliberate break of new behavior at the real CLI boundary, record commands, revisions/changes, terminal results and restoration, then show the unchanged final selector tests passing. Update implementation/report.md with the evidence. Preserve existing assertions except the already authorized empty-set change. No selector refactor is requested.

## Verification

- Read brief.md, plan.md, design.md, implementation/report.md and implementation/brief-1.md before the diff. No debate artifacts exist on this `debate: no` leaf. No peer review was read or requested.
- Reviewed the entire three-file diff, ownership resolution, changed-path collection, package verify graph, CLI dispatch and project-local video binary resolution. The video repair is authorized by brief (B), and the existing C8 test supplies a real missing-dependency boundary with recorded red-before and green-after evidence.
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` completed successfully before the dependency-using proof.
- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: exit 0, 13 pass, 0 fail, 72 assertions. Tests cover owned plus always selection, dirty/untracked paths, exclusions, unowned registrations, alias dispatch, failure propagation and live-package ownership.
- `bun run hooks:typecheck`: exit 0.
- Concern rerun: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && bun run hooks:selftest`: exit 0, 3491 pass, 0 fail, 22933 assertions, 276.57s. Log: `/tmp/akrogon-1000/selected-check-8ce23791dd00/review-B-selftest.log`. The executed package script is `bun test --isolate ./.claude/hooks/tests`, using the project-pinned Bun. This resolves the report's red required selftest for the reviewed head. No new red check occurred, so no reviewer base comparison was needed.
- Existing implementation logs confirm select-all used the core alias with all three changed files, exit 1 and wall time 468s. The report's owned-folder run records 19 of 141 scripts and wall time 6.3s. Criterion 5 asks for recorded runs with wall time. The select-all exit remains disclosed as a constituent-suite failure, not a green core result.
- Existing parity/contracts evidence is reported green. No concern justified repeating those checks. No merge_checks command was run.
- `git diff --check <base>...HEAD`: exit 0. Final worktree status is clean. No code changes or commits were made during review.

## Documentation and scope

Opened docs/reference-index.md, .claude/workflow/AREA.md, .claude/skills/AREA.md, and the local-business website blueprint's video-intake instructions. No documented behavior changed. No AREA.md is changed or deleted in this diff. The blueprint's project-ffmpeg instructions remain consistent with the repair. The config door step and framework verify scripts remain untouched as required.

## Test-Change trailers

`44298cb28ee32b43f2fa9c79906e8b8e61b8c34c`:

`Test-Change: .claude/workflow/scripts/run-test-changed.test.ts added cases for empty/excluded selection, alias select-all, real-scripts ownership; updated empty-set expectation to nothing-selected per brief criterion 5a; no other existing expectation changed`

The path matches the installed akrogon `src/test-files.ts` rule. The cited source is implementation/brief-1.md criterion 5a, also supported by the leaf brief criterion 2 and plan D5. The old empty-set assertion contradicts the requested behavior. Other existing expectations remain intact. The video repair changes no existing test file and needs no trailer.

## Operator actions

None.

## Nits

None retained.

## check.repair — 2026-10-10

F1 repaired. Read both initial reviews for head `581ebe6172af541bf0764c5adecc26e70c0b5227`; A has no Fixes and B's F1 is the only repair item. Added the missing evidence to implementation/report.md and preserved the proof logs in implementation/check-repair-B/. No code or assertion change was necessary, so no repair commit was created.

- Before: the report had only passing selector results. Ran the final-head tests against the base selector in a temporary detached checkout: `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` exited 1, 8 pass and 5 fail. The empty, excluded-only and mixed CLI cases reject the pre-fix behavior (`selector-before.log`).
- Deliberate break: replaced the core alias spawn with sequential selected-leaf execution in that temporary checkout. `bun test ./.claude/workflow/scripts/run-test-changed.test.ts -t 'select-all runs the framework:verify:core alias'` exited 1, 1 fail, because the actual CLI ran `test:all` and emitted `all-leaf-ran` (`selector-broken-alias.log`). This catches broken dispatch even when the printed alias claim stays intact.
- After: restored the selector from the reviewed head. The temporary checkout's diff was empty, its full selector tests passed 13/13 (`selector-restored.log`), and final worktree tests passed 13/13 (`selector-final.log`). Removed the temporary worktree and all temporary proof helpers after preserving evidence.
- Done-criteria 1–4: final selector suite passes the real CLI boundary cases and the live-package ownership test. Criterion 5: the unchanged code head retains the recorded select-all run (468s) and owned-folder run (6.3s). No new production edit invalidated those runs.
- Every configured check ran successfully after repair, including its configured `flock ... bun install --frozen-lockfile` prerequisite. Commands: `bun run hooks:parity` (23 pass), `bun run contracts:verify` (`contracts: ok`), `bun run hooks:parity && bun run contracts:verify` (test), `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (test_changed), and `bun run hooks:selftest` (3491 pass, 0 fail, 231.77s). All exited 0, with the full base SHA exported. Logs: implementation/check-repair-B/{parity,contracts,test,test_changed,selftest}.log. No merge_checks command ran.
- Cleanup restored only the tracked fixture file deleted by the selftest's batch-scripts.test.ts cleanup. Final `git status --short` is empty, `git diff --check` exits 0, and HEAD remains the reviewed SHA.

No Fix remains, no item is handed to A, no operator action is open, and no Nit is retained. Repair outcome: ready for merge.

## Solo merge — 2026-10-10

Attempt: `4acfe8e9-8cae-40cd-b42a-f042077420b3`.
Rebase target and refreshed AKROGON_BASE: `279180f213b6dbc46d3f8a6a0244da05ec670098`.
Prior reviewed head: `581ebe6172af541bf0764c5adecc26e70c0b5227`.
Resolved head: `1c45d4bb0a6a8b9dc61742eb08ff5c9db3872248`.

Fetched origin and rebased onto origin/main. The only conflict was the equivalent project-local video binary repair: main uses `require_(path.join(PROJECT_ROOT, 'node_modules', pkg))`, which cannot resolve a missing package from an ancestor checkout. Kept main's direct local import, preserving both sides' project-local requirement without adding the leaf's redundant resolution guard. The redundant video commit became empty and rebase completed. Selector code and tests are unchanged by the rebase.

`git range-diff 5cb74c3c6002f12a5d463e5728dd5763cd828188..581ebe6172af541bf0764c5adecc26e70c0b5227 origin/main..HEAD`:

```text
1:  44298cb28 = 1:  1c45d4bb0 test:changed: exclude non-change paths, alias select-all, print causes
2:  581ebe617 < -:  --------- fix(video-intake): pin ffmpeg/ffprobe resolution to this checkout's node_modules
```

Ran the installed lessons.ts re-removal helper: `none`. No retirement commit needed. All configured checks are covered by merge_covers, so the sole required merge command is the configured locked installation followed by `bun run framework:verify`.

Merge verification completed successfully at resolved head `1c45d4bb0a6a8b9dc61742eb08ff5c9db3872248`, base `279180f213b6dbc46d3f8a6a0244da05ec670098`. Exact configured command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`, with the refreshed AKROGON_BASE exported. Exit 0; fast lane passed, both core rest lanes passed, deployment suite passed 352 tests, and core completed in 463.77s. Full log: implementation/merge-4acfe8e9/verify.log. No advisory commands are configured. Restored the two tracked generated test files (context-loading-coverage.md and test-bsf-scripts-batch/SKILL.md) and removed the one generated Python cache; final worktree status and `git diff --check` are clean. No code changed after verification.

`akrogon phase selected-check merged --slot B --check --attempt 4acfe8e9-8cae-40cd-b42a-f042077420b3` returned `ok`. Gathered all seven merge-gate leaf briefs, then the corresponding `merged` call returned `moved merged`, exit 0. No issue complete or epic complete line was printed, so no broadcast was due.
