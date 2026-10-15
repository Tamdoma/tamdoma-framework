# Typo hint

## Question
Q4. Under open categories, does an unfamiliar category get a did-you-mean advisory, and against what?

## Findings
- Allowed results can carry an advisory the agent sees (`.claude/hooks/index.ts:297`, `validate-spec-path.ts:650`) (A,C).
- B: a static suggestion list ages and warns on legitimate new names. C, A: a typo folder silently splits a tree and exact-path consumers miss it.
- A proposed comparing against sibling folders that exist on disk, so no list is kept (not yet reviewed by B and C).

## Taken
Operator 2026-10-13: "4a |". 4a: when an allowed write creates a new category folder whose name is within a small edit distance of an existing sibling folder in the same lane, the result carries an advisory naming that sibling. Never a block, no static list. A new name with no near sibling gets no advisory.
