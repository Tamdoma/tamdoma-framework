# Brief: signposts missed angles, slot B

You are slot B, a consultant to the chart door (A) in /home/ivan/Work/infra/tamdoma/framework. Read-only work: write nothing except your return file.

Reading rule: read process text by named section for the step you answer; locate the section before reading it, batch independent reads, bound output to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

The door will set this session's signposts: ranked priorities, hard limits and chart order steering every later pick. Read the intake and A's draft, then return only the angles the draft misses: a signpost question that would change several picks and that evidence cannot settle, a wrong recommendation with your reason, or a missing hard limit or need. Do not answer the signposts and do not design the fix.

Inputs:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-consumer-path/INTAKE.md
- Seed decision (a lock, taken, never re-asked): /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-consumer-path/forks/seed-decision-932.md
- A's draft: /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-consumer-path/slots/signposts-draft.md
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-factory-update/scripts/run-factory-update.ts and /home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-factory-update/SKILL.md

Return format: a short list, each item coded M1, M2, ... with the missed angle, why it changes picks, and evidence (path or source). Write "none found" if nothing is missed.

## Report step

1. Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-consumer-path/slots/signposts-B.md
2. Run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/update-consumer-path/slots/signposts-B.md"
