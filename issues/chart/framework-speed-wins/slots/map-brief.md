# Map brief: framework-speed-wins (slots B, C, D)

You are a consultant seat for the chart-issues door (A, t4vv) on chart `framework-speed-wins` in `/home/ivan/Work/infra/tamdoma/framework`. Work alone. Do not read other slots' `map-*.md`. Edit no file except your return file. Under 1,200 words.

## The ask (operator, 2026-12-06, verbatim)

"OK, ask the consultants to think extra hard and be very creative to find ways to optimize for speed without sacrificing quality and costs even more in the framework. Then chart it out on autopilot. Small to medium changes that will move the needle a lot."

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-speed-wins/INTAKE.md for the context and A's reading: (L) how fast framework work goes from leaf to landed, and (W) how fast the framework's own client runs go (blueprint walks, skills, batch work). Signposts in force: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-speed-wins/forks/signposts.md and semi-signposts.md.

## Think hard and be creative, then prove it

Find the few changes that save the most wall time per week, with quality held (the same defects are still caught, the same deliverables) and cost held or lower (model tokens, paid calls). Look past the obvious. Question whether a step needs to exist at all, whether two steps can overlap, whether work is redone across seats or rounds, whether a wait is spent idle, and whether a model call can become a script, or a script can become cached. Each candidate is a small or medium change (days, not weeks) that lives in this repo.

Measure before you claim. Use the records:
- `issues/timings.jsonl` (seat and phase times), `issues/verify-runs.jsonl` (verify runs, lanes, durations, reds), `issues/merge-attempts.jsonl`, `issues/log.jsonl` (phase moves, fix rounds);
- leaf folders under `issues/closed/` and `issues/open/` (`review-B.md`, `implementation/report.md`, `state.yaml` fix_rounds);
- `package.json` verify scripts and `.claude/hooks/scripts/run-verify-stages.ts`;
- for (W): walk and skill run records under `.spec/` or `workspaces/`, skill files under `.claude/skills/`, and transcripts if you can find their timings.

Already charted, not to be proposed again: lean-tests (test trims, verify-area-lanes, verify-area-collapse); the akrogon door's verify-fixture-builds (V2: build each test site once per run) and verify-input-cache (V3: skip a verify lane whose inputs are unchanged since a green run); the CPU cap (removed); the handed lean-* charts (read each `issues/chart/lean-*/CHART.md` Destination before proposing in its area). Earlier speed charts were handed off or closed (check-speedups, leaf-speed, merge-speed, merge-verify-time, verify-speed, website-speed, emdash-speed, test-cost, verify-time-tradeoffs). Check whether their leaves landed before proposing the same thing again. A change that must live in akrogon's own code: name it in one line under "for the akrogon door" and do not develop it.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-speed-wins/slots/map-<your slot letter>.md`:

1. Where the time goes: the top 5 sinks with numbers and sources (file and query, or file:line).
2. Candidates, best first, at most 8. Each gets an id (`<slot letter>1`, `<slot letter>2`, ...), with:
   - what changes (files);
   - the time saved per week, with how you computed it;
   - why quality holds (what still catches the same defects);
   - the cost effect;
   - size (small or medium);
   - what could break or come back later, and what removes it.
3. Forks: the material choices A must make between candidates, or inside one candidate, with options.
4. For the akrogon door: one line each, if any.
5. Rejected ideas: one line each, with the reason, so others do not redo them.

Then run `hc send t4vv "done <your slot letter>: <absolute return path>"`.
