# Typed skill entry

## Question
Q1: When the operator types a handoff skill as a slash command, which skips the Skill pretool, what happens?
- Refuse before any work and point the operator to the Skill tool (A,B).
- Register it at prompt submit so the declared-output window opens as usual (C).

### Carries
- Keep skill-fork-lifecycle's per-worker completion lock (B).

## Findings
- Only `pretool-skill.ts:375-381` opens the declared-output window (openDeclaredOutputAuthority, `declared-output-window.ts:16`). Typed slash commands skip it, and `validate-log-route.ts:92-99` blocks the log write at the end (A,B,C).
- A refusal at log-write time comes after the work is done (B).
- Before choosing: one real host probe showing which hook sees a typed slash command and with what payload (B).
