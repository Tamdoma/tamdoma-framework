Chart pass, fork `process-shape` of issues/chart/satellite-network-simplify, repo /home/ivan/Work/infra/tamdoma/framework at HEAD 58f525efb. Three reviewers answer independently (A, B, Fable). Do not read machinery-A.md, machinery-B.md, machinery-fable.md. Do not edit the repo. Research only.

Read first: issues/chart/satellite-network-simplify/CHART.md and forks/process-shape.md (current carries and findings).

Operator corrections, verbatim, binding:
- 2026-09-25: "S2 - what do you mean call claude api directly? We're using a subscription and not moving to API pricing."
- 2026-09-25: "Maybe there is a better way to make it function with the current writing skills? The subcommands no allow for conditional loading of scripts and libraries. Look into that. Consult with both consultants. The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."

Constraint: framework machinery (hooks, Skill lane, handoff, inject-context, routes, batch/parallel lanes, script lane contract) stays unchanged for the whole framework. Optimize the satellite blueprint and its skills to fit it. No paid API.

Machinery to inspect:
- .claude/workflow/skill-shape-contract.md (routes, context_loading, local planning, `lane: script` at :75, Step 0 library discovery :77-79, unit-execution :125-135).
- .claude/workflow/orchestrator/invoke-contract.md (:10 Skill lane, :130-132 posttool advance and parallel-worker-done, script lane, :146+ unit-execution dispatch), parallel.md, batching.md.
- .claude/skills/_shared/scripts/inject-context.ts (route resolution :118-128, batch units/repairs :132-157, context_loading libraries :176-187).
- .claude/workflow/scripts/contracts-verify.ts:296-310 (SCRIPT_LANE_SKILLS audited set).
- Existing batch skills: write-batch (parent write-content), dev-extract-batch, design-compose-batch; write-content SKILL.md:169-194 unit_execution/parallel flags.
- Satellite writer: .claude/skills/write-satellite-content (SKILL.md frontmatter, routes default: phases/per-site, subroutines/targeted/page-kind-*.md, prep/, finalize/, validation/). Note model/effort in its frontmatter.
- Blueprint .claude/workspaces/seo/blueprints/satellite-network.md and the other per-site phase skills.
- Known live bugs in the batch lane: issues/seeds/55-*.md, 56-*.md (#55 nothing emits work.items; #56 guard blocks make-batch-handoffs.sh) and per-site phase advance #48.

Answer:
1. What the existing machinery already offers that fits satellite work: conditional subroutine/library loading by route or by work item unit_type, batch skills, parallel lane completion, script lane. Cite file:line.
2. Writing: the best way to produce satellite page prose on the subscription with the current writing skills. Options include: current per-site fork; a satellite batch skill (parent write-satellite-content, units = page kinds, items = pages across sites); reusing write-content/write-batch; routes per page-kind group. For each: sessions per 10-site network (~12 pages/site), context loaded per session, how phase completion advances (does it avoid #48?), what #55/#56 do to it, and quality/consistency risks (voice per site when pages of different sites share a session).
3. Deterministic phases (persona, IA, schema, link allocation, image slots, anonymize, audit, status, deploy): which machinery lane fits each without changing machinery. Is adding skills to the audited script-lane set a machinery change or a normal use? If script lane is off limits, what is the cheapest fork shape (route loading only a thin run-script subroutine, model/effort frontmatter)?
4. Recommended satellite shape under these constraints: phase list, lane per phase, sessions per 10-site network, which reports it resolves or leaves.
5. Disagreements with the current forks/process-shape.md findings, with evidence.

Short, concrete, file:line. Write to the exact output path given. Reply only with that path.
