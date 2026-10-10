# Leaf review brief, slot B
Review each draft as the implementer who will receive it. Edit nothing but the return file.
Drafts: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a197a66e-a9b0-4348-8cd5-2477c95059c4/scratchpad/leaves/formspark-api/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a197a66e-a9b0-4348-8cd5-2477c95059c4/scratchpad/leaves/formspark-api/formspark-integration/{brief.md,design.md,readiness.yaml,state.yaml}, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a197a66e-a9b0-4348-8cd5-2477c95059c4/scratchpad/leaves/formspark-api/formspark-build-wiring/{brief.md,design.md,readiness.yaml,state.yaml}.
Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/formspark-api/CHART.md, proofs.md, forks/*.md (Taken and amendments), slots/system-review-merged.md. Shapes and rules: /home/ivan/.claude/skills/chart-issues/assets/shapes.md (Leaf files, readiness.yaml, Preflight and validation) and standing-design.md.
Check, with file:line evidence from the framework repo:
- Each done-criterion is observable, fulfillable within the leaf's ownership and dependencies, and names no test file, assertion or test count.
- Every binding decision has a home or explicit exclusion; nothing contradicts a Taken answer or amendment.
- Named surfaces exist and are complete (missed callers of form-access-key.txt, forms_source_ref, the runner/profile mechanics for a no-auth bearer integration, the right route position for prep/forms-provision given when rendered forms and offers are known).
- The cross-leaf interface (input shape, exit statuses, receipt schema) is sufficient for formspark-build-wiring.
- Readiness grants, retained fixtures and proofs match the shapes and cover every external operation the briefs name.
Return disagreements only, each with evidence and the exact correction. Write "None" if none.
Return to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/formspark-api/slots/leaf-review-B.md
