# Brief: first-paint-parallel-pairs

## What

Port the #757 parallel pool from Buffalo Exterminators commit f772a0b07 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show f772a0b07 -- <path>`) `scripts/verify-first-paint.js`: route x viewport pairs run `PARALLEL_PAIRS = 4` at a time in the one browser, each pair in its own contexts, and a sentinel failure stops new pairs. Set the first-paint `timeout_ms` in `.claude/skills/dev-build-astro/verification-gates.json` to 600000; its description names the source (the agent Bash tool's foreground maximum, 600000 ms) and the measured rate (about 1.3 s per route at 4 pairs on Buffalo), not "2,000 routes". In `.claude/hooks/infrastructure/verification-gates.ts` `executeVerificationGates`, the failure branch adds one line naming the gate and its `timeout_ms` when `result.error.code` is `ETIMEDOUT`, kept with the captured stderr and stdout.

Consumes from `motion-arms-after-fonts`: pass A's font hold and `document.fonts.ready` wait, so four parallel pairs cannot bring back the font race #776 saw "with 4 route/viewport pairs in parallel".

Observable outcome: a 195-route site's first-paint gate passes within the gate's time limit, and a gate killed at its limit says so.

## Why

#757: page-assembly finalize recorded first-paint FAIL twice on Buffalo's 134 routes while a direct run passed in 10m10s, because the gate ran pairs one at a time under a 110000 ms limit; a killed gate recorded FAIL with no reason.

## Done-criteria

1. #757 Done when ("first-paint on a 195-route site finishes inside the gate runner and records PASS"): a generated 195-route dist with no stored verdicts, run as `executeVerificationGates` spawns the first-paint entry (the registry's command, args and `timeout_ms`), exits 0 with its ok line. The runner itself runs every gate of a route and takes no gate filter (forks/first-paint-budget.md correction). Proof: one such run recorded in the implementation report with route count, elapsed time and exit; a slow run, because only the real browser at real size shows the time.
2. For the same build and settings the pooled gate reports the same set of findings and the same exit as main's serial gate, including a build with findings on several routes at once and a sentinel failure (B). Proof: `test:sb-hero-first-paint`, whose expected findings are main's serial results, plus one case with simultaneous findings.
3. A gate killed at its `timeout_ms` records a failure whose text names the gate id and the timeout, with the output the child wrote before the kill. Proof: own hook test at the `executeVerificationGates` boundary with a gate that outlives a small `timeout_ms`.
