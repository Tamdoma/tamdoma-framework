# Plan, proposed final shape after the plan check (A, 2026-12-05). Changes marked [changed: who]

P1. V1 stays the machine quota `CPUQuota=1600%` on akrogon-land.slice. Recorded:
  - It limits CPU time over 100 ms periods, not cores. [changed: B, D]
  - It covers every repo's lands, reruns and base compares. [changed: B, D]
  - Leaf-scope verifies in akrogon.slice are not capped. [changed: C]
  Not now:
  - A CCD pin through process affinity. It needs no cpuset (C: `taskset -c 8-15,24-31 true` exits 0), but it would need akrogon to start land units with `CPUAffinity=`, an akrogon code change outside "V1 yes". It is offered only if the trial shows leaves still starved. [changed: C]
  - `MemoryHigh=40G`. The land peak was 44.7 GiB, so it would throttle lands, and nobody approved it. [rejected: C]
  The framework door is told: lean-tests L1's `TAMDOMA_VERIFY_JOBS` default costs about 200 s unless the emdash lane starts first. [changed: B, C]
P2. V1 trial rule, replacing the old pass line. [changed: B, C, D]
  - Window: the first 10 framework land attempts started after 22:10Z. If verify-lane-split, verify-collapse or lean-tests L1 merges inside the window, the part after it is reported as inconclusive.
  - Harm, speed: median of merged attempts no more than the median since 12-01 (11.1 min) plus 3 min.
  - Harm, reds: the door reads each red's cause and failing names. A red counts against the cap only when its failing tests are timeouts or pass on the rerun step at the same sha. Fail at 2 or more such reds. The raw red share is reported beside 18 of 72 since 12-01 but not judged.
  - Benefit: the cap binds (slice `throttled_usec` above 0) and the median host CPU stall share during lands falls below 0.133, the baseline since 12-01. If the cap never binds, the result is inconclusive and the cap stays, since it did no harm.
  - Reader: direct/v1-trial.py, read-only. The door evaluates and reverts. The watcher only reports the count. [changed: C]
  - The trial cannot start while land 9f130608 is stuck. At about 10 attempts a day it takes about a day. [changed: B, C]
P3. V3 waits on the operator. merge-run-shape.md corrected: 1d after its final check, the 38% and 15% figures, and the ban being the door's words, not the operator's. [changed: B, C, D]
P4. The V2 map starts with a measurement from an existing green full-verify log [changed: B, C, D]:
  - time per phase in the emdash lane (copy, install, convert, build, server);
  - installs, converts and builds with identical inputs;
  - the other build sites (hooks:selftest, cf-workers-deploy, thin-build, dev-build-astro/test runners).
  The INTAKE scope is rewritten from that. The likely unit is the installed node_modules or the converted base per set of inputs, inside test helpers, never product code (`startProductionEmDash`). Reuse across lanes needs a stage before the lanes or a lock. Leaves are blocked by:
  - the trim leaves owning those tests (emdash, site-build, satellite-render, hook-cli, hook-lane, deploy trim-area);
  - verify-lane-split;
  - verify-collapse.
  No V2 leaf starts tonight, so tonight delivers the chart and the reviewed drafts. If no duplicate work survives the trims, the leaf reports that and changes nothing. [changed: B, C, D]
P5. Proof "like today" [changed: B, C, D]:
  - Pass line fixed before any run.
  - Only the changed lanes are measured: at least 3 interleaved runs before and 3 after, on one pinned base, each in its own `systemd-run --user --scope` so the cgroup gives CPU-seconds, never while a land is live.
  - The full-run figure comes free from land records before and after the merge.
  - Quality first: per-lane test names and outcomes are the same before and after, compared after the rerun step.
  - Two negative cases: a changed build input is rebuilt, not reused, and a planted defect still turns its tests red.
  - Concurrent users get private mutable state. The cache lives outside the worktree and is removed at run end.
  - Order: quality, then CPU-seconds, then wall time.
P6. The watcher reports the count each tick and watches V2 leaves when they appear. The door owns the evaluation and any revert. [changed: C]

## After the final check (B, C, D, 2026-12-05; A adopts)

Returns: plan-final-check-B.md, -C.md, -D.md.

1. P1 wording: a CCD pin by affinity needs an akrogon `CPUAffinity=` change or a framework-config `taskset` edit, so it is more than a machine drop-in (C).
2. P2 trial rule, final:
   - Reds against the cap: a failing name sits in `timeouts` of either leg in `verify-runs.jsonl` (B, C, D). Baseline: 5 of 78 verify rows since 12-01. Fail at 2 or more in the 10 sampled attempts, which happens by chance about 13% of the time (B).
   - Also reported, not judged: the rerun-step share against 43 of 78 (B, D) and the raw red share against 18 of 72.
   - Speed harm: the median of merged attempts no more than 11.1 + 3 min.
   - Benefit: CPU stall share over merged attempts only is below 0.123, the lowest 10-block since 12-01 (B, C). The count of trim leaves merged in the window is printed beside it.
   - Cap bound: `throttled_usec` delta measured from a snapshot taken when land 9f130608 ends (C, D).
   - Inconclusive: the part of the window after verify-lane-split, verify-collapse or emdash-trim-area merges (C).
   - Verdicts: harm fail means revert. Harm pass with benefit means keep. Harm pass without measured benefit means keep, reported as "no measured relief", and the CCD pin is offered to the operator. No harm and the cap never bound means keep, inconclusive.
   - Reader direct/v1-trial.py joins verify-runs.jsonl and prints run, failures, timeouts and rerun (B, C).
3. P6: the watcher drops the V1 count. Its skill only runs observe.ts over issues/open (C). Owner of the trial evaluation is the akrogon door t57w (Pending steps). The watcher watches V2 and V3 leaves when they appear.
4. P3 is overtaken: the operator answered merge-run-shape in the framework door, "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent." That is (b). verify-input-cache is unblocked. Findings figures corrected: 57 of 398 merged lands (14%) touch root wiring without `_shared`, and 150 of 398 (38%) with it (B).
5. P4: one log cannot split copy, install and convert time (B). The map takes time per test file and the build count from the log, plus one timed run of the emdash lane as a charting probe. Open for the map: may the cache hook sit in shipped kit code (`startLocalEmDash`, `startProductionEmDash` in `kit/emdash/local-dev.ts`), default off, or only in test helpers? (C)
6. P5 proof, final:
   - Each measured run uses `systemd-run --user --scope --slice=akrogon.slice` (B), and the wrapper reads `usage_usec` from the scope's own `cpu.stat` before exit (C).
   - First-run names and outcomes and final outcomes are both compared (D).
   - The minimum median CPU-seconds saving is fixed in the leaf before any run (D).
   - Land records give full-run wall time only (C).
   - The cache lives in the run's own temp folder if akrogon removes it, which the map checks (B).
