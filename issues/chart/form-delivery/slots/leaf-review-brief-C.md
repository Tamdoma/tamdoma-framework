# Brief: shape 3 check and leaf review, chart form-delivery, slot C

You are slot C, a consultant to the chart door (slot A, hc address t3k) in the framework repo /home/ivan/Work/infra/tamdoma/framework.

Reading rule: read process text by named section for the step you answer; locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Task 1: focused check of shape 3

Check /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/website-proof-final-shape-3.md, corrections [S3-1] to [S3-10], against the live code, as you checked shape 2. Disagreements only, each with evidence (path and section or function, or a command you ran with its result); "none" for a correction you accept.

## Task 2: leaf review as the implementer

Review the draft leaf at /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/541c57df-23f0-4b2f-a0b9-3496fca96c0c/scratchpad/leaf/form-delivery/: ISSUE.md, website-form-closure/brief.md, design.md, readiness.yaml, state.yaml. Read it as the agent that must implement it on the framework's default branch. Return disagreements with evidence: a done-criterion you cannot fulfil within the owned surfaces, a criterion that names a test file, assertion or count, a binding decision the design lacks or contradicts, an "Open for the plan" that hides a decision the charter must make, a consumer of a changed state the architecture misses, or a pre-existing key part with no proof. Do not edit the drafts.

Operator instruction in force: do not read .env files or Formspark tokens.

## Return

Write Task 1 to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/website-proof-final-check-3-C.md and Task 2 to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/leaf-review-C.md, then run: hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/leaf-review-C.md"
