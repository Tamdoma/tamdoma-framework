# Does the Skill lane get admission control, and does the Agent tool survive for non-skill work?

## Question
spawn-gate.ts:360 and library-injection.ts:323 are `tools: ['Agent']`. Once `skill-invocation-non-canonical` is deleted, a Skill call skips admission entirely. Port the spawn ledger to Skill, or decide forked skills need no admission because the handoff validator is the gate? And does the Agent tool stay for ad hoc orchestrator work and issue-lifecycle workers, or do pretool-agent.ts and posttool-agent.ts go entirely?

### Carries
- Seed A1 deletes spawn-gate and the ledger with the Agent lane.

## Findings
- (B, DB3/P3) pretool-skill.ts:55-58 already opens the declared-output window for Skill dispatches, but nothing runs admission. Naive rule deletion opens an authority hole.
- (B, DB4) pretool-agent.ts enforces `subagent_type: general-purpose`, `subagent-skill-bypass` and resume-dispatch. dispatch-lane-mismatch.md shows a composed command that names only the Agent lane.
- (B, P7) posttool-agent.ts:485 exits early on async launches. Forked skills have no PostToolUse completion event at all, so phase advance, pending-log clear and window close need another source (A44).

## Resolution (partial)
Operator 2026-09-12: "17 - eli | 18a". Delete pretool-agent.ts and posttool-agent.ts; the Agent tool becomes a plain harness tool with no framework rules. Q17 (admission ledger on the Skill lane) open pending explanation.

Operator 2026-09-12: "17a". No admission ledger on the Skill lane. The handoff validator plus pretool-skill is the gate. Lost with it: the PROCEED confirmation on large spawns and duplicate-handoff blocking. Foreclosed: porting spawn-gate to Skill.
