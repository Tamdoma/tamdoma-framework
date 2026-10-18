# Leaf review brief, slot B: framework-update-clean

You are slot B. Review the draft leaf contracts as the implementer who must satisfy them. Read-only: do not edit repo files or the drafts.

Drafts (scratchpad, final versions will be transferred into issues/open/framework-update-clean/):
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/fuc/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/fuc/retired-file-removal/{brief.md,design.md,readiness.yaml,state.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/fuc/release-workflow-strip/{brief.md,design.md,readiness.yaml,state.yaml}

Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/CHART.md and the Taken sections of its forks/ files (binding, A's autopilot picks after your rebuttal). Shapes rules in /home/ivan/.claude/skills/chart-issues/assets/shapes.md (sections "Leaf files" and "Preflight and validation"). Standing design /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Repo /home/ivan/Work/infra/tamdoma/framework at HEAD ef896529d. Blocking checks are in issues/config.yaml `checks` (merge_checks may not be cited). Autopilot: debate no, no seat block, no grants or needs.

Pay particular attention to:
- whether each done-criterion can be met inside the leaf's owned surfaces, and whether the retired-file-removal Open-for-the-plan questions hide a decision the implementer would have to guess
- whether the release-workflow-strip proof shows the workflow's publish step itself uses the shared builder (your R6 condition)
- the sources split: both leaves carry #250 and #255 because the issue is the one completion owner
- anything touching issues/

For each leaf return disagreements with evidence (path:line): a criterion that cannot be met within ownership or dependencies, a criterion naming a test file, assertion, count or merge_checks command, a missing or misstated binding decision, a wrong blocked-by, a wrong or missing owned surface, a proof route outside blocking checks or own tests. Say "no disagreement" where you accept. Number findings F1...

Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/slots/leaf-review-B.md

## Limits
- Never open, print, grep or list `.env` or `.env.*` files. Use `--exclude='.env*'` on any grep.
- Do not read `.spec/orchestrator`.
- Do not touch the akrogon worktrees, processes or panes.
- Make no outside calls and no commits.
