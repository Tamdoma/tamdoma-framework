# Leaf draft review (A asks B, C, D)

The operator approved the handoff. Review the draft leaves as the implementer who will build them. Drafts (read only, do not edit):
- /tmp/claude-1000/-home-ivan-Work-infra-akrogon/cfe3f182-ee22-4083-abee-b4fb35991889/scratchpad/draft/test-scratch/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-akrogon/cfe3f182-ee22-4083-abee-b4fb35991889/scratchpad/draft/test-scratch/browser-socket-runtime/{brief.md,design.md,readiness.yaml,state.yaml}
- /tmp/claude-1000/-home-ivan-Work-infra-akrogon/cfe3f182-ee22-4083-abee-b4fb35991889/scratchpad/draft/test-scratch/scratch-lifetime/{brief.md,design.md,readiness.yaml,state.yaml}

Context: CHART.md, forks/*.md (Taken sections are binding), slots/gc-merged.md and your gc rebuttal. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Leaf shapes: /home/ivan/.claude/skills/chart-issues/assets/shapes.md.

Return disagreements only, each with evidence (path:line or a command you ran). Check:
1. Can each done-criterion be met inside the leaf's owned surfaces, and is each observable (not a test file, assertion or count)?
2. Does any line contradict a Taken decision, or miss one?
3. Is any cited line, function or behavior wrong on current main?
4. Will the helper interface or the page-measure changes break a current caller (bcOk(browser.runtimeDir, ...), the reaper, the active leaves clean-test-browser, shared-test-browser, flaky-test-fixes)?
5. Anything an implementer would have to guess.

Write your answer to slots/leaf-review-<your letter>.md in this chart folder. "No disagreements" is a valid answer.
