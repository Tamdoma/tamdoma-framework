# Fork: production-gain

## Question

The destination now aims at production capture speed, and the verify gain is about 0 s (spawn-cost Findings). Is the per-tab blepsis session (spawn-cost 1a) still the right work for that destination, and what measurement settles the Fog (gain on a real site) before a leaf is written: keep 1a as taken, measure first then decide, shrink to a smaller change, or drop the chart?

### Carries

- Operator 2026-10-18: "We're searching for the most elegant systemic issues. Always better to remove redundancies and complicated code first before adding and stacking new code."
- Taken: forks/spawn-cost.md (1a, 2a, 3a) with its binding avoidance mechanisms.

## Findings

Merged notes with tags: slots/gain-merged.md (A,B,C notes and rebuttals). Framework 7aeed8d54, blepsis 5126527, 2026-10-19.

- Production capture callers serve a local build and capture one route and width at a time (A,B,C); the Fog's "real pages load slower" is page weight on loopback, not network (C).
- C probes: fixture 53.0 s wall, 556 ops; heavy synthetic page 72 ops per route-width, navigate still about 391 ms. Op count per route-width is bounded; share falls as pages get heavier (C).
- A real built site exists on this host: Stopsol/website/dist, 34 HTML pages (A).
- Split: keep 1a now (A), measure with a timing shim plus same-day overhead (C), or measure with a scratch session prototype in paired runs (B).
- `measureRouteExtras` re-opens the same page once per route-width, about 0.78 s each on the fixture (C); folding it is a behavior change whose equivalence needs full output equality (B).

## Taken

Operator 2026-10-19: `1a | 2a | 3a |` (after "elid" and "elid, dumb it down").

- 1a: measure before building. One timed capture of a real built site on this host (Stopsol/website/dist) with a shim logging each blepsis op and its duration; no code change. Remote fonts or scripts the site loads during the capture are accepted.
- 2a: build the spawn-cost 1a session only if removable spawn time is at least 20% of capture wall time, counted at the cautious 45 ms per op. Below that, the session is dropped.
- 3a: remove the second page visit (`measureRouteExtras` re-opening the same URL) as its own first leaf; it counts only if every screenshot and measured JSON stays identical (except `timings` and the per-run loopback origin).

Measurement (1a), A, 2026-10-19 19:28-19:35 UTC+2, framework 7aeed8d54, blepsis at /home/ivan/.local/bin/blepsis, host 32 cores under load (load average 28-40 from running leaves, so op times are inflated):
- Workload: scratch copy of /home/ivan/Work/personal/Stopsol/website/dist (34 routes, 8.1 MB), `.build-origin.json` and `.build-published.json` rewritten in the copy only with build_id `measure-1` and the 34 routes; run `bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <scratch handoff> --out <scratch out>` with a PATH shim logging each blepsis op, its duration and exit code.
- Result: exit 0, 34 routes x 2 widths captured, 436.9 s wall, 3,860 blepsis ops (56.8 per route-width), op durations summing 424.2 s, no failed op. eval 2,031 (avg 91 ms), press_key 875 (92 ms), navigate 136 (477 ms), open_tab 136 (148 ms), set_viewport, set_script_enabled and emulate_media 136 each (90-104 ms), stop 137 (70 ms), reload 68 (202 ms), screenshot 68 (181 ms).
- Bar 2a: 3,860 x 45 ms = 173.7 s = 39.8% of wall. Passes; the spawn-cost 1a session is built.
- Second visit (3a): 68 extra open_tab, navigate, set_viewport, 2 eval and stop, about 1.0 s per route-width by the averages, about 67 s (15%) of this run.
- Limits: one run on a loaded host; the removable share is arithmetic at 45 ms, not an observed session run; remote assets the site loads were fetched as in any capture. Scratch files are deleted after handoff.

## Operator change D1 (2026-10-19)

Trigger: single-visit failed criterion 3 (issues/open/capture-visit/single-visit/implementation/report.md). Stopsol is not repeatable on identical code (two base runs differ on 54 of 68 PNGs and 57 of 68 JSONs) and the moved evals sample animated pages about 10 ms earlier, so 483 of 138,394 stable fields shift. The session transport shifts op timing by about 45 ms per op, so it would fail the same check.

Operator: "d1 o1". Value equality (PNG bytes, measured JSON except `timings` and the loopback origin) is proven on the storefront fixture only. A Stopsol capture proves completion (exit 0, every route, width and file present) and records wall time; it compares no values. Applied to single-visit as brief change W4; the session-transport leaf is written with the same rule.
