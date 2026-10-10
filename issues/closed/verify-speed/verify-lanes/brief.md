# Brief: verify-lanes

## What
`framework:verify:core` becomes `bun run --parallel --no-exit-on-error` over five lanes: `test:render-satellite`, `test:variant-review`, `test:cf-workers-deploy`, `test:audit-satellite-network` one each, and `framework:verify:rest`, which is today's core list minus those four, run `--sequential --no-exit-on-error` in today's order. `framework:verify` keeps fast before core inside the root-state guard. One recorded full run measures the result.

## Why
Core runs about 130 scripts one after another, about 31 minutes per merge (2026-10-07 merge logs; counts and times are historical, membership comes from the implementation base) (B). Four browser suites are about 76% of that. Run side by side, the longest lane sets the time: projected about 9.6 minutes (fast 109 s plus variant-review 469 s), a projection until measured.

## Done-criteria
1. Every script reachable from `framework:verify:core` on the implementation base, less any removal verify-pile-rules made with test-file coverage kept, is still reached by `framework:verify`, and no script is reached from two lanes; the four heavy suites are direct members of the parallel list.
2. A run where two lanes each have a failing script names both failing scripts, runs the scripts after each failure in its lane, and exits non-zero.
3. `emdash-kit` install, unit and e2e scripts stay in one lane in today's order.
4. The implementation report holds one recorded full `bun run framework:verify` on the leaf head: wall time, each lane's time, per-script `Done in` times sorted slowest first, host load (load average and running agent count at start and end), revision, Bun version and exit status, beside the about 31-minute serial baseline. A run near the baseline is reported as speed not met. This is a live run: only a whole run shows wall time under real load.
5. A shared-write overlap check across the five lanes lists every fixed path a script writes and shows no two lanes write the same one; a suite that fails only beside another is fixed in that suite, never by moving lanes back into sequence.
