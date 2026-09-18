# Round 2 · merged (A + B)

## Findings
- (both) Host: 20 concurrent subagents default, depth 3, no per-skill cap; same-name forked Skill waits, distinct names and Agent calls run concurrently. Sources: sub-agents.md, skills.md, read 2026-09-18.
- (A) Window match is by path only (`hook-state-tracking.ts:70-90`); child Agent writes under the parent's root pass with no hook change.
- (B) Background subagents keep Read/Write/Bash, so the ten current workers are not disqualified by the narrowed tool set. (A) Not needed if children run foreground in one message.
- (B) F5: the deleted Agent lane never had a complete async lifecycle; do not revert bc1542c9c.
- (both) `parallel_max: 2` is a framework placeholder, no probe recorded.
- (both) Foreground Skill coordinator with internal Agent fan-out is the recommended topology. (A) children issued as foreground Agent calls in one message so join is automatic. (B) explicit join and cancellation must be proven in the leaf.
- (B) Q3: the 60-minute grant TTL (`hook-state-tracking.ts:20`) now bounds a whole round, not one batch. (both) bound the round, no TTL renewal on writes.
- (both) Q5: one fixed non-default user-data-dir; missing dir → Chrome creates empty profile via the same launch; lock/corrupt/permission failure → error, keep dir. (B) email is an account identity, not a profile locator; Chrome Sync does not carry site logins; per-machine manual sign-in is a human-only prerequisite; use regular Chrome, not Chrome for Testing. (A) delete personal-profile discovery at cdp-core.mjs:245-278 and the shared runtime pin.
- (both) Q7: remove the personal-browser exception; MCP browser tools go from WARN to BLOCK; update skill allowances and browser-default.md together.

## Disagreements carried
- (B) recommends a 15-minute probe before fixing the width. (A) width is decided by the documented host limit; the leaf's acceptance run at width 8 is the measurement. Presented as Q2 with A's option first.
