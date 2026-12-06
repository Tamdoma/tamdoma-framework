# D: final check

P1, P4, P6: agree.

- **P2.** `direct/v1-trial.py` tests the shared slice’s lifetime `throttled_usec > 0`. One unrelated land, even before sample one, can make all ten look capped. Take deltas across eligible framework lands and mark overlap with other repos inconclusive. Lower host stall is evidence of relief only under comparable competing work. Check harm before deciding to retain an inconclusive cap.
- **P2, reds.** Akrogon `src/verify.ts` takes the rerun’s exit status. A first-run failure that passes its retry normally produces a green command, so reading only red attempts misses timeout/retry cost. Read first-run timeout and rerun outcomes on *all* sampled attempts; report these separately from final reds. A retry pass alone does not establish that the cap caused it.
- **P3.** Agree to wait. Two corrections remain in `verify-input-cache/forks/merge-run-shape.md`: option (c) still caches nightly test passes, defeating the nightly’s independent check of skipped tests. Keep nightly fresh. The fork also does not contain the 38% and 15% figures P3 says it records; add their meanings and source or remove that claim.
- **P5.** The negative cases now cover my quality concern. Compare first-run names and outcomes *as well as* final outcomes so retries cannot mask a new failure. Define the minimum median CPU-seconds saving before the six runs; ordering CPU before wall time is not a pass threshold. Pin both arms to the same explicit quota, not just `systemd-run --user --scope`: akrogon `src/scope.ts` explicitly sets `--slice` for land.
