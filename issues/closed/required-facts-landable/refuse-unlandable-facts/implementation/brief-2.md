# 1. Goal
D5/C4: teach the universal name rule and operator ownership in prep instructions.

# 2. Numbered acceptance criteria
1. prep.md § Editorial direction says a required fact may name only proper nouns every planned page of that site can carry.
2. If a real service-area region is absent, the operator adds it to geography.service_area in network config; prep narrows/rephrases unlandable facts rather than editing config, and retains operator-required scope facts.
3. Existing gate instructions remain accurate. New diagnostic has DIRECTION_INVALID prefix and DIRECTION_UNLANDABLE_FACT code with site, direction file, fact index, and noun. No instruction to repeat stock wording.

# 3. Read-first list
Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md and .claude/skills/write-satellite-content/subroutines/phases/prep.md § Editorial direction. Use the neighboring gate instructions as style reference.

# 4. Change list and needed interfaces
Wave 1 U2. Own only .claude/skills/write-satellite-content/subroutines/phases/prep.md. No shared resources or prerequisites. Creation e1b2c6171721f481ccb5a77bd5f87e34e4898feb, worktree /home/ivan/.akrogon/worktrees/framework/refuse-unlandable-facts-u2.

# 5. Do-not, reasons and exceptions
Never use git stash: all worktrees share it. For base comparison use another worktree. To set work aside commit WIP, then soft-reset to the creation commit and return one final unit commit. Do not change/add tests, phase state, external artifacts or unrelated code. If an interface, scope or planned test is wrong, return a mismatch with evidence and the smallest brief correction, not an unauthorized fix. Do not duplicate this rule into other docs. Do not widen into new instructions for writing or publishing.

# 6. Ordered steps
1. Add clear rule and operator action in Editorial direction (C4).
2. Read the edited section; check diff and commit only prep.md. Advisory: one file, about 6 turns.

# 7. Commands
No dependency-using tests for this semantic doc proof. Read the edited section and inspect git --no-pager diff --check and diff for the owned file.

# 8. Done-when, evidence and report
Return one commit and the meaning of the edited instructions. C4 is reviewed by the parent and B, not a wording test.
Changed files and reasons: <paths and why>
Tests run: <commands/results, kept check lines>
Known limitations: <limitations or none>
Unverified criteria: <criterion/reason or none>
