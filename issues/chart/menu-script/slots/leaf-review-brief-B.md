# Leaf review brief: scriptless-menu (slot B)

You are slot B. Review the draft leaf as the implementer who must build it: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/leaf-drafts/scriptless-menu/ (brief.md, design.md, readiness.yaml, state.yaml) and slots/leaf-drafts/ISSUE.md. Return disagreements only, each with evidence (file and function, or a command you ran): a done-criterion you could not meet inside the leaf's ownership, a binding decision misstated or missing, a consumer of changed state the design misses, a proof that does not reach a key part a criterion rests on, a criterion naming a test file, assertion or test count or citing a merge_checks command (`bun run framework:verify`), or anything that conflicts with the fork Taken (forks/menu-behavior.md Taken) or the signposts. Write "none" if you find nothing. Do not reargue the pick.

Rules the draft must meet: /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Leaf files" and section "Preflight and validation" (the implementer-audit paragraph); /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Reading rule: read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

SECURITY: never read .env files or token values. Read-only in the repo; scratch only under /tmp/claude-1000/.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/leaf-review-B.md"
