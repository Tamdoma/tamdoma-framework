# Does the argument-kind fix stay with the fixer?

## Question
Q2: #6/#10/#11 were locked to a fixer on 2026-09-15 (issues/chart/skill-lane-argument-kind/forks/disposition.md). At HEAD nothing landed: 80 SKILL.md files still carry `${ARGUMENTS#/}` and no `argument-kind` exists. Q1-A edits the same 71 frontmatters. Keep the lock and coordinate (A), or release the argument-kind contract into this handoff as its own leaf (B)?

### Carries
- Operator 2026-09-15: "No, don't file the issue because I've given it to the fixer directly."
- argument-kind-contract.md Taken: static `argument-kind: positional | handoff`; foreclosed file-existence guard, `|| true`, third shell line.

## Findings
- (both) Not landed at HEAD (grep 2026-09-18). Docs confirm `${ARGUMENTS#/}` is never substituted (skills.md: the skill system "implements its own simpler substitution mechanism").
- (B) R6: keep prior intake separate; coordinate same-file edits.
- (A) A handoff skill's injected `!` lines currently fail at startup on the Skill lane (#6), so Q1's acceptance run on a real fork is preempted until the argument-kind fix lands somewhere.

## Taken
Operator 2026-09-18: "2 - we need to fix it here. What is a fixer?"
- B: release the argument-kind contract into this handoff as its own leaf under the settled design (argument-kind-contract.md Taken). Reason: the 2026-09-15 hand-off outside akrogon never landed. Foreclosed: waiting on the outside fix; coordination-only. Supersedes disposition.md option A for #6/#10/#11: completion owner moves to this handoff.
