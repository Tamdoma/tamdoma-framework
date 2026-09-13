# Brief: resume-gate-skill-lane

## What
`.claude/hooks/pretool/pretool-skill.ts` calls `validateResumeDispatch` from `validation/validate-orchestrator-work.ts` for every Skill call, passing the resolved handoff path and the skill name, and blocks with the returned message when it is not allowed. The Agent-lane hook is not touched. Afterwards the Workspace Resume State freshness gate applies to Skill dispatch exactly as it applies to Agent dispatch today.

## Why
The gate is enforced only inside `pretool-agent.ts:37-42`, which skill-lane-rebuild's agent-lane-removal leaf deletes. `compact-boundary-resume.md` already states the gate sits on the Skill lane. Without this leaf the gate lapses to the prompt-time warning in `userprompt-controls.ts`.

## Done-criteria
1. With workspace state `workflow_state: awaiting_operator_resume` and a missing, schema-invalid or digest-mismatched `resume-state.md`, a Skill call carrying a handoff path is blocked and the block output contains the `validateResumeDispatch` message; the test asserts the message text, not only the exit code.
2. With a fresh, valid resume-state artifact the same Skill call is allowed.
3. A Skill call for `admin-create-resume-state` is allowed regardless of artifact state.
4. Outside `awaiting_operator_resume` the gate is inactive on the Skill lane, matching `validateResumeDispatch` today.
5. `pretool-agent.ts` and `validate-orchestrator-work.ts` have no diff in this leaf.
6. The tests for criteria 1 to 4 live in the `<module>.test.ts` file that owns `pretool-skill.ts` after remaining-module-tests, on bun:test, spawning no hook against the checkout cwd.
7. `bun run hooks:selftest`, `bun run hooks:parity` and `bun run contracts:verify` exit 0.
