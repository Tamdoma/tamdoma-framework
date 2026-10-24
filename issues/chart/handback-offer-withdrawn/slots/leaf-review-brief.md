# Leaf review brief: withdrawn-offer-signal

You are a consultant slot (B or C, named in your prompt) reviewing a drafted leaf as the implementer who must build it. Work independently.

## Read

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/drafts/handback-offer-withdrawn/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/drafts/handback-offer-withdrawn/withdrawn-offer-signal/brief.md, design.md, readiness.yaml, state.yaml
- Code at main as needed: .claude/hooks/infrastructure/effort-evidence.ts, .claude/hooks/infrastructure/hook-state-tracking.ts, .claude/hooks/scripts/recheck-completion.ts, .claude/hooks/tests/fork-terminal-stop.test.ts
- Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Task

Return only disagreements: each place where a criterion cannot be met within the leaf's ownership, a consumer or precondition is wrong or missing, a binding decision has no home, or a criterion names a test file, assertion or count. For each: file and line, the defect, evidence (source, date), and the exact correction. Say "none" if you find nothing. Under 30 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you read process text.

## Return

Write to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/handback-offer-withdrawn/slots/leaf-review-X.md (X is your slot letter), in one short write. Edit nothing else.
