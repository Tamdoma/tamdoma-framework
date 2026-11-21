# Brief: step-commit-quiet-git

## What

`.claude/hooks/tests/step-commit.test.ts` builds one temp git repo, copies about 5,400 files into it and commits. On git 2.56 each commit starts a detached `git maintenance run --auto`, which can spawn a background repack. The case `forced git failure (.git removed)` renames `.git` away for a few milliseconds. When the background child writes into the gitdir in that window, `.git` is recreated, the restore rename fails with `ENOTEMPTY`, and the next four cases (`index.lock: bounded retries`, `duplicate delivery`, `disabled config`, `literal pathspecs`) run without a repo. This leaf makes the temp repo start no background git work at init, so nothing writes into the gitdir while the case has it renamed. The forced-failure case keeps its rename.

## Why

The five cases failed together in a merge verify of underscore-deliverable-names (2026-11-19) and passed on retry with the same sha. Each such red costs a serial merge rerun of about 12 minutes. Evidence: archived log in issues/closed/underscore-deliverable-names/evidence.tar.zst, check-verify-1795100649628-1942607.log, the `ENOTEMPTY` restore error and the four `not a git repository` failures that follow it.

## Done-criteria

1. With git's trace2 output (`GIT_TRACE2` or `GIT_TRACE2_EVENT`) written to a file over `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts`, no detached `maintenance`, `gc` or `repack` child is started in the test's temp repo at head, while the same traced run at base records at least one. Proof: the traced runs at base and head through `akrogon run-check`, with the matching trace lines quoted in the report.
2. The five named cases (`forced git failure (.git removed)`, `index.lock: bounded retries`, `duplicate delivery: same commitKey commits once`, `disabled config`, `literal pathspecs`) and every other case in the file pass at head. Proof: `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts` through `akrogon run-check`.
