# Brief: final-shape check and leaf review, deploy-account-binding (seat B, C or D)

Reading rule: read by named section, bounded output, read held content at most once, name sections, never line ranges.

Part 1, focused final-shape check: read /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/forks/purchase-binding.md section Taken. Check it concretely against deploy-core.ts `prepareRun` and its callers, the tests that pin current halts, and the docs that describe deploy-time picking. Report concrete defects with file and function and exact replacement wording. Do not reargue the picks.

Part 2, leaf review as implementer: drafts under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/18bc70d0-f2b3-4e27-9814-97336048e14f/scratchpad/dab/ (ISSUE.md; purchase-account-deploy/brief.md, design.md, readiness.yaml, state.yaml). Disagreements only: a criterion that cannot pass or be proven in ownership; one naming a test file, assertion or test count; a missing binding decision or owned surface; an unnamed consumer whose precondition changes. Give exact replacement text.

Under 30 lines total; "none" per part if none. Do not edit the drafts.

Return path: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/slots/final-and-leaf-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/slots/final-and-leaf-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/slots/final-and-leaf-D.md. Then run exactly one shell command: hc send t3k "done <your seat letter>: <your return path>". Edit no other file.
