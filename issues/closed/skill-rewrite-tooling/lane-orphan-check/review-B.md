# Review B: lane-orphan-check

Verdict: **nits**. No blocking Fix or operator action.

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`
Reviewed head: `d87137bd2fc12512e3b7fe33220b2785f336521a`
Worktree was clean before and after review. No code edits or commits during this pass.

## Scope and acceptance

The diff changes only the scanner and its existing test file. The new finding kind is blocking through the existing classification/exit path. Recognised directive windows retain their previous paragraph/list/table limits. Unfenced sentence enumeration runs independently of verb recognition. Exported rows preserve source order, root-relative files, literal trimmed args and unknown-target orphan rows. Known skill names are discovered without reading every skill's subroutines. No new dependency or unrelated feature.

Read the locked brief/design, synthesized plan, implementation report, own positions-B/rebuttal-B, ponytail guidance and the unchanged `skill-shape-contract.md#cross-skill-lane-annotation`. Reviewed the whole base-to-head diff and callers. No AREA.md changed. The contract's omission of the new orphan obligation is the limitation explicitly excluded by plan D9, not a new false claim requiring an edit here.

## Verification

- Criterion 1: independently copied the four real lane-carrier SKILL.md files and their two real targets into an isolated temporary root, changing only each carrier's `Invoke` to `Call`. `scanRepo` produced four `cross_skill_lane_orphan` findings at the live carrier line numbers (38, 36, 33, 38). The actual scanner CLI with `--root <fixture> --json` exited 1. All fixture files were removed in `finally`.
- Criterion 2: parsed `implementation/scan-before.json` and `scan-after.json`, removed only elapsed_ms, and compared the remaining reports. Equal: 92 skills and zero entries in all five finding/error arrays. The current targeted tests also run the live function and JSON/human CLI checks successfully.
- Criterion 3: the same transformed real carriers returned orphan rows with correct targets and args: `with action \`stage_1\`.`, `with action \`stage_2\`.`, `with action \`abort\`.`, and `for the active network when the status surface is stale.` T57 separately covers recognised stage_1/stage_2 and reworded stage_1, including all five exported fields and row order. T58 covers cell isolation, T59 fences and T60 empty inventory.
- Independently reran `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` for the recovery-boundary concern: **68 pass, 0 fail**, exit 0.
- Accepted implementation report evidence for fail-before/pass-after (8 fail before, 68 pass after), the deliberate export break (T57 red when orphan rows were skipped), hooks:parity (17 pass), contracts:verify (ok), hooks:selftest (2181 pass), and hooks:typecheck (clean). No code changed and no concern implicated those completed broader checks, so they were not repeated.

## Nit N1: pipe boundary applied to non-table recovery

At `.claude/hooks/scripts/scan-skill-shape.ts:668`, `laneCandidateCovers` searches for an unescaped pipe without checking the candidate line's form. Table-cell bounds should apply only to a table row under plan D5 and the live adjacency contract.

Handcrafted reproduction: a paragraph `Call \`admin-satellite-network-decommission\` with action \`stage_1\` | continue. <canonical sentence>` returns an orphan row with empty target and args, although its candidate's paragraph window reaches the sentence. The orphan finding still blocks, so validation does not silently pass.

Deferred because this probe alone does not establish a realistic source. None of the four current calls has a pipe between target and sentence, the required action/verb scenarios pass, and orphan attribution is explicitly best-effort. Promote to a Fix if real skill content, a recorded rewrite or a consuming integration demonstrates this shape and loses target/argument identity. The narrow fix would gate the pipe bound on table form, with a regression based on that source.

## Test-Change trailers

Only one trailer exists in the reviewed range, in `d87137bd2fc12512e3b7fe33220b2785f336521a`:

> Test-Change: .claude/hooks/tests/scan-skill-shape.test.ts added T52-T60 (orphan findings and crossSkillCalls rows) and rewrote T34 under leaf-brief criterion 1 (the standalone unfenced lane sentence is now a blocking orphan); other expectations unchanged.

The path matches the installed lifecycle's `src/test-files.ts` rule. The cited criterion directly supersedes T34's old standalone-sentence expectation. Fenced coverage is retained, and the diff changes no other old behavior expectation. New tests cover the requested guard and inventory outcomes. Trailer is valid.

## Merge pass, 2026-10-05

Fetched origin and rebased onto origin/main at `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`. Already up to date, no conflicts, reviewed head unchanged at `d87137bd2fc12512e3b7fe33220b2785f336521a`. Refreshed akrogon config after rebase: AKROGON_BASE remains the same base. Running every configured check followed by framework:verify, with command exits and full logs under `implementation/merge-evidence/`.

Preserved reusable Nit N1 as an uncommitted lesson in the registered checkout: `learnings/history/2026-10-05-lane-recovery-form-boundaries.md` plus one appended mechanism/date/history line in `learnings/LESSONS.md`. No leaf code expansion. Gathered the completion owner's ISSUE.md and all eight epic leaf briefs before any completion move.

### Merge check result and handoff

All configured `checks` completed with exit 0: parity, contracts, test, test_changed, selftest. Selftest: 2181 pass / 0 fail, 113.51 seconds. Full command/exit records are in `implementation/merge-evidence/results.txt` and each named log.

`bun run framework:verify` completed with **exit 2**, so no push or merged preflight was attempted. Rebase target remains `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`; rebased/reviewed head remains `d87137bd2fc12512e3b7fe33220b2785f336521a`.

Failure evidence from `implementation/merge-evidence/merge-verify.log`:

```text
framework:verify:fast | skills:typecheck | render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
framework:verify:fast | skills:typecheck | Exited with code 2
framework:verify:core | test:render-satellite | error: Cannot find package 'markdown-it' from '.../dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:render-satellite | 6 pass / 19 fail / 8 errors
framework:verify:core | test:render-satellite | Exited with code 1
framework:verify:core | test:renderer-colour | Exited with code 1
framework:verify:core | test:renderer-expectations | Exited with code 1
framework:verify:core | test:audit-satellite-network | Exited with code 1
framework:verify:core | test:satellite-content | Exited with code 1
framework:verify:core | test:emdash-kit | Exited with code 1
framework:verify:core | Exited with code 1
```

Inspection confirms this worktree has no `node_modules`. `markdown-it` and its type declarations are already declared in package.json, and bun.lock exists. Contact-page fixtures also report EEXIST while recreating dangling node_modules links. The smallest next action is `bun install --frozen-lockfile` in this worktree, then rerun the failed verification and assess any remaining errors from the complete log. No dependency or code change is requested without that assessment. No base reproduction was performed, so these failures are not claimed to be proven pre-existing.

Removed the test-created untracked Python __pycache__ directory. The worktree is clean. The registered-checkout lesson remains uncommitted for the operator. No broadcast was sent because completion was not reached.

## Re-check after check.fix, 2026-10-05

Verdict: **nits**. Prior reviewed head and current head are both `d87137bd2fc12512e3b7fe33220b2785f336521a`. Repair diff is empty, worktree clean, no new commits or Test-Change trailers. Slot A installed the existing locked dependencies with `bun install --frozen-lockfile`, without changing package.json, bun.lock, source or tests. Confirmed node_modules and markdown-it exist locally.

Inspected the complete repair verification log: framework:verify:fast and framework:verify:core completed, no nonzero child-exit lines, final core completion recorded at 1882.55 seconds. The repair report records overall exit 0. Preserved the log at `implementation/merge-evidence/framework-verify-after-install.log` so it survives temporary-file cleanup.

The missing-dependency failure is resolved. Earlier criterion evidence and valid Test-Change trailer still apply because code and reviewed head are unchanged. Nit N1 remains deferred with its original promotion condition. No repair-introduced defect or operator action. No checks rerun during this re-check: the repair already supplies the previously missing completed green merge-check evidence, and no code changed.

## Resumed merge, 2026-10-05

Fetched and cleanly rebased onto `e79e424daec082fc27a9aa2ea42dae0e704064d5`. Prior reviewed head: `d87137bd2fc12512e3b7fe33220b2785f336521a`. New head: `61170ccc60b2480af68fd9d85a7bc3e1187b0ff3`. Range-diff reports `1: d87137bd2 = 1: 61170ccc6`, so leaf patch is unchanged. Refreshed AKROGON_BASE to the rebase target. Upstream context-delivery source/tests changed integration, requiring fresh checks. Logs and command exits go under `implementation/merge-evidence/rebased/`. Existing dependencies remain installed.

### Rebased verification completed

All six runs completed with exit 0: parity, contracts, test, test_changed, selftest and framework:verify. Full logs and exact command exits are under `implementation/merge-evidence/rebased/`. framework:verify:core completed in 1842.00 seconds. No source or integration changed during the run. Removed only the test-created Python __pycache__ directory. Ready for lifecycle trailer preflight and fast-forward push.

### Competing push, retry

Push rejected non-fast-forward. Fetched origin and cleanly rebased onto `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce` (emitter-crosscheck landed). Prior verified head: `61170ccc60b2480af68fd9d85a7bc3e1187b0ff3`. New head: `14ff65f99a1dab906241591675cd4c636a6f498b`. AKROGON_BASE refreshed to the new target. Repeating all checks after changed integration.

Range-diff:
```text
1:  61170ccc6 = 1:  14ff65f99 scanner: block orphan lane sentences and export crossSkillCalls
```

### Retry verification completed

All configured checks and framework:verify completed with exit 0 at `14ff65f99a1dab906241591675cd4c636a6f498b`, based on `b82c67d78b0ef3aa2b01ed06119435e92fb7d5ce`. framework:verify:core completed in 1848.34 seconds. Exact commands/exits and full logs are under `implementation/merge-evidence/rebased-2/`. Removed test-created Python __pycache__ only. No leaf code changed. Repeating lifecycle preflight before the push retry.

### Second competing push

Push again rejected non-fast-forward. Fetched and cleanly rebased onto `84c8c7be4928e11665545f9fa03e5a471e362ca1` (render-ready-loud landed). Prior verified head: `14ff65f99a1dab906241591675cd4c636a6f498b`. New head: `e094d7bd7015aa72983af1e8c01add49acbe0a0c`. AKROGON_BASE refreshed. Repeating all checks after changed integration.

Range-diff:
```text
1:  14ff65f99 = 1:  e094d7bd7 scanner: block orphan lane sentences and export crossSkillCalls
```

### Third verification completed

All configured checks and framework:verify completed with exit 0 at `e094d7bd7015aa72983af1e8c01add49acbe0a0c`, based on `84c8c7be4928e11665545f9fa03e5a471e362ca1`. Exact commands/exits and full logs are under `implementation/merge-evidence/rebased-3/`. Final log line: framework:verify:core | Done in 1830.83s. Removed test-created Python __pycache__ only. No leaf code changed. Repeating lifecycle preflight before the push retry.

### Third competing push

Push rejected non-fast-forward. Fetched and cleanly rebased onto `ff2a33bd4600c42f48c5ee1fe7308efd1d9abafe` (size-fixture-boundary landed). Prior verified head: `e094d7bd7015aa72983af1e8c01add49acbe0a0c`. New head: `42f3afebcffddccbb9f0eefbb2a6552fca9121d5`. AKROGON_BASE refreshed. Repeating all checks after changed integration.

Range-diff:
```text
1:  e094d7bd7 = 1:  42f3afebc scanner: block orphan lane sentences and export crossSkillCalls
```

### Fourth verification completed

All configured checks and framework:verify completed with exit 0 at `42f3afebcffddccbb9f0eefbb2a6552fca9121d5`, based on `ff2a33bd4600c42f48c5ee1fe7308efd1d9abafe`. Exact commands/exits and full logs are under `implementation/merge-evidence/rebased-4/`. Final log line: framework:verify:core | Done in 1838.50s. Removed test-created Python __pycache__ only. No leaf code changed. Repeating lifecycle preflight before the push retry.

### Fourth competing push

Push rejected non-fast-forward. Fetched and cleanly rebased onto `2897ade6af4ac29a6375d7dd1c08ff362fb75b11` (spec-mutation-anchors landed). Prior verified head: `42f3afebcffddccbb9f0eefbb2a6552fca9121d5`. New head: `3700fc48e100ea8bc40a816b670fb16ca5a4d58b`. AKROGON_BASE refreshed. Repeating all checks after changed verification inputs.

Range-diff:
```text
1:  42f3afebc = 1:  3700fc48e scanner: block orphan lane sentences and export crossSkillCalls
```

### Fifth verification completed

All configured checks and framework:verify completed with exit 0 at `3700fc48e100ea8bc40a816b670fb16ca5a4d58b`, based on `2897ade6af4ac29a6375d7dd1c08ff362fb75b11`. Exact commands/exits and full logs are under `implementation/merge-evidence/rebased-5/`. Final log line: framework:verify:core | test:cf-workers-deploy                         | (pass) gate wiring: 27-nested-template verdict loads declared additions through the join reader [5495.97ms]. Removed test-created Python __pycache__ only. No leaf code changed. Repeating lifecycle preflight before the push retry.

### Issues-only rebase, verification reused

Push rejected by `e612d10ee07104ad28aa51abe8a1a6520b4dad76` (`add issues`). Clean rebase produced `47c35cf944b3a84f52cbbee043fd1a4a283063eb` from previously verified head `3700fc48e100ea8bc40a816b670fb16ca5a4d58b`. AKROGON_BASE refreshed to e612d10ee. Range-diff: `1: 3700fc48e = 1: 47c35cf94`.

`git diff --exit-code 3700fc48e HEAD -- . ':!issues'` exited 0 with no output. All non-issues files are identical. The .claude tree is `d69ed33bd62c3234038a2cd5a1bd674f68e3a340` on both heads. package.json, bun.lock and akrogon.yaml blob IDs also match. Dependencies remain installed and the worktree is clean. Code and integration are unchanged, so the skill's unchanged-successful-check reuse rule applies to the complete passing `rebased-5` checks, including framework:verify. Repeating lifecycle preflight before the push retry.

### Push confirmed

Lifecycle `merged --check` returned `ok` at `47c35cf944b3a84f52cbbee043fd1a4a283063eb`. `git push origin HEAD:main` exited 0 and confirmed `e612d10ee..47c35cf94 HEAD -> main`. All required checks passed on code-identical head 3700fc48e and are valid under the documented issues-only rebase proof. Latest six completion-owner briefs gathered before the lifecycle move. No leaf code change beyond the reviewed scanner/test commit.
