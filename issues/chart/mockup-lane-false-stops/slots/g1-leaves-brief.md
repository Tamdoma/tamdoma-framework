# G1 leaf review brief (slots B and C)

You are a charting consultant reviewing draft leaf contracts as the implementer who will receive them. Do not edit any file except your return file; the drafts are A's.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. Choose your own evidence; source code under study is the subject of the work and may be read in full.

## Drafts (three standalone issues, one leaf each)

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c4d36736-fa45-456d-b092-2cce5f00c548/scratchpad/g1/trailing-slash-outdir/ (ISSUE.md, output-dir-identity/brief.md, design.md, readiness.yaml, state.yaml) for #390
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c4d36736-fa45-456d-b092-2cce5f00c548/scratchpad/g1/hidden-tab-probe/ (controlled-probe-visibility) for #391
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c4d36736-fa45-456d-b092-2cce5f00c548/scratchpad/g1/review-halt-repairs/ (gate-repair-verdict) for #392

Context: the taken forks in /home/ivan/Work/infra/tamdoma/framework/issues/chart/mockup-lane-false-stops/forks/ (path-identity.md, visible-measurement.md, review-verdict.md) and the standing design at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Repo: /home/ivan/Work/infra/tamdoma/framework (checks: `bun run framework:verify:cheap`).

## Task

Read each draft as its implementer. Return disagreements only, each with evidence (path and function, tier) and the exact change you want: a done-criterion that cannot be met within the leaf's ownership, that names a test file, assertion or count, or that would pass while the bug stays; a binding decision missing from or contradicted by a design; a consumer of changed state not named; a wrong surface or function name; a missing `Open for the plan:`. Write "no disagreement" for a leaf with none.

## Return

Write to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/mockup-lane-false-stops/slots/g1-leaves-<your slot letter>.md (g1-leaves-B.md for B, g1-leaves-C.md for C). When done, end your turn.
