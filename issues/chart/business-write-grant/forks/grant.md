# Operator grant

## Question
Q1: What creates a grant and proves it came from the operator?
Q2: Which paths and operations does a grant cover?
Q3: When does a grant end, including failure and resume?
Q4: In which phases may the operator grant?

### Carries
- Report #109: only when the operator explicitly tells the agent to update business data during info-gathering; workspace restored exactly (INTAKE.md).
- update-phase-gate admission round: park/restore rejected as a mechanism direction.
- Map: slots/map-merged.md F3, forks 2-4, pitfalls R1-R5.

## Findings
See slots/map-merged.md (A,B), slots/grant-merged.md and slots/grant-rebuttal-B.md.

Operation proof 2026-10-01 (A): Claude Code 2.1.286, Opus 5.5, auto mode, the operator's local Claude login. Target: a throwaway copy of consumer Stopsol at HEAD ec6fdf455 (push URL disabled), workspace `website`, phase `info-gathering` index 1, actor user. One live session was prompted for three calls.
- Write `.spec/shared/business/probe-write.md`: blocked by `[tamdoma][BLOCK][user-phase-write]` (PreToolUse:Write). File absent.
- Edit `.spec/shared/business/info.md`: blocked by the same rule (PreToolUse:Edit).
- Bash `cp '.spec/shared/business/from-client/butilka.jpg' .spec/shared/business/media/photos/probe-butilka.jpg`: allowed with no hook message. Copy is byte-identical (`cmp`).
- State hashes are unchanged before and after: 59d6fdc2… and b3c0044f….
- Cleanup: tab closed and copy deleted.
- Limits: this proves the runtime sends Write, Edit and Bash `cp` into the business root through the PreToolUse hooks the leaf changes, and that Bash currently bypasses the rule. It does not prove the new rule, other phases, subagents, or other Bash forms.

## Taken
Operator 2026-10-01: "1 - I want it automated, no magic words from the operator", then "no permissions for me to grant, just make it possible to write into during the info-gathering phase."
- No grant. While the selected blueprint resolves the current phase to `info-gathering`, agents may write business files. Every other phase denies. Missing or invalid state denies.
- Kept from the round (A,B): `from-client/` stays read-only, with no delete or rename. Media copies use literal `cp` and `mkdir -p` only, with no recursive copy, globbing or compound commands. Real paths are resolved, and symlinks and prefix lookalikes are rejected.
- Dropped: prompt control, grant record, session binding, lifetime rules.
- This overrides report #109's "only when the operator explicitly tells the agent".

Correction 2026-10-01 "go 1a": `mode: single` (no blueprint) state denies agent business writes like every other non-info-gathering state. Business reads are unchanged. Also settled at handoff review (A,B): copying from `from-client/` is reading and stays allowed. "Blank template" during `project-init` means empty or whitespace-only content written to a missing path.
