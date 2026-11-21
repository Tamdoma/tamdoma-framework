# Brief: focused final-shape check after the leaf review, review-copy-cost, slot C

You are slot C. Round: leaf review fold, A's picks 2026-11-19. Check only the two contract changes below, against main. Report "holds" or a concrete defect with evidence (path:line) and the fix, under 250 words.

1. Agent lookup, marked "Correction 2026-11-19 (A's, after the leaf review" in /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/forks/agent-launches.md, built into /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f7dec3d7-bcb3-4d24-97c5-b177902da457/scratchpad/drafts/review-cost-groundwork/undeclared-agent-refusal/{brief.md,design.md,readiness.yaml}. Questions: does the skill registry on main expose `context: fork` and `background` per skill so the filter is buildable; is a forked skill's Agent call's `agent_id` unbound in hook state while it runs, so the open-dispatch path is the one reached.
2. No re-record on a pin move, marked the same way in forks/review-pin.md, built into /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f7dec3d7-bcb3-4d24-97c5-b177902da457/scratchpad/drafts/review-cost-runs/review-pin-test/{brief.md,design.md,readiness.yaml}. Question: does any check on main compare a recording's pin with the live pin in a way recorded-pin-tests does not cover, so a moved pin would still fail without a re-record.

Other corrections from the same fold are restatements and are not under check. Do not read the other slot's return.

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/slots/leaf-final-check-C.md, then run: hc send t1xr "done C: leaf final check written"
