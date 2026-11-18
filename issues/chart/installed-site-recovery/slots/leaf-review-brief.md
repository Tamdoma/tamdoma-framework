# Leaf review: installed-site-recovery

You are a consultant on a chart door (chart-issues skill). Your slot letter is in the prompt that sent you here (B, C, D or E). Work read-only: edit no repo file and no draft; write only your own return file.

## Task

Review every draft leaf under `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/e73e959e-6c07-43fc-acbe-a67d0e40a416/scratchpad/isr/leaves/` (seven folders, each with `ISSUE.md` and `<leaf>/{brief.md,design.md,readiness.yaml,state.yaml}`) as the implementer who will build it from these files alone at head `def6a2465a`. Decisions are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/forks/recovery-shape.md` `## Taken`, including the correction; do not reopen them.

Return disagreements only, with file:line evidence, per leaf:
- a done-criterion you cannot meet inside the leaf's ownership, or one that names a test file, assertion or count;
- a wrong file, function, path or command name;
- a consumer of changed state the design misses, or a stated consumer that is wrong;
- an `Open for the plan:` you can settle now from the code;
- a binding decision missing or misapplied.

Say "no disagreement" for a leaf that holds. About 400 to 900 words in all.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges, for process text.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/slots/leaf-review-<your slot letter>.md`.
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
