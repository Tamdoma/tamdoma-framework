# Issue: framework-speed-wins

- [rejects-swap-landed](rejects-swap-landed/brief.md): In test files whose trim leaves have landed, swap each slow `expect().rejects` in tests of 5 s or more for a captured outcome, keeping only swaps that cut time (one swap: 26.2 to 3.4 s).
- [rejects-swap-rest](rejects-swap-rest/brief.md): The same swap in the test files of the trim leaves still open, after they land.
- [deploy-settle-flake](deploy-settle-flake/brief.md): Reproduce and fix the Workers deploy-core settle flake (a quarter of merge reruns in 7 days).

Read as (lean-tests forks/seat-full-verify.md Taken, 2026-12-06): a seat never runs a full `framework:verify` or `framework:verify:core`. A criterion asking for a full run, core or whole-verify wall time, or a before/after full pair is met by land runs (the latest green land matching the leaf's base, and the leaf's own land), read by the door after the land. In the seat, run each needed script alone, one at a time.
