# Brief: leaf draft review, design-lane-runs, slot B

You are slot B. Review the six leaf drafts under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c9971871-f9dc-47c4-bc19-10c72da8d210/scratchpad/drafts/ (each <slug>/ISSUE.md and <slug>/<slug>/{brief.md,design.md,readiness.yaml,state.yaml}). Context you hold: the forks and final checks of this chart. Charting proofs: /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-lane-runs/forks/charting-proofs.md. Shapes audit rules: /home/ivan/.claude/skills/chart-issues/assets/shapes.md, section "## Preflight and validation" only. Reading rule as before.

Read as the implementer. Report defects only, each with evidence (path, function) and the fix:
- a done-criterion that cannot be met within the leaf's owned surfaces, names a test file, assertion or count, cites a merge_checks command without naming the property no smaller test proves, or rests on no charting proof;
- a binding decision missing, misquoted or contradicted (locks in forks/seed-decision-73{4,5,6}.md are copied whole and never changed);
- a consumer of changed state missed, or an "Open for the plan" that should be a decision;
- a cross-leaf dependency that needs blocked-by.
Under 500 words total.

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-lane-runs/slots/leaf-review-B.md, then run: hc send t1xr "done B: leaf review written"
