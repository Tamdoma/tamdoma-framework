# Review B: terminal-skill-return

Base: `786aead6e0516fe5179605fb257bfde36dfab394`
Reviewed head: `1865e8bd3` — `posttool-skill: remove async launch branch; every Skill return is terminal`
Diff: 3 files, 9 insertions, 28 deletions.

## Criteria check

1. `grep -n 'isAsyncSkillLaunch\|async_launched\|agent-launch-deferred' .claude/hooks/posttool/posttool-skill.ts` — verified, prints nothing (exit 1). Repo-wide grep finds the strings only in the two test files, as fixture payloads and a negative assertion. Pass.
2. `declared-output-window.test.ts` now posts `tool_response: { isAsync: true, status: 'async_launched' }` and asserts the window closed and `pending_log_reads` empty. Verified green. Pass.
3. Terminal-return tests (DONE, failed, HALT, empty; killed-run; normal completion) unchanged and passing. Pass.
4. Worker evidence: `hooks:selftest` 1316 pass / 0 fail, `hooks:typecheck` exit 0, `hooks:parity` 13 pass / 0 fail, `contracts:verify` ok. Reviewer reran both touched test files: 27 pass / 0 fail. Pass.

## Findings

None.

Notes, non-blocking:

- The diff removes the branch cleanly; an async receipt now falls through to `closeSkillDeclaredOutputWindow` and the existing killed-run path (`clearKilledSkillRun`), which emits `pending-log-cleared-missing`. This matches the plan's stated mechanism and the design's foreclosed scope.
- `posttool-skill.test.ts` was outside the design's owned-surfaces list but inside `hooks:selftest` scope; updating it was required for criterion 4 and was flagged in the plan for review. Correct call.
- No AREA.md files in the diff; no docs or index pointers affected.
- TTL backstop and `reconcilePendingLogReads` untouched, per design.

## Verdict

ready
