# Final-shape check brief: seo-audit-pipeline, slot B

Round: A's autopilot picks for the four forks of this chart, one proposed final shape per fork. The corrections and the combined mechanisms are under each file's `## Taken`:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/forks/orphan-rule.md (reachability with the all-node short-export start rule, the cause field, `Follow` required, robots columns optional)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/forks/ingest-runner.md (one script, literal facts only, Extraction Notes cut, recordings kept as triage evidence, all orphan prose owned by this leaf)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/forks/wrangler-config.md (smol-toml and jsonc-parser declared, not native Bun parsers, because of the engine floor and `root-files.ts:602-608`; discovery beside dist; the extension default removed)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/forks/promotion-consumers.md (#693 closed as delivered by 25ea36ea5, no leaf)

Run one focused check: does any final shape contradict inspected evidence, leave an implementer guessing, break a consumer, or conflict with another fork or a signpost lock? Return disagreements only, each with evidence (path:line or command result) and the smallest fix. Write "no disagreement" for a fork you accept. Standing dissents already recorded in the files need no repeat unless you have new evidence. Keep it under 30 lines.

Read-only: write nothing in the framework repo or any consumer checkout. Scratch only under /tmp/seo-audit-b/. No seo-spider, claude -p, Bun version downloads, CPU load generators or framework:verify.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/slots/final-check-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/slots/final-check-B.md"
