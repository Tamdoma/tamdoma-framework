# git add policy

## Question

### Q19 · Should the guard allow `git add` on .spec paths, or keep it blocked with staging of .spec left outside the framework's automatic lane?

### Carries
- #56 seed item 2: `git add -f` on .spec paths is blocked while a glob pathspec passes.
- classify-spec-bash-mutation.ts:61 READ_ONLY_COMMANDS excludes git.

## Findings
Round 1 at e12399723: slots/round1-merged.md.
- (all) Probe: literal `git add` on workspace paths blocks and the #56 glob pathspec passes.
- (B, F) Nothing in the framework stages .spec. The framework's own committer blocklists it (git-executor.ts:34-48) and stages other paths with `git add --` under bun (git-ops.ts:197-199). The framework .gitignore:1-3 ignores .spec, and consumers commit it by hand (docs/getting-started.md:68). No skill, subroutine or hook runs git add.
- (B D4) The #56 staging was an agent-session workaround, not a lane step.
- Primary docs: git-add, https://git-scm.com/docs/git-add, read 2026-09-26. It updates the index. `-f` adds ignored files.
- (A) First recommended allowing plain `git add` because it writes only the index. A moved to keep it blocked: no lifecycle step needs it, and allowing it adds git parsing to the guard.
- (B R1) Keeping it blocked does not stop every equivalent pathspec. The guard keys on the `.spec/` text (classify-spec-bash-mutation.ts:66). The chart does not widen into full git command analysis.

## Taken
Operator 2026-09-26: "19a". Taken: keep git add on guarded paths blocked; staging stays outside the framework lane.
