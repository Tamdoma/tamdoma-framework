# Final-shape check and leaf review, chart ecommerce-keywords, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Under full autopilot A picked both forks. This one exchange does two jobs.

1. Final-shape check: read the Taken sections of /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/forks/keyword-ownership.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/forks/keyword-check.md. Report only where a pick's mechanism or contract is wrong, conflicts with a lock, signposts (issues/chart/ecommerce-keywords/forks/signposts.md "## Taken") or another pick, or misattributes your position. Standing dissents are recorded; repeat one only with new evidence.
2. Leaf review as an implementer: read every file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/slots/leaf-drafts/keyword-ownership/ (ISSUE.md, and for each leaf brief.md, design.md, readiness.yaml, state.yaml). For each leaf: can every done-criterion be fulfilled inside the owned surfaces; does any criterion name a test file, assertion or test count, or claim repo health; does any criterion rest on something existing before the leaf that has no proof in readiness.yaml; is any binding decision missing from a design; is a consumer of changed state missed; is a live-run criterion fair (shared resource named, no session count in the criterion); is anything in What not covered by a criterion, or a criterion outside What. Check claims against the code at HEAD 970a4c8d42.

Return disagreements only, each with evidence (path and section, or command and result) and the exact change you propose, under 50 lines. Say "none" for a part you accept.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/slots/leaf-review-B.md"
