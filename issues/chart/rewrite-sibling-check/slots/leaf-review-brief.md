# Leaf review brief: rewrite-sibling-check (#617)

You are reviewing one leaf draft as its future implementer and as a skeptic. Read:

- issues/chart/rewrite-sibling-check/slots/leaf-drafts/ISSUE.md
- issues/chart/rewrite-sibling-check/slots/leaf-drafts/rewrite-copy-review/{brief.md,design.md,readiness.yaml}
- the forks it copies: issues/chart/rewrite-sibling-check/forks/{sibling-owner.md,recording.md}
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md and the "Leaf files", "readiness.yaml" and "Preflight and validation" parts of /home/ivan/.claude/skills/chart-issues/assets/shapes.md

Report only concrete defects, each with path:line and a fix:

- a done-criterion you could not make pass inside the leaf's ownership, or one that names a test file, assertion or test count, or a merge_checks command
- a key part (something existing before the leaf builds) whose pass rests on no proof or only on a proof's limits
- a binding decision with no home or a contradiction between brief, design and forks
- a wrong file fact, a missing consumer of changed state, a recording left invalid, a grant bound that does not cover what the criteria need
- anything the implementer would have to guess

Do not restate agreement. Write to issues/chart/rewrite-sibling-check/slots/leaf-review-<X>.md and message `done X: <path>`.
