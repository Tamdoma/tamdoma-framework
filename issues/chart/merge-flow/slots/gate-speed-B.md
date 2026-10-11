# Gate speed blind notes: slot B

## Q1. Parallel selftest, selector wiring, both, or measure first?

### Pick, reason and cost

**D1 Measure bounded selftest parallelism after the sandbox and check-scratch prerequisites, then adopt it only if the aggregate improves without shared-state failures.** Measure the current serial command against a small explicit worker count in disposable equivalent checkouts. Record setup separately, selftest wall time, fast/core wall time and resource pressure. Replay the full aggregate because core already runs concurrent lanes. No benchmark was run in this pass.

This targets the measured **220.83 s selftest / 228.6 s fast stage** in the retained base run, and the 179–199 s selftests in leaf review records. It can reduce both top and base verification cost. It does not remove the measured **327.0 s core**. The actual improvement is unknown until measured, not a promised division by worker count.

### Rejected options

- **O1 Unbounded `--parallel` now:** Bun defaults to CPU count. Removing fixed scratch names does not prove all cross-process resources are isolated. It can compete with existing core parallelism or increase browser timing failures.
- **O2 Wire `test_changed` and call that a speedup:** the current check repeats parity/contracts. The selector selects **core scripts**, not a smaller replacement for selftest (`run-test-changed.ts:49–52`). Adding it to the current mandatory checks can increase cost. It cannot reduce the required merge command unless gate policy changes.
- **O3 Both immediately:** combines an unmeasured scheduling change with added checks and obscures which changed the cost. Selector wiring can improve early defect detection, but needs a separate coverage/cost decision, not a speed claim.

### Evidence, tier, source and date

Primary code/tool help and retained measurements, inspected 2026-10-11:

- `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-base-verify.log:573,6155–6156,12609`: cheap 7.78 s, selftest 220.83 s, fast 228.6 s, core 327.0 s. Total measured stage wall time is **555.6 s**, not 515 s. Top red stops after fast at 188.6 s (`merge-verify.log:6165–6167`). Together those two runs consume about **744.2 s** of stage time, excluding setup/disposition.
- Same base log `:12584,12608`: Workers deploy 313.37 s and rest-a 327.02 s. Parallel selftest alone leaves the core bottleneck intact.
- `recording-consumers/review-B.md:147` and `root-influence/review-B.md:69`: selftests 180.81 s and 199.14 s. These are different runs, not a controlled serial/parallel comparison.
- Latest `issues/merge-attempts.jsonl:13–15`: hold 18m44s, successful merge 10m16s, ejection 10m47s. Total attempt time includes more than verification and cannot be used as a test-only benchmark.
- Installed `bun test --help`: `--parallel=N` uses N worker processes and implies isolation. `--isolate` alone resets globals per file, not worker parallelism.
- `issues/config.yaml:9–16` still requires selftest and full merge verification. `run-test-changed.ts:118–127,196–214` selects all core scripts for unmatched paths, otherwise runs the selection sequentially. A selection can be slower than the aggregate's parallel core.

### Pitfalls and what removes them

- **R1 Faster single checks, slower merge:** measure the same full aggregate under comparable load and retain pressure/time records, rather than optimizing one isolated number.
- **R2 Shared fixtures reappear under parallel execution:** honor sandbox Taken and landed check-scratch first. Prove overlapping ownership and unchanged caller bytes. Do not treat `--isolate` as filesystem isolation.
- **R3 Selector misses downstream readers:** prove shared-library consumer coverage before replacing any gate. Wiring alone changes neither selftest scope nor merge scope.

### Unasked question

**Q3 Is selector wiring intended to replace a gate or add earlier coverage?** Those have different costs and acceptance evidence. Recommend leaving current gate policy intact for this scheduling measurement.

## Q2. Move playback out of selftest and into core?

### Pick, reason and cost

**D2 Yes, retain it as a named required core browser check, without duplicating it.** This separates the deterministic hook checks from the actual browser proof while preserving merge coverage. Keep the locked flake behavior and both regression fixtures. The sensor's selftest scope remains as sandbox Taken specifies.

This moves roughly the observed **19.83 s playback case** out of the 228.6 s fast stage, so unrelated fast failures need not pay that browser cost. It does not promise 19.83 s off total verification. In core it may overlap the existing 327 s critical path, or add contention. A playback red will now occur after fast completes and can allow other core lanes to finish, making that particular red more expensive. Measure both effects.

Cost: relocate the test outside the selftest glob, add one core script/wiring and prove aggregate reachability. Inspect core variant-review's coverage before replacing the test entirely. Its generic playback cases are not evidence that it already runs this exact hidden/visible recorded-fixture regression.

### Rejected options

- **O4 Remove browser coverage from merge:** foreclosed by flake Taken and loses the visitor-pause regression.
- **O5 Leave it in both stages:** doubles launch/probe work without a second outcome.
- **O6 Keep it in fast solely to reduce playback-red latency:** preserves early failure, but every hook check still incurs the browser dependency/cost. Prefer explicit core ownership, with the timing tradeoff shown above.

### Evidence, tier, source and date

Primary code and retained timing, inspected 2026-10-11: `playback-probe.test.ts:14–29` owns the exact hidden/visible pair. The retained base log `:3285` records 19832.29 ms. `package.json:8,164,167–168` runs selftest before parallel core. `run-verify-stages.ts:112–114` skips core on fast red. `review-variants.mjs:412–435` has content playback cases, not proof of equivalence to that recorded pair.

### Pitfalls and what removes them

- **R4 A moved file silently leaves the gate:** assert the exact new script is reachable from `framework:verify:core` and deliberately break the hidden/visible property to prove aggregate failure.
- **R5 “Fast” gets cheaper but browser reds get slower:** record both fast-red and browser-red costs. Do not present movement as elimination of failure cost.

### Unasked question

**Q4 Is shorter fast feedback worth later playback-red feedback?** Recommend yes with preserved merge coverage and measured aggregate timing.

Only this return and silent-pass-B.md were written. No checks or benchmarks that write the checkout were run. No peer notes or fork Findings were read.
