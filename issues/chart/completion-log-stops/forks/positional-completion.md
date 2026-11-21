# positional-completion (#738)

## Question

1. What makes a forked positional skill pass completion? 1a NO_LOG for a missing path applies only to handoff and unknown skills; a positional skill passes when no failure fired; 1b each skill writes a log and replies `Log:`; 1c pass when its declared output exists.
2. Change admin-activate-partner `output-type: log` to `artifact`? 2a no; 2b yes.

### Carries

Signposts 3a, 5a, 6a. No seed decision section.

## Findings

- 14 forked positional skills (10 `output-type: log`, 4 `artifact`) name no log; skill-completion.ts:423 always blocks them (A, B, C).
- A positional skill has no handoff (posttool-skill.ts:106); the hook finds logs only via skill-completion.ts:783-786 (A, B, C).
- validate-log-route.ts:98-105 refuses a log write that is not the declared output of a dispatched handoff (C; A confirmed).
- Inline positional skills skip completion (B F7, C).
- completion===null at skill-completion.ts:424 doubles as the EFFORT_UNVERIFIED check; the passed result carries `log` (B P3, C P4). SubagentStop passes worker output as terminalEvidence (C P4). Existing positional fixture posttool-skill.test.ts:594-661 passes only with a `Log:` line (B P4).

## Taken

A's pick under full autopilot, 2026-11-19, not operator words: **1a 2a**.

Reason: the log demand has no producer for positional skills (validate-log-route forbids it), so the fix sits in the hook rule that creates the false block (signpost 3a); no skill text changes, no re-record.
Rejected: 1b (14 skill edits plus a looser log-route guard; A's map pick, withdrawn on C's evidence), 1c (new gate, no one-right-answer source), inline conversion (fixes 1 of 14), 2b (outside the outcome).
Cost: a positional fork killed with no failure signal passes (B, low confidence).
Standing dissent: C prefers 2b.
Binding avoidance mechanisms: the positional pass sits after every failure class and checks effort explicitly; fixtures prove HALT (via terminalEvidence), failed status, skill failure and EFFORT_UNVERIFIED still block a positional run, and a handoff skill with no log still ends NO_LOG.
