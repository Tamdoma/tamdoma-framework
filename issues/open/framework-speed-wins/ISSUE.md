# Issue: framework-speed-wins

- [rejects-swap-landed](rejects-swap-landed/brief.md): In test files whose trim leaves have landed, swap each slow `expect().rejects` in tests of 5 s or more for a captured outcome, keeping only swaps that cut time (one swap: 26.2 to 3.4 s).
- [rejects-swap-rest](rejects-swap-rest/brief.md): The same swap in the test files of the trim leaves still open, after they land.
- [deploy-settle-flake](deploy-settle-flake/brief.md): Reproduce and fix the Workers deploy-core settle flake (a quarter of merge reruns in 7 days).
