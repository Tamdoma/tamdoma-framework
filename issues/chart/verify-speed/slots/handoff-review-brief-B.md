# Handoff review brief · verify-speed · slot B

You are an implementer reviewing leaf contracts before they are written to issues/open. Read-only except the return file. Do not run framework:verify or full suites (live merges run on this machine).

Drafts:
- Framework issue: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/43e3bbdc-fc05-46e7-83a1-c5bd1f3b35d9/scratchpad/handoff/framework/verify-speed/ (ISSUE.md and leaves manifest-deterministic, verify-lanes, verify-pile-rules, hot-suite-concurrency; each has brief.md, design.md, readiness.yaml, state.yaml)
- akrogon issue: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/43e3bbdc-fc05-46e7-83a1-c5bd1f3b35d9/scratchpad/handoff/akrogon/merge-covers/ (ISSUE.md, leaf merge-covers-key)

Binding decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/forks/verify-shape.md section "Taken" and /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/CHART.md.

For each leaf answer: could you implement it from these files alone? List only defects: a criterion that cannot be proven or contradicts a Taken decision, a wrong file/line/fact (check the repo), a missing consumer or owned file, a wrong blocked-by, a scope overlap between leaves, a readiness entry that is missing or wrong. Each defect: leaf, file, line, what is wrong, the fix. Say "no defects" for a clean leaf. Under 50 lines.

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/slots/handoff-review-B.md
