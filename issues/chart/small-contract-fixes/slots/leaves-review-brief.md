# Leaf review brief: small-contract-fixes (slots B and C)

You are a consultant to the chart-issues door (seat A, hc terminal t1xr) under Full autopilot. Edit no file except your return file. Do not commit.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Inputs

Draft leaves (scratchpad, not yet handed off):
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a3b677bd-74cf-4965-b97e-58e614058aec/scratchpad/leaves/resolver-workspace-gate/ (ISSUE.md; resolver-declared-workspace/brief.md, design.md, readiness.yaml, state.yaml)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a3b677bd-74cf-4965-b97e-58e614058aec/scratchpad/leaves/spider-crawl-outcome/ (ISSUE.md; spider-derived-crawl-status/brief.md, design.md, readiness.yaml, state.yaml)

Decisions they carry: /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-contract-fixes/forks/resolver-workspace.md and forks/crawl-outcome.md (`## Taken`).

## Task

Review each draft as the implementer who will plan and build it. Return disagreements only, each with evidence (path, function, command): a done-criterion that cannot pass within the leaf's ownership, a wrong fact, a missing consumer of changed state, a binding decision without a home, a criterion that names a test file, assertion or count, or anything that would make you guess. Say "none" for a leaf you accept. Under 30 lines.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/small-contract-fixes/slots/leaves-review-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
