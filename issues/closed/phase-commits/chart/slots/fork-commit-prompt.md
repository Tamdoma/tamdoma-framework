# Fork: how blueprint runs commit (drain 2026-09-28b)

Work blind: do not read map-merged.md, rebuttal files, or the other slot's fork file. Read-only on the repo. Write your answer to `issues/chart/_drain-2026-09-28b/fork-commit-<SLOT>.md`, under 60 lines.

## Intake
- Seed #93, `issues/seeds/93-*.md`: in a consumer satellite-network run, phase auto-commits were mislabelled (`per-site-mockup complete (85/85)` while another phase ran) and one status-report commit held 483 files.
- Operator, verbatim: "But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed."
- Operator rule: commit messages never carry a co-author.

## Live surfaces
`.claude/workflow/scripts/git-executor.ts`, `.claude/hooks/infrastructure/{git-signals,git-config,git-messages,git-ops}.ts`, `.claude/hooks/posttool/posttool-core.ts` (emitBlueprintGitSignals, emitDirectGitSignals), `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/posttool/posttool-git-executor.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/settings.json`. Framework development itself commits through akrogon implement and merge (`/home/ivan/Work/infra/akrogon/skills/{implement-issue,merge-issue}/SKILL.md`), out of scope unless it bears on blueprint runs.

## Answer
1. How it works today, in at most 6 plain lines: when it fires, which branch, what it stages, message, when it merges, what happens on failure.
2. Defects with file:line, including the #93 mislabel root cause.
3. At most 3 options for "commit fast and often" in blueprint runs, the simplest first, each with what it removes or adds and its cost. Recommend one. Prefer removing fragile parts over guarding them.
4. Pitfalls.
