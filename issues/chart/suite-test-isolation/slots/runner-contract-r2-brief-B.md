# Fork notes brief: runner-contract round 2 (slot B)

You are slot B, consultant to the chart door (slot A, hc t3k). Q1 was reshaped by new evidence after your rebuttal. Write blind notes for the reshaped Q1 only (Q2 is unchanged and both slots picked 2a). Do not read A's notes, the fork's `## Findings`, or any merged file.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. You choose your own evidence in code.

## Permitted context

- Fork question and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/forks/runner-contract.md, `### Q1` and `### Carries` only (Q1 states the new facts and options 1a-1d)
- Your earlier returns: slots/map-B.md, slots/runner-contract-B.md, slots/runner-contract-rebuttal-B.md in the same chart folder
- Code: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/repo-paths/index.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/test/live-plan-run.ts, pool-parity, and any caller of `detectRepoRoot`, `claudeDir`, `resetRepoRootCache`, `setRepoRootOverride` or in-process `CLAUDE_PROJECT_DIR` writes (for example under /home/ivan/Work/infra/tamdoma/framework/.claude/workflow/scripts/)
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/history/2026-09-28-operator-photos-repo-root-cache.md (its Learning names both options), 2026-10-10-env-cwd-guard-vs-in-process-pins.md
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/forks/signposts.md `## Taken` and the 5a option text

Local runs are free. Use a scratch worktree for any edit; never edit tracked files in the repo.

## Task

Notes format: /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange`, the paragraph defining the five parts of a returned peer file. For Q1: pick with reason and cost; each rejected option with reason; evidence with tier, source, date; pitfalls with what removes each (in particular any caller that relies on the cache NOT following an env change); any question the fork does not ask. Compact notes.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/slots/runner-contract-r2-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/slots/runner-contract-r2-B.md"
