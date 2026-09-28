# Consultant prompt: content lane, batch-lane core design, chart split

Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD 58f525efb. Read only; write only your output file.
Chart: issues/chart/satellite-network-simplify/ (CHART.md, forks/process-shape.md, slots/machinery-merged.md, slots/machinery-rebuttal-B.md, slots/batching-*.md).
Related charts proposed (Q3 approved): C1 satellite-network-simplify; C2 phase-completion (#48 #51); C3 batch-and-bash-lane (#43 #55 #56); C4 update-ownership (#45 #66); C5 template-family-hero (#54); C6 website-path-contracts (#57). Seeds: issues/seeds/.

Locks: subscription only, no paid Anthropic API calls. Operator: "The machinery has to stay the way it is for the entire framework, so optimize around that." Q1 taken: 8-step network shape (deterministic work in scripts behind one thin fork Skill call per network phase). #58 closed.

Verbatim operator answers 2026-09-25:
- "5b - parallelization counts in optimal context by batching. Check that first and challenge me if needed"
  (5b = content written through the batch lane: a satellite batch worker, parent write-satellite-content, page-kind units, instead of one per-site writer Skill call per site.)
- "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
  (6a = bug fixes to the existing batch lane are allowed, in chart C3.)
- "3 - yes, but check if my answers change or add to the charts with new forks"

Answer independently, cite file:line, under 90 lines:

L1 Check the operator's Q5 claim. Does batching give better parallelism and better context than one per-site writer Skill call per site, for 10 sites x ~12 pages? Check how many same-name Skill forks Claude Code runs at once, what slots can render, what each worker's context holds, site/voice containment, total sessions, wall time. Where the claim is right say so; where it is wrong or has a cost, challenge it with evidence.

L2 Core design of the batch lane. For each known defect (#43, #55, #56, plus those in machinery-merged.md "Broken or unproven" and machinery-rebuttal-B.md D1-D3), say whether it is a symptom of a core design choice. Name the smallest core redesign that removes each defect class while the lane keeps its contract for the whole framework (prep -> slot workers -> finalize -> gate, handoffs naming the real worker, slot pool). Distinguish bug fix, core design fix, and out-of-scope redesign. No new general workflow engine.

L3 Chart impact. Given Q1 A, Q5 B, Q6 A-with-core-design, Q3 A: which charts change scope, which new forks appear (in which chart), and which real dependencies now order work (for example C1 content on C3).
