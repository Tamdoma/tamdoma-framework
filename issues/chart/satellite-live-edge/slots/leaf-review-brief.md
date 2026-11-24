# Leaf review brief: satellite-live-edge (slots B and C)

You are slot B or slot C, as your prompt says. Write <X> below as your letter.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You may read code and docs you need as evidence under the same rule.

## Read

Draft contracts (scratchpad, not yet handed off):

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1825f725-ae5a-4a59-918f-bf60c97f49b9/scratchpad/sle/EPIC.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1825f725-ae5a-4a59-918f-bf60c97f49b9/scratchpad/sle/renewal-shown-ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1825f725-ae5a-4a59-918f-bf60c97f49b9/scratchpad/sle/purchase-preflight-ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1825f725-ae5a-4a59-918f-bf60c97f49b9/scratchpad/sle/renewal-at-approval/{brief.md,design.md,readiness.yaml,state.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1825f725-ae5a-4a59-918f-bf60c97f49b9/scratchpad/sle/preflight-before-spend/{brief.md,design.md,readiness.yaml,state.yaml}

Locks: the forks' `## Taken` (copied into each design), signposts 1a, 3a, 4a, 7a, 8a, N2 pending, N5 observed denied, the Take rule. This review is also the focused check of two peer-proposed additions adopted after the final-shape check: the gate's totals refusal and the intent-path halt.

## Task

Review each draft as the implementer who must build it from these files alone: a done-criterion you cannot fulfil inside the owned surfaces, a guess the design leaves you, a contradiction with code you can cite or with a binding decision, a missing owner, or a criterion that names a test file, assertion or test count. Give each disagreement with evidence (path and symbol, or URL and date) and the smallest fix. Do not re-argue a pick recorded as your standing dissent. Write "none" for a leaf with no disagreement.

## Return

/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/leaf-review-<X>.md

## Report

After the file is written, run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/leaf-review-<X>.md"
