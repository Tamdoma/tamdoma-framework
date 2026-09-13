# Brief: skill-dispatch-rule

## What
Framework skills dispatch through the Skill tool. The rule `skill-invocation-non-canonical` and the `SPAWN_LANE_UNAVAILABLE` code are deleted. pretool-skill plus the handoff validator is the gate; no spawn ledger exists on the Skill lane. One live dispatch in a fresh session proves a forked skill starts with its injected context and writes its declared output.

## Why
Today the rule blocks every Skill call unconditionally at priority 19, so nothing built in the two previous leaves can run for real.

## Done-criteria
1. `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` is deleted, its registration in engine.ts removed, and no source or doc references `SPAWN_LANE_UNAVAILABLE`.
2. pretool-skill validates the handoff, opens the declared-output window and creates output dirs for every Skill call whose argument is a handoff path; no admission ledger is consulted. Tests assert a valid handoff is allowed and an invalid one blocked with the named error.
3. Smoke dispatch: in a fresh session after merge, the operator dispatches one skill (write-content route default on a fixture project, or a script-lane skill) through the Skill tool. The leaf records the handoff path, the replay-injection output and the resulting log path in the leaf log. This step is operator-run and is recorded before the leaf is marked done.
4. The Agent-lane rules still exist and still apply to Agent calls; they are not touched here.
5. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
