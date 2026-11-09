# Leaf review brief: slot B, chart ended-child-launches

You are slot B, a consultant to the chart door (slot A, hc address t3k). Review the drafted leaf as the implementer who would have to build it. Return disagreements only, each with evidence.

## Drafts to review

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/draft/ended-child-launches/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/draft/ended-child-launches/ended-child-shell-evidence/brief.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/draft/ended-child-launches/ended-child-shell-evidence/design.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/draft/ended-child-launches/ended-child-shell-evidence/readiness.yaml

## Context you may read

- Fork record with the taken decision and proofs p1 and p2: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/forks/ended-launches.md
- Intake (#567): /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/INTAKE.md
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/forks/signposts.md
- Live code: `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/tests/pruned-child-replay.test.ts`, `.claude/hooks/tests/fork-terminal-stop.test.ts` (repo root /home/ivan/Work/infra/tamdoma/framework, HEAD 64464c54e3).
- Leaf file rules: /home/ivan/.claude/skills/chart-issues/assets/shapes.md, sections "Leaf files" and "Preflight and validation". Test rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

New since your earlier notes: proof p2 passed. A subagent-launched background Bash appears in the parent-session SubagentStop `background_tasks` under its Bash task id while it runs. After it exited, the same subagent's next stop no longer listed it. Details are in the fork's Findings.

## What to check

1. Can each done-criterion be met inside the leaf's owned surfaces and proven by the cheapest sufficient test? Does any criterion name a test file, an assertion, a test count or a `merge_checks` command?
2. Does the design match the live code? Check that the named functions, the snapshot already in scope in rejudgeLatestWorkerStop, the launch task-id computation and the worker-evidence caller exist as described. Check that nothing the design calls unchanged would in fact change.
3. Is any binding decision from the fork missing from the design, or misstated?
4. Is any refusal case missing from criteria 2 and 3 that the taken decision keeps?
5. Is there anything an implementer would have to guess?

Do not restate points you agree with. Do not propose new scope.

## Reading rule

Read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. You choose your own evidence and may locate other needed sections under the same rule.

## Return

Write your disagreements, each with the file and the evidence (path:line or a command you ran and its output), to:

/home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/leaf-review-B.md

If you have none, write "No disagreements" and say what you checked.

When the return file is written, run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/leaf-review-B.md"
