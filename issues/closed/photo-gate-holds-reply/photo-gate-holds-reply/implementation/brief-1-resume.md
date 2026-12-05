# Sub-brief 1-resume: finish the photo-gate verification gate unit (U1 remainder)

A previous worker died here. Its work is uncommitted in the worktree listed below. Check what is already done before repeating work. Keep what is correct. Finish the brief. The original brief is at `/home/ivan/Work/infra/tamdoma/framework/issues/open/photo-gate-holds-reply/photo-gate-holds-reply/implementation/brief-1.md` — read it in full; its acceptance criteria (§ 2), do-nots (§ 5) and commands (§ 7) all apply unchanged. This brief overrides only the start state: the draft below already exists, so your job is to verify and finish, not rewrite.

## Start state (observed, verify before trusting)

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/photo-gate-holds-reply-u1` (detached HEAD at `fc296c090b`, uncommitted edits). Base commit: `fc296c090b`.

Already drafted in that worktree:

- `scripts/photos-file.ts`: `export const PHOTO_MIN_VERSION = "1.2.0";` added (note: the export sits between the import lines — acceptable only if tsc passes; otherwise move it below the imports).
- `scripts/photo-gate.ts`: local `PHOTO_MIN_VERSION` deleted, imported from `./photos-file`; `writeJsonAtomic` target-record write inserted after the `CONFIG_SITE_MISSING` validation loop and before the renderer-support pre-pass; `networkArtifactRoot` imported.
- `scripts/check-photo-gate.ts` (new): written to the spec in the original brief § 2.
- `verification-gates.json` (new): the verbatim JSON from the original brief.
- `subroutines/phases/photo-gate.md`: step 3 rewritten, step 7 added as `Last step, run gates: bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS; repeat until it reports the complete set or nothing verified` — CHECK the exact wording against the doc test (`test/photo-gate-doc.test.ts`), which parses the numbered step and expects `run-verification-gates.ts --handoff` followed within 200 chars by `--handoff $ARGUMENTS`; the current draft carries the command inside backticks — confirm the test still passes and only adjust punctuation, never the test.

## Ordered steps

1. Read the original brief fully, then the planned tests (`test/photo-gate-completion.test.ts`, `test/photo-gate-doc.test.ts`) — they are the contract.
2. Verify the draft files against the original brief's acceptance criteria. Fix defects in place.
3. Run the commands in the original brief § 7 exactly as written (`u1-completion`, `u1-doc`, `u1-tsc` through `akrogon run-check`), iterating until green. The completion suite's first run builds a fixture network — minutes; run it once in the foreground with a generous timeout.
4. Commit everything as ONE commit on the worktree's detached HEAD with message `feat(photo-gate-holds-reply): photo-gate verification gate, target record, PHOTO_MIN_VERSION export and route doc` — no test file changes (there must be none).

## Do-not (restated from the original brief)

- Do not edit any test file — a planned test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix.
- Do not change the hook, the blueprint, `loadPhotosFile`, or the CLI's exit codes.
- Do not run `git stash` in any form. Do not stop processes by command-line pattern.
- Dependencies (`node_modules`) are already installed in the worktree; do not reinstall unless a test fails for a missing module, in which case run the repo's setup (`bun install --frozen-lockfile --backend=copyfile`) there once.
- Do not run any command that waits on a human. A harness denial of a command is a formulation problem: re-express it simpler inside the same identity; if no formulation answers, return a mismatch with the denial text verbatim.

## Done-when, evidence and report

Done when: both test files pass all cases, tsc is clean, and the work is one commit on the worktree HEAD. Report the commit ID, pasted `check <label>: <exit> <path>` lines, and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
