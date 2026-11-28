# Leaf review brief: lens-review-wrapper (slots B and C)

Review the draft handoff as the implementer who will build it. Drafts (read all):

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a9fa7d73-5f2a-4627-bdc5-d320adb6686e/scratchpad/leaves/lens-review-wrapper/ISSUE.md`
- `.../review-html-no-store/{brief.md,design.md,readiness.yaml,state.yaml}`
- `.../review-image-kind/{brief.md,design.md,readiness.yaml,state.yaml}`

(`...` = `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a9fa7d73-5f2a-4627-bdc5-d320adb6686e/scratchpad/leaves/lens-review-wrapper`.) The decision they carry is `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/forks/review-fixes.md` section `## Taken`. Code is in `/home/ivan/Work/infra/tamdoma/framework` (main). Do not edit any draft or repo file.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the drafts and the code they name). Reads name sections, never line ranges, for process text. The shape rules for done-criteria are in `/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/shapes.md` section `## Preflight and validation` (second paragraph) and `.../assets/standing-design.md` section `### Standing design lines`.

## Task

Return disagreements only, each with evidence (file and function, or tier and source) and the concrete consequence for the implementer: a criterion that cannot pass within the leaf's ownership, a wrong red-first claim, a missed consumer or file, a test that would pass for the wrong reason, a criterion that names a test file or count, a conflict between the two parallel leaves, or a binding decision with no home. Say "none" if you find nothing. Keep it short.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/slots/leaf-review-<your slot letter lowercase>.md`, then run:

`hc send t1xr "done <your slot letter>: <your return path>"`
