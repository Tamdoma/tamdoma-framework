# Third focused check: bench final shape (slot C)

Checked S1 (committed prep input + overlap-in-time proof) and S7 (cap at 70). No disagreement with the 70-run cap or with starting the parallel job from committed prep output (`.claude/skills/write-content/SKILL.md` confirms `write-batch` skips prep Step 0.5 and consumes unit specs directly). Three small tightening points:

1. **S1 overlap proof (E2) — require 3-way concurrency, not pairwise overlap**: Pairwise overlap allows near-serial runs (`0:00–1:30`, `1:29–3:00`, `2:59–4:30`). Require `peak_concurrency == 3` from a sweep line over the three `subagents/*.jsonl` first/last timestamps (and report `effective_fanout = sum_dur / union_wall`). That also decisively detects host same-name Skill serialization (`issues/chart/framework-lean/slots/map-merged.md` open questions).
2. **S1 committed prep caveat (E1)**: Note in the baseline (beside the 8-pages/agent limit) that pre-baked 3-batch prep measures dispatch, context load, and side-by-side execution, not prep-side batch splitting (which stays covered deterministically by `.claude/skills/_shared/scripts/repairs-envelope.ts`).
3. **S7 tally and unit of the 70 cap**:
   - State `1 bench run = 1 trial of 1 job` so a 3-agent parallel trial counts as 1 run (not 4) and S6's 5+5 walk-slice trials count as 10 runs, matching the 55–70 tally.
   - Sum `cost-state.totalCostUSD` across **all top-level sessions and distinct `startTime` epochs** in a trial (`cost-state` resets on `--resume`, verified in `slots/map-C.md` Fork 2, and is per-process if an S6 walk slice spawns multiple `claude` processes), and add `cache-creation` tokens beside `output` and `cache-read` so cache-busting regressions stay visible.
