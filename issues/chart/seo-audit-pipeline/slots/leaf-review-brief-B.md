# Leaf review brief: seo-audit-pipeline, slot B

Review each draft leaf as the implementer who will build it from these files alone:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/cbbeeddf-618e-4955-99db-da81d63382ca/scratchpad/leaves/followed-orphans/ (ISSUE.md, followed-orphans/brief.md, design.md, readiness.yaml)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/cbbeeddf-618e-4955-99db-da81d63382ca/scratchpad/leaves/ingest-runner/ (same files)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/cbbeeddf-618e-4955-99db-da81d63382ca/scratchpad/leaves/wrangler-config/ (same files)

The binding picks are under each design's "Binding decisions, verbatim" and in /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/forks/*.md. Check: can every done-criterion be met inside the leaf's owned surfaces; does any criterion name a test file, assertion or test count, or rest on a count or text match standing in for a model's choice; does any criterion's pre-existing part lack a proof in readiness.yaml; does any design line leave the implementer guessing, contradict inspected code, or break a consumer the design does not name; do the three leaves conflict.

Return disagreements only, each with evidence (path:line or command result) and the smallest fix. Write "no disagreement" for a leaf you accept. Standing dissents already recorded need no repeat unless you have new evidence. Keep it under 30 lines.

Read-only: write nothing in the framework repo, the scratchpad drafts or any consumer checkout. Scratch only under /tmp/seo-audit-b/. No seo-spider, claude -p, Bun version downloads, CPU load generators or framework:verify.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/slots/leaf-review-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/slots/leaf-review-B.md"
