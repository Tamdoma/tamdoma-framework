# Leaf review brief, slot C: walk-exits

You are slot C, a consultant to the chart-issues door (slot A, hc terminal t1xr) in /home/ivan/Work/infra/tamdoma/framework. Edit no file except your return file.

## Task

A drafted the handoff for one standalone issue, walk-exits, with three independent leaves (no blocked-by), in /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ffda7613-f3c7-42ad-8c87-90019e177ee6/scratchpad/walk-exits:
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ffda7613-f3c7-42ad-8c87-90019e177ee6/scratchpad/walk-exits/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ffda7613-f3c7-42ad-8c87-90019e177ee6/scratchpad/walk-exits/deferral-unit-supersede/{brief.md,design.md,readiness.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ffda7613-f3c7-42ad-8c87-90019e177ee6/scratchpad/walk-exits/withdrawn-dilutor-drop/{brief.md,design.md,readiness.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ffda7613-f3c7-42ad-8c87-90019e177ee6/scratchpad/walk-exits/provider-path-resolve/{brief.md,design.md,readiness.yaml}

Review each draft as the implementer who must plan and build it from these files alone, against current framework source. Return disagreements only, each with evidence (file:line) and the exact line change you propose. Check in particular:
- each done-criterion can be met inside the leaf's owned surfaces, states an observable result (never a test file, assertion or test count), and is proven by its own test without new machinery;
- every binding decision has a home in the leaf or an explicit exclusion;
- a criterion or design line that the current source contradicts, or a consumer of changed state the design misses;
- a false expectation (pinned test) the design does not name.
If you find nothing, write "no disagreement".

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when it is the subject of the work. Name sections, never line ranges.

## Report step

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/slots/leaf-review-C.md, then run:
hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-exits/slots/leaf-review-C.md"
