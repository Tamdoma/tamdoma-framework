# unit-outputs: slot B final check

Code read at HEAD cd021adb3d on 2026-11-23. No tests run.

Q1 [corr]: no defect. `revisionsMatch` rehashes every path in `artifact_revision`. `recordOutcomes` keeps the revisions of the attempt that completed. `supersedeReviewedPages` acts only on `lane === 'website'`.

## FU1. Q3 file leaf: "`agent_id` present" is wider than a skill worker, and "project root plus own scratch" misses paths the harness itself hands out

- Tool results. Oversized tool output is saved under `~/.claude/projects/<project>/<session>/tool-results/` (folders exist on this host). The caller is pointed at that file (`model-knowledge`, A to confirm). The Done line refuses `~/.claude/projects/` for a worker, so a worker loses its own large output.
- Background task output sits at `/tmp/claude-1000/<project>/<session>/tasks/`, beside `scratchpad`, outside `<scratchpad_dir>/<agent_id>/`.
- Issue-workflow subagents. In the framework repo every Agent subagent has an `agent_id`. Subagents that read transcripts under `~/.claude/projects`, consumer repos, or leaf worktrees under `~/.akrogon/worktrees/framework/` (`git worktree list`) are refused. The shipped `settings.json` is the framework repo's own file.
- `pretool-read.ts` does not parse `scratchpad_dir`. Only `hooks/index.ts` reads it.

Consequence: the leaf as written breaks the chart, check and learn workflows and costs workers paid retries. The shape must name which callers are bound and admit the caller's own session folders. `pretool-agent.ts` `runningDispatches` already separates a fork under a running skill dispatch from a non-skill subagent.

## FU2. Q3 sandbox leaf: `denyRead: ["~/"]` with `allowRead: ["."]` breaks git in every leaf worktree, and the Done list does not test it

- A leaf worktree's `.git` is a pointer: `gitdir: /home/ivan/Work/infra/tamdoma/framework/.git/worktrees/<leaf>` (read from `~/.akrogon/worktrees/framework/path-segment-check/.git`). That path is under `~/` and outside `.`.
- The worktree carries the tracked `.claude/settings.json` and no `settings.local.json` (gitignored, `.gitignore`), so a local override does not reach it.
- Sandboxed `git` there cannot read the main `.git`, and the default write scope (the working directory) refuses commits, which write into it.
- The Done list runs `bun`, `gh`, `probe-source.ts` and `blepsis launch` in a scratch consumer. It runs no `git` command in a worktree and nothing from the framework repo's own sessions (`hc`, reads of `~/.akrogon`).

Consequence: implement, check and merge runs in worktrees fail after the leaf lands. The Done list needs a `git status` and a commit inside a leaf worktree, or the shape must say how the sandbox keys stay off in the framework repo.

## FU3. Q2 [corr]: one clause is wrong as written, the conclusion holds

"`SubagentStart` `agent_type` names the slot, not the worker". Twenty-three of twenty-four skills with an `agent:` line declare `general-purpose` (one declares `arch-competition-reader`), so `agent_type` names neither the slot nor the worker. Binding also happens in `bindAndClaimDispatchAttempt` at stop time, besides `persistForkedSkillReceipt` at PostToolUse Skill. Neither runs before the worker's first call. The reason for "no guard" stands.

## FU4. Destination wording [corr]

"writes recorded as complete only its own valid unit content" does not parse. Suggested: "a unit is recorded complete only by its own valid content". "Reads only inside its own consumer repo" contradicts the scratch exception. Say "reads no other client's files".
