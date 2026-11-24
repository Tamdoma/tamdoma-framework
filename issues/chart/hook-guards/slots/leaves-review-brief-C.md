# Leaf review, hook-guards, slot C

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Two jobs in one return.

1. Focused check of A's final-shape corrections: the "2026-11-22 correction after the final-shape check" sections in /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/forks/approval-record.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/forks/effort-evidence.md. Name any correction that breaks a consumer, contradicts a lock or leaves a guard with no home.
2. Review each draft as the implementer who must build it: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/591c1cca-fd0b-4e7f-8b55-232123d1a0fc/scratchpad/leaves/checkpoint-approval-by-agent/ (ISSUE.md, checkpoint-approval-by-agent/brief.md, design.md, readiness.yaml, state.yaml) and /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/591c1cca-fd0b-4e7f-8b55-232123d1a0fc/scratchpad/leaves/effort-from-transcript/ (same files). Check: each done-criterion is observable and reachable within the owned surfaces; nothing names a test file, assertion or test count as the result; every binding decision has a home or an exclusion; a consumer of changed state is missing; a pre-existing key part has no proof; the standing design (/home/ivan/.claude/skills/chart-issues/assets/standing-design.md "Standing design lines") is broken.

Return disagreements only, each with evidence (path and symbol) and the exact line you would change. Say "no defect" per leaf when none. Under 60 lines. Do not edit the drafts.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/slots/leaves-review-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/slots/leaves-review-C.md"
