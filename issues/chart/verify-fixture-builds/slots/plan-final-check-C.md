# Focused final check: plan-final-shape (slot C)

### P1 (`[changed: B, D]`, `[changed: C]`, `[rejected: C]`, `[changed: B, C]`)
- **Lines 4–6, 9–10:** Agree (`MemoryHigh=40G` rejection matches the 44.7 GiB peak).
- **Line 8 (`[changed: C]` — process affinity needs an akrogon `CPUAffinity=` code change):** Disagree on the reason. `taskset -c 8-15,24-31` requires no akrogon code change if placed in `framework/issues/config.yaml` `merge_checks.verify` or a framework script; only a pure machine-outside-repos setting needs `CPUAffinity=` in akrogon.
  - **Fix:** State "needs an akrogon or framework-config edit, outside a pure machine drop-in."

### P2 (`[changed: B, C, D]`, `[changed: C]`, `[changed: B, C]`)
- **Line 14 — "A red counts against the cap only when its failing tests are timeouts or pass on the rerun step at the same sha":** Adds a contradiction. In `/home/ivan/Work/infra/akrogon/src/verify.ts` (`commandRow`, `second.code === 0`), tests that pass on the in-attempt `rerun` step produce `exit: 0` and `failures: undefined`, so the attempt ends `outcome: "merged"`, never `red` in `merge-attempts.jsonl`. A red row in `direct/v1-trial.py`'s `after_reds` can never have passed on its own rerun step.
  - **Fix:** Count a red against the cap when `verify-runs.jsonl` records `timeouts` (first run or rerun) OR a **later attempt/verify at the same `tree`/`sha`** passes. If tracking in-attempt rerun rescues on merged rows, measure that rate separately against its pre-cap baseline (~50%), not a `>= 2` red cutoff.
- **Line 15 — Benefit rule incomplete + `direct/v1-trial.py` defects:**
  1. **Missing outcome:** Line 15 defines `cap_bound == false` (inconclusive, cap stays) and line 14 defines Harm fail, but omits what happens when Harm passes, `cap_bound == true`, and `stall_share_median >= 0.133` (keep or revert?).
  2. **Stale `throttled_usec` baseline:** `direct/v1-trial.py` checks `int(stat['throttled_usec']) > 0` on `akrogon-land.slice/cpu.stat`. That counter is cumulative and the pre-`22:10Z` hung land `9f130608` is currently live inside `akrogon-land.slice` under `CPUQuota=1600%`; if `9f130608` throttles before exiting, `cap_bound` flips `True` before any post-`22:10Z` attempt runs.
  3. **Mismatched `stall` filter & missing `run` ID:** `direct/v1-trial.py` computes `merged_median_min` on `merged` rows only, but `stall` over **all** attempts (including red/hung ones, e.g. the 708 min hang yielding `0.0089` stall share; merged-only baseline since 12-01 is `0.1339`). Also, `after_reds` omits `r.get('run')` needed to inspect `verify-runs.jsonl`, and line 12's inconclusive list omits `emdash-trim-area` (which shrinks the bottleneck lane).
  - **Fix:** State the keep/revert verdict when Harm passes + `cap_bound=true` + Benefit misses; snapshot `throttled_usec` once `9f130608` ends and compare delta `> 0`; filter `stall` to `merged` rows (baseline `0.1339`); include `run` in `after_reds` and add `emdash-trim-area` to the inconclusive list.

### P3 (`[changed: B, C, D]`)
- **Line 18 — Claims edits to `merge-run-shape.md` that are missing from the file:** Reading `/home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-input-cache/forks/merge-run-shape.md` (updated 23:20):
  1. Neither `38%` nor `15%` appears anywhere in the file.
  2. Line 5 still says `after "testing only part of the code before merging" was printed as ruled out` without saying those were the **door's words**, not the operator's.
  3. Option `(a)` still says `shared-wiring` instead of `root-wiring`.
  4. Option `(c)` still omits that root-wiring changes (`package.json`, `bun.lock`, `run-verify-stages.ts`) invalidate every lane's V3 cache closure, leaving `(c)` near-zero hit rate outside the nightly run.
  - **Fix:** Apply those four missing edits to `verify-input-cache/forks/merge-run-shape.md` before the operator reads it.

### P4 (`[changed: B, C, D]`)
- **Lines 19–22, 24–27:** Agree.
- **Line 23 — "inside test helpers, never product code (`startProductionEmDash`)":** Note that `startLocalEmDash` (29 call sites, `verify-load-B.md` F6) also lives in shipped kit code (`/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`, exported alongside `startProductionEmDash`).
  - **Fix:** Clarify whether V2 may add a default-off opt-in test cache hook to `startLocalEmDash` or must cache strictly outside `kit/emdash/local-dev.ts` in test helpers.

### P5 (`[changed: B, C, D]`)
- **Line 30 — `systemd-run --user --scope` drops `CPUUsageNSec` right after exit:** Tested live (`systemd-run --user --scope --unit=test-c-check-scope -p CPUAccounting=yes ...`): `CPUAccounting=yes` is ignored as deprecated, and 5 s after exit `systemctl --user show test-c-check-scope.scope -p CPUUsageNSec` returns `ActiveState=inactive` / `CPUUsageNSec=[not set]`.
  - **Fix:** Specify reading `/sys/fs/cgroup$(sed -n 's/^0:://p' /proc/self/cgroup)/cpu.stat` (`usage_usec`) in a wrapper before the scope exits (or querying `journalctl --user` immediately by invocation ID before rotation).
- **Line 31 — "The full-run figure comes free from land records before and after the merge":** Fails on two counts: (1) `issues/verify-runs.jsonl` and `issues/merge-attempts.jsonl` do not store cgroup CPU-seconds (journald retention was ~3 hours); (2) because V2 waits behind `test-trim` + `verify-lane-split` + `verify-collapse`, if `lean-tests` 1d L4 switches `merge_checks.verify` to the light fixed set before V2 lands, land records will no longer run full `framework:verify`.
  - **Fix:** State that land records provide free full-run **wall time** only while full verify remains the merge gate (otherwise read the nightly full run), and capture full-run CPU-seconds from `journalctl --user` right after the run or via the scope wrapper.

### P6 (`[changed: C]`, plus P2 line 16)
- **Disagree on "The watcher reports the count each tick":** `/home/ivan/.gemini/config/skills/watch-issues/SKILL.md` (`## Observe`, `## Reply`) runs only `observe.ts <root>` and prints a 5-line reply to `t1xw`'s own terminal; it is not wired to run `direct/v1-trial.py`, loses ad-hoc chat instructions on compaction/restart, and never wakes `t57w`.
  - **Fix:** Drop `t1xw` from V1 count reporting altogether; let door `t57w` run `direct/v1-trial.py` directly. Agree on `t1xw` watching V2 leaves once handed off.
