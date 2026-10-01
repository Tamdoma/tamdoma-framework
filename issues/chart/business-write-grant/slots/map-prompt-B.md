Slot B, independent territory map for chart business-write-grant (#109). Do not edit repository files except the output file. Do not read any other file in issues/chart/business-write-grant/slots/. Keep it tight: cite file:line, no repo-wide audit beyond what the points need. Aim for under 10 minutes.

Write the map to exactly:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/business-write-grant/slots/map-B.md

## Intake
issues/chart/business-write-grant/INTAKE.md (report #109 verbatim).

## Locks and related
- Sibling chart issues/chart/update-phase-gate (operator 2026-10-01): #106 gets a one-identity Skill exemption, not park/restore. #109 was kept separate because it is a different permission. A Skill exemption grants no write authority.
- Live surface: `user-phase-write` in .claude/hooks/validation/validate-orchestrator-work.ts, user-phase-gate.ts, phase-actor.ts, the root sentinel .spec/orchestrator/state.md.

## Map
1. Today's rule: exactly which writes under /.spec/shared/business/ are blocked or allowed, in which phases, by which tools (Write, Edit, Bash spec-mutation checks). Who is supposed to write those files outside info-gathering (which skills, which phases)?
2. The report wants default deny in every phase. Which current skills or phases legitimately write business data and would break under default deny?
3. The material forks: what counts as an explicit operator grant (UserPromptSubmit control token, a command, a state file), its scope (paths, operations), lifetime and cleanup, and how the hook verifies it was the operator and not the agent. List options with evidence for how existing control tokens or checkpoint approvals prove operator origin (userprompt-controls.ts).
4. Pitfalls a practitioner would raise.
