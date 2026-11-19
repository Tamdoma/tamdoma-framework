# Leaf review brief: held-files, slot D

You are slot D. Review the two draft leaves as the implementer who will build them. Drafts (read every file):

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/42b9da38-f0e8-4e1f-98ca-afee92601cc1/scratchpad/held-files-drafts/crawl-project-strip/ (ISSUE.md, crawl-project-strip/brief.md, design.md, readiness.yaml, state.yaml)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/42b9da38-f0e8-4e1f-98ca-afee92601cc1/scratchpad/held-files-drafts/held-print-summary/ (ISSUE.md, held-print-summary/brief.md, design.md, readiness.yaml, state.yaml)

## Task

Return disagreements with evidence only: a done-criterion you cannot fulfil inside the leaf's owned surfaces, a criterion that names a test file, assertion or count instead of an observable result, a binding decision missing or misquoted, a consumer of changed state the design misses (file and function), an existing test the change would break that the design does not name, or anything that contradicts code at the framework repo HEAD (read-only re-checks allowed). For each, give the exact line to change and the replacement. Say "no findings" for a leaf with none. Under 30 lines. Write nothing outside your return file and /tmp/held-files-d/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your review to /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/slots/leaf-review-D.md, then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/slots/leaf-review-D.md"
