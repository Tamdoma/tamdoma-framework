# Brief 3 — prior-disavow-lookup U3: spine re-capture

Worktree: /home/ivan/.akrogon/worktrees/framework/prior-disavow-lookup-u3 (detached at 341cf9cf0). Plan D8.

## 1. Goal

Re-record the backlink-audit-spine `analysis-happy` session on the committed head so the recording shows the new fixed-place prior lookup, then commit the recording.

## 2. Acceptance criteria

1. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` exits 0 in your worktree, having regenerated `recordings/analysis-happy/` (input/output/session/transcript/captures/meta).
2. `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` exits 0 in your worktree, including the `prior-list` case (fixed-place carry, decoy sibling ignored, `resolve-prior-disavow.ts` in the transcript).
3. The committed recording is consistent: transcript contains `resolve-prior-disavow.ts`, output `manifest.json` disavow_summary carries `prior_status`.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — already seeds `seo/<site>/disavow/` from `PRIOR_TXT`/`PRIOR_YAML` and requires the `resolve-prior-disavow.ts` transcript token (committed).
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` — `seedPriorPlace`.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` — re-capture instructions.
- `plan.md` D8/D10.

## 4. Change list

No code changes. Run the capture, then commit every file the recording rewrote under `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/` (and `README.md` if capture drift requires it — prefer minimal edits).

The capture runs a real `claude -p` session (~10 min). Launch it as a background job and poll its log; do not run it with a short timeout.

If the capture fails because the seeded `seo/<site>/disavow/` directory lands outside what the child expects, or `createReplayConsumer` refuses a dirty tree: the script itself cleans untracked files under `recordings/`; make sure `git status` in your worktree is otherwise clean before running.

## 5. Do-not

- Do NOT edit scripts, subroutine docs, or the spine test — those are other units.
- Do NOT hand-patch recording bytes to force assertions green; a failing capture is a mismatch with evidence.
- Test-matched paths (`fixtures/`, `*.test.ts`): the commit MUST carry `Test-Change: <path> <reason>` trailers for every added/changed test-matched path (all recording files under `fixtures/`). List them from `git status` and cite "live re-capture for prior-disavow-lookup D8".

Restated: commit the real recording only; trailers on every fixtures path; mismatch over patching.

## 6. Ordered steps

1. Confirm worktree clean (`git status`).
2. Run the capture in the background; poll until exit.
3. Run the spine test.
4. Commit all recording changes with trailers.

Advisory: 1 command + 1 commit; capture wall time ~10 min.

## 7. Commands

- `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (background, long).
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
