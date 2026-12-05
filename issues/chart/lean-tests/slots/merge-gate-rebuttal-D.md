# D: Disagreements

- **F1.** “Section reader broken” overstates my example. The recording changed; the test’s expected hash was stale. Repair `4055186fd7` changed only the expectation. That proves a cross-folder dependency, not broken production behavior. Likewise, “43 of the 60 catches” means 43 failing tests lived under hooks, not 43 confirmed regressions that the proposed hooks lanes would catch. Match the names to the actual lanes before claiming that coverage.
- **F2.** A variable merge command is unsafe *as evidence of a full pass*, not inherently unsafe as a selective gate. Running full on an empty diff helps only when the command executes: akrogon can reuse a green receipt before invoking it (`verify.ts:1235,1252`). After switching to a fixed lighter gate, scheduled `akrogon verify` runs the configured gate, not necessarily full. Invoke `bun run framework:verify` directly on the pinned main SHA. Attribute the environment-stripping claim to C alone.
- **F3.** “A red main ships to consumers” should say “a test-red main can be published to release.” The workflow also checks the lockfile. Publication does not establish consumer uptake. “Every descendant” should say ordinary descendants *inherit* CPU affinity; it is not an immutable quota.

**Picks unchanged:** Q1 O4 pending the agreed shadow trial, not an absolute requirement that flakes drop first. Q2 no pre-push batch across independent leaves. Q3 trial eight allowed CPUs on verify and rerun. Missing decision: what maximum release delay is acceptable if full stays red, and who can resume publication?

**1. Release gate:** Yes, conditionally: the host timer must test an exact main SHA and have authority to trigger publication of that SHA. Replace push-to-main publication; do not re-resolve main or allow an older green run to move release backwards. A red run or failed handoff then stalls release, not main.

**2. CPU first:** Yes. Bound the observed host contention now and benchmark both gate options under the same cap; neither choice removes the cost of a full run wherever it executes.
