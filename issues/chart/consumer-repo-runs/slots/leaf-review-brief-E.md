# Leaf review brief: consumer-repo-runs, slot E

You are slot E. Review the two draft leaves before handoff:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ce194825-a07f-49b2-9f7c-0acfabc94890/scratchpad/drafts/verify-history-free/ (ISSUE.md, verify-history-free/{brief.md,design.md,readiness.yaml,state.yaml}), #690
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ce194825-a07f-49b2-9f7c-0acfabc94890/scratchpad/drafts/pages-wrangler-home/ (ISSUE.md, pages-wrangler-home/{brief.md,design.md,readiness.yaml,state.yaml}), #692

The binding picks and the corrections that came from your final-shape check are in ../forks/verify-history.md and ../forks/pages-wrangler-home.md (`## Taken` and the Correction blocks). Do not reopen those picks.

## Task

Find concrete defects only:
1. A done-criterion that is not observable, names a test file as the criterion, cannot go red first, or misses a case a binding decision requires.
2. A What item or design line that contradicts a binding pick or correction, or a lock it carries.
3. A caller, test or script the leaf will break that the design does not own or name.
4. A proof record whose result or limits overstates what was observed.

For each: the leaf, the line quoted short, evidence (path:line or command result, date), and the smallest fix. Write "no defect" for a leaf with none. Under 30 lines. Read-only. Scratch only under /tmp/consumer-repo-runs-e/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/leaf-review-E.md, then run:

hc send t1xr "done E: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/leaf-review-E.md"
