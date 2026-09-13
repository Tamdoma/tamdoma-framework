# Knowing what a run costs

## Question
collect-analytics.sh was copied to .claude/workflow/scripts/ but is called by no package script, hook or doc; it parses Claude Code transcripts under /tmp and ~/.claude/projects and keeps a consumer-specific path (:16). posttool-skill.ts:419 reads tool_response and records no cost. Claude Code docs are silent on whether a forked Skill tool_response carries usage fields; no captured Skill response exists locally.

### Carries
slots/map-merged.md, INTAKE.md.

## Findings
(both) live. (A) docs silent, measurement needed. (B) unit of identity, failed runs and unavailable measurements must be explicit; token counts, cache volume and currency are different measures.

## Resolution
Operator 2026-09-13: "5a". Measurement first: the post-hook logs the raw tool_response keys for real skill dispatches; if usage fields exist, append one line per dispatch (skill, workspace, tokens, duration, outcome) to a workspace log; if nothing usable exists, report that and stop. Delete collect-analytics.sh either way. Foreclosed: wiring or porting the transcript collector; OpenTelemetry integration.
