O3. It ties native continuation to the operator's explicit choice instead of relying on the agent to explain a generic approval dialog.

1. O1 does not enforce “retry only if the operator says continue.” Its session deny marker lets the agent retry immediately, and the later dialog still omits the blepsis explanation (`slots/fallback-gate-final-shape.md:13`; `forks/fallback-gate.md:35,39`). The first denial delivers instructions to the agent, not proof that the operator received or answered them.

2. “Unchanged 4a” needs adjustment for O3. Approval comes from the user reply, not a call prompted by hook ask (`slots/fallback-gate-final-shape.md:15,17`). Keep the reply approval separate from any PostToolUse marker. The existing user-input handler is a checkpoint pattern, not an implemented browser gate (`.claude/hooks/userprompt/userprompt-controls.ts:87-112`). Prove the new reply path before handoff.
